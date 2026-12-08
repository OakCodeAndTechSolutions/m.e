'use client';

import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { ContactShadows, useProgress } from '@react-three/drei';
import { Canvas, useFrame, type RootState } from '@react-three/fiber';
import { NeutralToneMapping, PCFShadowMap } from 'three';
import { SwitchboardProvider } from './switchboard/SwitchboardContext';
import { CanvasPointerGate } from './switchboard/scene/CanvasPointerGate';
import { CoverLicensePrompt } from './switchboard/learning-room/CoverLicensePrompt';
import { GameInputProvider } from './switchboard/learning-room/GameInputContext';
import { LearningHud } from './switchboard/learning-room/LearningHud';
import { LearningScene } from './switchboard/learning-room/LearningScene';
import { MobileControls } from './switchboard/learning-room/MobileControls';
import { ShockOverlay } from './switchboard/learning-room/ShockOverlay';
import {
  boardEntryModelPaths,
  diningModelPaths,
  preloadRoomModelPaths,
} from './switchboard/learning-room/room-assets';
import { DiningFurnishings } from './switchboard/learning-room/FinishedInterior';
import { preloadKeptGltf } from './switchboard/learning-room/useKeptGltf';
import { IDLE_CAMERA, ROOM } from './switchboard/learning-room/room-layout';
import { RoomPostFx } from './switchboard/learning-room/RoomPostFx';
import {
  RoomPortfolioMarkers,
  type PortfolioMarkerRefs,
} from './switchboard/learning-room/RoomPortfolio';
import type { RoomPortfolioControls } from './switchboard/learning-room/room-portfolio';
import { RoomPoster } from './room-poster';
import { COARSE_POINTER_QUERY } from '@/lib/hooks';
import { cn } from '@/lib/utils';

const CONTACT_AREA: [number, number] = [ROOM.width, ROOM.depth];
const CONTACT_CENTRE: [number, number, number] = [ROOM.width / 2, 0.018, ROOM.depth / 2];

interface HeroSceneCanvasProps extends RoomPortfolioControls {
  active?: boolean;
  controlsEnabled?: boolean;
  onExit?: () => void;
}

/** Warm the real room's materials together, before its first visible frame. */
function RoomLoadingOverlay({
  sceneReady,
  showStatus,
  revealed,
  prepare,
}: {
  sceneReady: boolean;
  showStatus: boolean;
  revealed: boolean;
  prepare: () => Promise<void>;
}) {
  const { active, progress } = useProgress();
  const [gone, setGone] = useState(false);

  useEffect(() => {
    if (!sceneReady || active || revealed) return;
    void prepare();
  }, [sceneReady, active, revealed, prepare]);

  useEffect(() => {
    if (!revealed) return;
    const timer = window.setTimeout(() => setGone(true), 450);
    return () => window.clearTimeout(timer);
  }, [revealed]);

  if (gone) return null;
  const percent = Math.round(Math.min(progress, 99));
  return (
    <div
      className={cn(
        // Above the canvas, below the Enter button (z-10 in the showcase) and the room HUD.
        'pointer-events-none absolute inset-0 z-[5] transition-opacity duration-500 motion-reduce:transition-none',
        revealed ? 'opacity-0' : 'opacity-100'
      )}
    >
      <RoomPoster />
      {showStatus && !revealed && (
        <div className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center gap-3 rounded-full bg-black/70 px-4 py-2 text-xs font-medium text-white shadow-lg backdrop-blur-sm">
          <span role="status">Loading room…</span>
          <span className="relative h-1 w-20 overflow-hidden rounded-full bg-white/20" aria-hidden>
            <span
              className="absolute inset-y-0 left-0 rounded-full bg-primary transition-[width] duration-300"
              style={{ width: `${Math.max(percent, 6)}%` }}
            />
          </span>
          <span className="w-8 tabular-nums text-white/70" aria-hidden>
            {percent}%
          </span>
        </div>
      )}
    </div>
  );
}

/** Defer the HUD and secondary furnishings until the renderer has submitted a room frame. */
function FirstRoomFrame({ onDraw }: { onDraw: () => void }) {
  const frame = useRef<number | null>(null);
  useFrame(() => {
    if (frame.current === null) frame.current = requestAnimationFrame(onDraw);
  });
  useEffect(
    () => () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current);
      frame.current = null;
    },
    []
  );
  return null;
}

function LearningCanvasScene({
  controlsEnabled,
  onExit,
  onReady,
  onDprChange,
  enhancedEffects,
  boardEntry,
  revealed,
  portfolioStop,
  portfolioPaused,
  timeOfDay,
  markerElements,
}: {
  controlsEnabled: boolean;
  onExit: () => void;
  onReady: () => void;
  onDprChange: (dpr: number) => void;
  enhancedEffects: boolean;
  boardEntry: boolean;
  revealed: boolean;
  markerElements?: PortfolioMarkerRefs;
} & Pick<RoomPortfolioControls, 'portfolioStop' | 'portfolioPaused' | 'timeOfDay'>) {
  const [furnish, setFurnish] = useState(!boardEntry);
  const onDepart = useCallback(() => {
    preloadRoomModelPaths().forEach(preloadKeptGltf);
    setFurnish(true);
  }, []);
  useEffect(() => {
    if (revealed && furnish) diningModelPaths.forEach(preloadKeptGltf);
  }, [revealed, furnish]);
  return (
    <>
      <CanvasPointerGate controlsEnabled={controlsEnabled && !portfolioPaused} />
      <LearningScene
        furnish={furnish}
        progressive={boardEntry}
        onLeaveBoard={revealed && !furnish ? onDepart : undefined}
        controlsEnabled={controlsEnabled}
        onExit={onExit}
        onDprChange={onDprChange}
        onReady={onReady}
        portfolioStop={portfolioStop}
        portfolioPaused={portfolioPaused}
        timeOfDay={timeOfDay}
        markerElements={markerElements}
      >
        {revealed && furnish && (
          <Suspense fallback={null}>
            <DiningFurnishings />
            <ContactShadows
              position={CONTACT_CENTRE}
              scale={CONTACT_AREA}
              opacity={0.43}
              color="#2b251e"
              far={0.72}
              resolution={512}
              blur={1.9}
              frames={1}
              smooth={false}
            />
          </Suspense>
        )}
      </LearningScene>
      {enhancedEffects && <RoomPostFx />}
    </>
  );
}

export default function HeroSceneCanvas({
  active = true,
  controlsEnabled = false,
  onExit,
  portfolioPaused = false,
  portfolioStop,
  onPortfolioStop,
  movementButtons = false,
  timeOfDay,
}: HeroSceneCanvasProps) {
  const [boardEntry] = useState(() => portfolioStop?.id === 'wired-home');
  useEffect(() => {
    (boardEntry ? boardEntryModelPaths : preloadRoomModelPaths()).forEach(preloadKeptGltf);
  }, [boardEntry]);
  const [ready, setReady] = useState(false);
  const [rendering, setRendering] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const markerElements: PortfolioMarkerRefs = useRef({});
  const [compact] = useState(() => window.matchMedia(COARSE_POINTER_QUERY).matches);
  const [dpr, setDpr] = useState(() => Math.min(window.devicePixelRatio, compact ? 1 : 1.25));
  const onReady = useCallback(() => setReady(true), []);
  const renderer = useRef<Pick<RootState, 'gl' | 'camera' | 'scene'> | null>(null);
  const preparing = useRef(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const prepare = useCallback(async () => {
    const context = renderer.current;
    if (!context || preparing.current) return;
    preparing.current = true;
    try {
      // Submitting all programs together lets the driver compile in parallel. Compiling during
      // the first draw otherwise blocks input at every new material and light combination.
      await context.gl.compileAsync(context.scene, context.camera);
    } catch {
      // The first ordinary draw also compiles its programs when a driver cannot prewarm them.
    }
    if (mounted.current && renderer.current === context) {
      // The room updates shadows on demand. Give every shader a valid depth map on its first draw.
      context.gl.shadowMap.needsUpdate = true;
      setRendering(true);
    }
  }, []);
  const onReveal = useCallback(() => setRevealed(true), []);
  const inputEnabled = controlsEnabled && !portfolioPaused;
  return (
    <SwitchboardProvider>
      <GameInputProvider>
        <Canvas
          camera={{
            position: [...IDLE_CAMERA.position],
            fov: IDLE_CAMERA.fov,
            near: 0.04,
            far: 60,
          }}
          dpr={dpr}
          frameloop={
            !active || !rendering
              ? 'never'
              : controlsEnabled && (!portfolioPaused || !revealed)
                ? 'always'
                : 'demand'
          }
          className="!absolute inset-0 !h-full !w-full !max-w-full"
          style={{
            pointerEvents: inputEnabled ? 'auto' : 'none',
            touchAction: inputEnabled ? 'none' : 'pan-y',
            width: '100%',
            height: '100%',
            maxWidth: '100%',
            display: 'block',
          }}
          shadows={{ type: PCFShadowMap }}
          gl={{
            antialias: true,
            alpha: false,
            powerPreference: compact ? 'default' : 'high-performance',
          }}
          onCreated={({ gl, camera, scene }) => {
            renderer.current = { gl, camera, scene };
            gl.setClearColor(0xb8b8be, 1);
            gl.shadowMap.type = PCFShadowMap;
            // The direct renderer uses the same tone-mapping family as the desktop effects.
            gl.toneMapping = NeutralToneMapping;
            gl.toneMappingExposure = 1;
            gl.domElement.style.pointerEvents = 'none';
            gl.domElement.style.touchAction = 'pan-y';
            gl.domElement.style.display = 'block';
            gl.domElement.style.width = '100%';
            gl.domElement.style.height = '100%';
            camera.lookAt(IDLE_CAMERA.target[0], IDLE_CAMERA.target[1], IDLE_CAMERA.target[2]);
          }}
        >
          <Suspense fallback={null}>
            {rendering && !revealed && <FirstRoomFrame onDraw={onReveal} />}
            <LearningCanvasScene
              controlsEnabled={controlsEnabled}
              onExit={onExit ?? (() => undefined)}
              onReady={onReady}
              onDprChange={setDpr}
              enhancedEffects={!compact && dpr >= 1}
              boardEntry={boardEntry}
              revealed={revealed}
              portfolioStop={portfolioStop}
              portfolioPaused={portfolioPaused}
              timeOfDay={timeOfDay}
              markerElements={onPortfolioStop ? markerElements : undefined}
            />
          </Suspense>
        </Canvas>
        <RoomLoadingOverlay
          sceneReady={ready}
          showStatus={controlsEnabled}
          revealed={revealed}
          prepare={prepare}
        />
        {controlsEnabled && revealed && onPortfolioStop && (
          <RoomPortfolioMarkers
            active={!portfolioPaused}
            elements={markerElements}
            onSelect={onPortfolioStop}
          />
        )}
        <LearningHud visible={inputEnabled && revealed} />
        <MobileControls visible={inputEnabled && revealed} movementButtons={movementButtons} />
        <CoverLicensePrompt />
        <ShockOverlay />
      </GameInputProvider>
    </SwitchboardProvider>
  );
}
