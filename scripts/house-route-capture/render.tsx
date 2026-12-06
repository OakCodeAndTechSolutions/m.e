'use client';

import Image from 'next/image';
import { Canvas, useThree } from '@react-three/fiber';
import { useProgress, ContactShadows } from '@react-three/drei';
import { Suspense, useEffect, useRef, useState } from 'react';
import { NeutralToneMapping, PCFShadowMap, PerspectiveCamera } from 'three';
import { SwitchboardProvider } from '@/components/effects/switchboard/SwitchboardContext';
import { GameInputProvider } from '@/components/effects/switchboard/learning-room/GameInputContext';
import { LearningScene } from '@/components/effects/switchboard/learning-room/LearningScene';
import { DiningFurnishings } from '@/components/effects/switchboard/learning-room/FinishedInterior';
import { RoomPortfolioObjects } from '@/components/effects/switchboard/learning-room/RoomPortfolio';
import { sampleHouseRoute } from '@/lib/house-scroll-route';

const noop = () => {};
type CaptureApi = { render: (progress: number) => string; prepare: () => Promise<void> };
function CaptureBridge({ apiRef }: { apiRef: React.RefObject<CaptureApi | null> }) {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    apiRef.current = {
      prepare: async () => {
        await gl.compileAsync(scene, camera);
        gl.shadowMap.needsUpdate = true;
      },
      render: (progress) => {
        const pose = sampleHouseRoute(progress);
        camera.position.set(...pose.position);
        camera.lookAt(...pose.target);
        (camera as PerspectiveCamera).fov = pose.fov;
        camera.updateProjectionMatrix();
        camera.updateMatrixWorld();
        gl.render(scene, camera);
        return gl.domElement.toDataURL('image/jpeg', 0.87);
      },
    };
    return () => {
      apiRef.current = null;
    };
  }, [apiRef, camera, gl, scene]);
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
    await apiRef.current.prepare();
    const frames: string[] = [];
    const count = 181;
    for (let i = 0; i < count; i++) {
      frames.push(apiRef.current.render(i / (count - 1)));
      if (i % 15 === 0) {
        setPreview(frames.at(-1)!);
        setStatus(`Rendering ${i + 1} of ${count}`);
      }
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
    const url = URL.createObjectURL(
      new Blob([JSON.stringify({ fps: 24, frames })], { type: 'application/json' })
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
                  controlsEnabled={false}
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
