'use client';

import Image from 'next/image';
import { Canvas, useThree } from '@react-three/fiber';
import { useProgress, ContactShadows } from '@react-three/drei';
import { Suspense, useEffect, useRef, useState } from 'react';
import { MathUtils, NeutralToneMapping, PCFShadowMap, PerspectiveCamera } from 'three';
import { SwitchboardProvider } from '@/components/effects/switchboard/SwitchboardContext';
import { useSwitchboard } from '@/components/effects/switchboard/SwitchboardContext';
import { GameInputProvider } from '@/components/effects/switchboard/learning-room/GameInputContext';
import { LearningScene } from '@/components/effects/switchboard/learning-room/LearningScene';
import { HOUSE_GLB } from '@/components/effects/switchboard/learning-room/room-assets';
import { loadKeptGltf } from '@/components/effects/switchboard/learning-room/useKeptGltf';
import { DiningFurnishings } from '@/components/effects/switchboard/learning-room/FinishedInterior';
import { RoomPortfolioObjects } from '@/components/effects/switchboard/learning-room/RoomPortfolio';
import {
  HOUSE_ROUTE_FPS,
  houseScrollStops,
  sampleHouseRoute,
  type HouseFraming,
} from '@/lib/house-scroll-route';
import { positionInnerCover } from '@/components/effects/switchboard/parts/cover-motion';

const noop = () => {};
type CaptureApi = {
  render: (progress: number, format?: HouseFraming) => string;
  board: (portrait: boolean) => string;
  openBoard: () => void;
  removeCover: () => void;
  prepare: () => Promise<void>;
};
function CaptureBridge({ apiRef }: { apiRef: React.RefObject<CaptureApi | null> }) {
  const { gl, scene, camera } = useThree();
  const { requestCoverOpen, toggleEscutcheon } = useSwitchboard();
  useEffect(() => {
    function draw(
      position: [number, number, number],
      target: [number, number, number],
      fov: number,
      width: number,
      height: number
    ) {
      gl.setSize(width, height, false);
      const lens = camera as PerspectiveCamera;
      lens.aspect = width / height;
      lens.fov = fov;
      camera.position.set(...position);
      camera.lookAt(...target);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      gl.render(scene, camera);
      return gl.domElement.toDataURL('image/jpeg', 0.96);
    }
    apiRef.current = {
      prepare: async () => {
        await gl.compileAsync(scene, camera);
        gl.shadowMap.needsUpdate = true;
      },
      openBoard: requestCoverOpen,
      removeCover: toggleEscutcheon,
      board: (portrait) => {
        // The static alternative shows the complete open board, including the wiring.
        const pose = sampleHouseRoute(2 / (houseScrollStops.length - 1));
        return draw(
          pose.position,
          pose.target,
          portrait ? 52 : 39,
          portrait ? 1000 : 1600,
          portrait ? 1400 : 1000
        );
      },
      render: (progress, format = 'landscape') => {
        const portrait = format === 'portrait';
        const square = format === 'square';
        const pose = sampleHouseRoute(progress, format);
        // Capture deterministic mechanical poses; normal walkthrough interaction is unchanged.
        const hinge = scene.getObjectByName('switchboard-door-hinge');
        const cover = scene.getObjectByName('switchboard-inner-cover');
        const door = MathUtils.smoothstep(pose.boardOpen, 0, 0.38);
        const removal = MathUtils.smoothstep(pose.boardOpen, 0.60, 1);
        if (hinge) hinge.rotation.y = -1.9 * door;
        if (cover) positionInnerCover(cover, removal);
        const connections = scene.getObjectByName('switchboard-connections');
        if (!connections?.parent?.visible || connections.children.length < 3) {
          throw new Error('The populated switchboard must be open before rendering the route.');
        }
        connections.visible = removal > 0.001;
        scene.updateMatrixWorld(true);
        gl.shadowMap.needsUpdate = true;
        return draw(
          pose.position,
          pose.target,
          pose.fov,
          square ? 960 : portrait ? 720 : 1280,
          square ? 960 : portrait ? 1280 : 720
        );
      },
    };
    return () => {
      apiRef.current = null;
    };
  }, [apiRef, camera, gl, scene, requestCoverOpen, toggleEscutcheon]);
  return null;
}

export default function HouseRouteCapture() {
  const apiRef = useRef<CaptureApi | null>(null);
  const { active, progress } = useProgress();
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState('Waiting for room');
  const [rendering, setRendering] = useState(false);
  const [preview, setPreview] = useState('');
  const [download, setDownload] = useState('');
  async function capture() {
    if (!apiRef.current || active || rendering) return;
    setRendering(true);
    setStatus('Preparing');
    await loadKeptGltf(HOUSE_GLB['board-chassis']);
    await apiRef.current.prepare();
    apiRef.current.openBoard();
    await new Promise((resolve) => setTimeout(resolve, 1800));
    apiRef.current.removeCover();
    await new Promise((resolve) => setTimeout(resolve, 1800));
    await apiRef.current.prepare();
    const frames: string[] = [];
    const portraitFrames: string[] = [];
    const squareFrames: string[] = [];
    const count = 36 * (houseScrollStops.length - 1) + 1;
    for (let i = 0; i < count; i++) {
      frames.push(apiRef.current.render(i / (count - 1)));
      portraitFrames.push(apiRef.current.render(i / (count - 1), 'portrait'));
      squareFrames.push(apiRef.current.render(i / (count - 1), 'square'));
      if (i % 15 === 0) {
        setPreview(frames.at(-1)!);
        setStatus(`Rendering ${i + 1} of ${count}`);
      }
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
    apiRef.current.render(2 / (houseScrollStops.length - 1));
    const board = { landscape: apiRef.current.board(false), portrait: apiRef.current.board(true) };
    const url = URL.createObjectURL(
      new Blob(
        [JSON.stringify({ fps: HOUSE_ROUTE_FPS, frames, portraitFrames, squareFrames, board })],
        {
          type: 'application/json',
        }
      )
    );
    setDownload(url);
    setStatus('Capture complete');
    setRendering(false);
  }
  return (
    <div style={{ padding: 24, background: '#080b12', color: '#fff' }}>
      <h1>House camera route export</h1>
      <p>{active ? `Loading ${Math.round(progress)}%` : status}</p>
      <button
        disabled={!ready || active || rendering}
        onClick={capture}
        style={{ padding: 16, background: '#ff802b', color: '#000' }}
      >
        Capture route
      </button>
      {download && (
        <a href={download} download="house-route-frames.json">
          Download frames
        </a>
      )}
      <div style={{ width: 1280, height: 720, marginTop: 20 }}>
        <SwitchboardProvider>
          <GameInputProvider>
            <Canvas
              dpr={1}
              frameloop="demand"
              camera={{ position: [0.5, 1.42, 6.63], fov: 68, near: 0.04, far: 60 }}
              shadows={{ type: PCFShadowMap }}
              gl={{ alpha: false, antialias: true, preserveDrawingBuffer: true }}
              onCreated={({ gl }) => {
                gl.toneMapping = NeutralToneMapping;
                gl.toneMappingExposure = 1;
              }}
            >
              <Suspense fallback={null}>
                <LearningScene
                  controlsEnabled
                  onExit={noop}
                  onReady={() => setReady(true)}
                  onDprChange={noop}
                />
                <DiningFurnishings />
                <RoomPortfolioObjects />
                <ContactShadows
                  position={[4.2, 0.018, 3.5]}
                  scale={[8.4, 7]}
                  opacity={0.43}
                  color="#2b251e"
                  far={0.72}
                  resolution={512}
                  blur={1.9}
                  frames={1}
                  smooth={false}
                />
                <CaptureBridge apiRef={apiRef} />
              </Suspense>
            </Canvas>
          </GameInputProvider>
        </SwitchboardProvider>
      </div>
      {preview && (
        <Image unoptimized src={preview} width={640} height={360} alt="Latest captured frame" />
      )}
    </div>
  );
}
