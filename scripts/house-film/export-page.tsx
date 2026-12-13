'use client';

import { Canvas, useThree } from '@react-three/fiber';
import { useProgress } from '@react-three/drei';
import { Suspense, useEffect, useState } from 'react';
import { NoToneMapping, type Mesh, type Object3D } from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import {
  SwitchboardProvider,
  useSwitchboard,
} from '@/components/effects/switchboard/SwitchboardContext';
import { GameInputProvider } from '@/components/effects/switchboard/learning-room/GameInputContext';
import { LearningScene } from '@/components/effects/switchboard/learning-room/LearningScene';
import { DiningFurnishings } from '@/components/effects/switchboard/learning-room/FinishedInterior';
import { RoomPortfolioObjects } from '@/components/effects/switchboard/learning-room/RoomPortfolio';

const noop = () => {};

declare global {
  interface Window {
    __openBoard?: () => void;
    __removeCover?: () => void;
    __exportScene?: () => Promise<string>;
  }
}

/** Serialises exactly what the walkthrough draws, for the Blender film and light bake. */
function ExportBridge() {
  const { scene } = useThree();
  const { requestCoverOpen, toggleEscutcheon } = useSwitchboard();
  useEffect(() => {
    window.__openBoard = requestCoverOpen;
    window.__removeCover = toggleEscutcheon;
    window.__exportScene = async () => {
      scene.updateMatrixWorld(true);
      const restore: Array<() => void> = [];
      scene.traverse((node: Object3D) => {
        const mesh = node as Mesh;
        if (!mesh.isMesh) return;
        // Hit targets and helper planes are drawn with invisible materials.
        const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        if (materials.every((material) => !material.visible)) {
          const visible = mesh.visible;
          mesh.visible = false;
          restore.push(() => (mesh.visible = visible));
        }
      });
      const result = (await new GLTFExporter().parseAsync(scene, {
        binary: true,
        onlyVisible: true,
        maxTextureSize: 2048,
      })) as ArrayBuffer;
      restore.forEach((run) => run());
      const url = URL.createObjectURL(new Blob([result], { type: 'model/gltf-binary' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'room.glb';
      link.click();
      return `${result.byteLength}`;
    };
  }, [scene, requestCoverOpen, toggleEscutcheon]);
  return null;
}

export default function SceneExport() {
  const { active, progress } = useProgress();
  const [ready, setReady] = useState(false);
  return (
    <div style={{ width: 1280, height: 720 }}>
      <p id="status">{!active && ready ? 'ready' : `loading ${Math.round(progress)}`}</p>
      <SwitchboardProvider>
        <GameInputProvider>
          <Canvas
            dpr={1}
            camera={{ position: [0.5, 1.42, 6.63], fov: 68, near: 0.04, far: 60 }}
            onCreated={({ gl }) => {
              gl.toneMapping = NoToneMapping;
            }}
          >
            <Suspense fallback={null}>
              <LearningScene
                controlsEnabled
                onExit={noop}
                onReady={() => setReady(true)}
                onDprChange={noop}
                timeOfDay="daylight"
              />
              <DiningFurnishings />
              <RoomPortfolioObjects />
              <ExportBridge />
            </Suspense>
          </Canvas>
        </GameInputProvider>
      </SwitchboardProvider>
    </div>
  );
}
