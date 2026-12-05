'use client';

import { useEffect, useMemo } from 'react';
import { useTexture } from '@react-three/drei';
import {
  CanvasTexture,
  ExtrudeGeometry,
  Float32BufferAttribute,
  MeshStandardMaterial,
  Shape,
  SRGBColorSpace,
} from 'three';
import { PathWire } from '../wiring/PathWire';
import { DimmerSwitch } from './DimmerSwitch';
import { FittedGltf } from './FittedGltf';
import { HouseModel } from './HouseModel';
import { LoungeMediaConsole, type MediaDrawerId } from './LoungeMediaConsole';
import { ROOM_GLB } from './room-assets';
import { FIXTURES, LOUNGE, ROOM } from './room-layout';
import { RoomHit } from './RoomHit';
import { OUTLET_PLUG, SwitchedPowerPoint } from './SwitchedPowerPoint';
import { WallLight } from './WallLight';
import { useRepeatingPbr } from './room-textures';
import { preloadKeptGltf } from './useKeptGltf';

function TvScreen({ on, width, height }: { on: boolean; width: number; height: number }) {
  const map = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 768;
    canvas.height = 432;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D context unavailable');
    const g = ctx.createLinearGradient(0, 0, 0, 432);
    g.addColorStop(0, '#0b1220');
    g.addColorStop(0.55, '#16324a');
    g.addColorStop(1, '#071018');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 768, 432);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(0, 0, 768, 8);
    ctx.fillStyle = '#dbeafe';
    ctx.font = '600 26px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('HDMI 1', 48, 86);
    ctx.font = '500 16px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('Lounge', 48, 118);
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.needsUpdate = true;
    return texture;
  }, []);
  useEffect(() => () => map.dispose(), [map]);

  return (
    <mesh receiveShadow renderOrder={2} raycast={() => null}>
      <planeGeometry args={[width, height]} />
      <meshPhysicalMaterial
        map={on ? map : null}
        emissive={on ? '#8ecae6' : '#000000'}
        emissiveMap={on ? map : null}
        emissiveIntensity={on ? 0.65 : 0}
        roughness={on ? 0.31 : 0.21}
        metalness={0}
        clearcoat={on ? 0.18 : 0.28}
        clearcoatRoughness={0.2}
        envMapIntensity={0.44}
        transparent={false}
        depthWrite
        polygonOffset
        polygonOffsetFactor={-2}
        polygonOffsetUnits={-2}
        color={on ? '#ffffff' : '#161b20'}
      />
    </mesh>
  );
}

/**
 * Samsung GLB screen in scene-root metres (Sketchfab Rx(-90) already applied).
 * Overlay is a FittedGltf child, so it inherits contain scale / pin / Ry(π).
 */
const TV_SCREEN = { x: 0.1297, y: 0.562, z: 0.0588, w: 1.544, h: 0.8685 };

function LoungeTelevision({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  const cab = LOUNGE.cab;
  const tv = FIXTURES.tv;
  return (
    <group position={[tv.x, cab.h, ROOM.depth]}>
      <FittedGltf
        url={ROOM_GLB.television}
        maxSize={[LOUNGE.tv.w, LOUNGE.tv.h, LOUNGE.tv.d]}
        position={[0, 0, 0]}
        rotation={[0, Math.PI, 0]}
        align="bottom"
        pin="front"
        fit="contain"
      >
        <group position={[TV_SCREEN.x, TV_SCREEN.y, TV_SCREEN.z]}>
          <TvScreen on={on} width={TV_SCREEN.w} height={TV_SCREEN.h} />
          {/* Use the fitted panel's transform so the hit follows the screen at oblique angles. */}
          <RoomHit
            onToggle={onToggle}
            hitId="tv"
            size={[TV_SCREEN.w + 0.05, TV_SCREEN.h + 0.04, 0.08]}
            position={[0, 0, 0.035]}
          />
          <pointLight
            position={[0, 0, 0.18]}
            intensity={on ? 0.55 : 0}
            distance={2.4}
            color="#9ec9e0"
          />
        </group>
      </FittedGltf>
    </group>
  );
}

const RUG_TOP = 0.013;
const RUG_TEXTURE = '/models/learning-room/optimized/reference/finishes/wool-jute';
const RUG_MAPS = {
  diff: `${RUG_TEXTURE}.webp?v=2`,
  nor: `${RUG_TEXTURE}-normal.webp?v=2`,
  rough: `${RUG_TEXTURE}-rough.webp?v=2`,
};

function rugLayer(width: number, depth: number, radius: number, height: number, bevel: number) {
  const w = width / 2 - bevel;
  const d = depth / 2 - bevel;
  const outline = new Shape();
  outline.moveTo(-w + radius, -d);
  outline.lineTo(w - radius, -d);
  outline.quadraticCurveTo(w, -d, w, -d + radius);
  outline.lineTo(w, d - radius);
  outline.quadraticCurveTo(w, d, w - radius, d);
  outline.lineTo(-w + radius, d);
  outline.quadraticCurveTo(-w, d, -w, d - radius);
  outline.lineTo(-w, -d + radius);
  outline.quadraticCurveTo(-w, -d, -w + radius, -d);
  const geometry = new ExtrudeGeometry(outline, {
    depth: height - bevel * 2,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 2,
    curveSegments: 4,
  });
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, bevel, 0);
  const positions = geometry.getAttribute('position');
  const contactUv = new Float32BufferAttribute(new Float32Array(positions.count * 2), 2);
  for (let i = 0; i < positions.count; i++) {
    contactUv.setXY(
      i,
      0.5 + positions.getX(i) / LOUNGE.rug.w,
      0.5 - positions.getZ(i) / LOUNGE.rug.d
    );
  }
  geometry.setAttribute('uv1', contactUv);
  // Both the wrapped edge and the face share a finish, so one draw is enough per layer.
  geometry.clearGroups();
  return geometry;
}

function Rug() {
  // Fifty-five coarse wool/jute pairs occupy half a metre of flatweave.
  const maps = useRepeatingPbr(RUG_MAPS, [2, 2]);
  const contact = useTexture(
    '/models/learning-room/optimized/reference/finishes/rug-contacts.png?v=2',
    (texture) => {
      texture.channel = 1;
    }
  );
  const { x, w, d, z } = LOUNGE.rug;
  const layers = useMemo(
    () => [
      {
        geometry: rugLayer(w, d, 0.013, 0.009, 0.002),
        color: '#d6c7ad',
      },
      {
        // A 19 mm jute turnover finishes each short end of the rug.
        geometry: rugLayer(w - 0.038, d - 0.004, 0.006, RUG_TOP - 0.006, 0.0015),
        color: '#ffffff',
      },
    ],
    [w, d]
  );
  useEffect(() => () => layers.forEach(({ geometry }) => geometry.dispose()), [layers]);
  return (
    <group position={[x + w / 2, 0.001, z + d / 2]}>
      {layers.map(({ geometry, color }, index) => (
        <mesh
          key={index}
          geometry={geometry}
          position-y={index === 0 ? 0 : 0.006}
          receiveShadow
          raycast={() => null}
        >
          <meshStandardMaterial
            map={maps.map}
            aoMap={contact}
            normalMap={maps.normalMap}
            roughnessMap={maps.roughnessMap}
            color={color}
            roughness={1}
            metalness={0}
            envMapIntensity={0.34}
            normalScale={[0.5, 0.5]}
          />
        </mesh>
      ))}
    </group>
  );
}

function LoungeFurniture({ onToggleDrawer }: { onToggleDrawer: (id: MediaDrawerId) => void }) {
  const { couch, table } = LOUNGE;
  return (
    <>
      <HouseModel
        asset="sofa"
        at={[couch.x + couch.w / 2, RUG_TOP - 0.004, couch.z + couch.d / 2]}
      />
      <HouseModel
        asset="coffee-table"
        at={[table.x + table.w / 2, RUG_TOP - 0.004, table.z + table.d / 2]}
      />
      <LoungeMediaConsole onToggle={onToggleDrawer} />
    </>
  );
}

function LoungeSconces({ lightsOn, dimmer }: { lightsOn: boolean; dimmer: number }) {
  const level = lightsOn ? 0.25 + dimmer * 0.75 : 0;
  const s1 = FIXTURES.loungeSconce1;
  const s2 = FIXTURES.loungeSconce2;
  return (
    <group>
      <WallLight position={[s1.x, s1.y, ROOM.depth]} rotationY={Math.PI} level={level} />
      <WallLight position={[s2.x, s2.y, ROOM.depth]} rotationY={Math.PI} level={level} />
    </group>
  );
}

type Props = {
  socketOn: boolean;
  onToggleSocket: () => void;
  powerLive: boolean;
  lightLive: boolean;
  dimmer: number;
  tvOn: boolean;
  onReady: () => void;
  onCycleDimmer: () => void;
  onToggleTv: () => void;
  onToggleDrawer: (id: MediaDrawerId) => void;
};

export function LoungeRun({
  powerLive,
  socketOn,
  onToggleSocket,
  lightLive,
  dimmer,
  tvOn,
  onReady,
  onCycleDimmer,
  onToggleTv,
  onToggleDrawer,
}: Props) {
  // Hold the room poster until the lounge geometry has committed.
  useEffect(onReady, [onReady]);
  const flex = useMemo(
    () => new MeshStandardMaterial({ color: '#1c1d20', roughness: 0.64, metalness: 0.06 }),
    []
  );
  const lightsOn = lightLive && dimmer > 0.04;
  const screenOn = powerLive && socketOn && tvOn;
  const cab = LOUNGE.cab;
  const gpo = FIXTURES.loungeGpo;
  const tv = FIXTURES.tv;
  const cabEnd = cab.x + cab.w;
  // The GPO is turned to face the room, so its supply outlet (local -x) sits at +x.
  const plugX = gpo.x - OUTLET_PLUG.x;
  const plugZ = gpo.z - OUTLET_PLUG.z;

  return (
    <group>
      <Rug />
      <LoungeFurniture onToggleDrawer={onToggleDrawer} />
      <LoungeTelevision on={screenOn} onToggle={onToggleTv} />

      <group position={[gpo.x, gpo.y, gpo.z]} rotation={[0, Math.PI, 0]}>
        <SwitchedPowerPoint on={socketOn} onToggle={onToggleSocket} hitId="tvGpo" />
      </group>
      {/* TV lead: along the back of the unit, over its end, and a short drop to the plug. */}
      <PathWire
        points={[
          [tv.x + 0.56, cab.h + 0.2, ROOM.depth - 0.07],
          [tv.x + 0.64, cab.h + 0.05, ROOM.depth - 0.05],
          [tv.x + 0.7, cab.h + 0.014, ROOM.depth - 0.042],
          [cabEnd - 0.03, cab.h + 0.012, ROOM.depth - 0.038],
          [cabEnd + 0.025, cab.h - 0.035, ROOM.depth - 0.034],
          [cabEnd + 0.08, 0.17, ROOM.depth - 0.03],
          [plugX - 0.06, 0.13, plugZ],
          [plugX, gpo.y - 0.07, plugZ],
          [plugX, gpo.y + OUTLET_PLUG.y, plugZ],
        ]}
        radius={0.006}
        material={flex}
        live={powerLive && socketOn}
        segments={24}
        oval={1}
        soft={false}
      />

      <DimmerSwitch
        position={[FIXTURES.loungeDimmerA.x, FIXTURES.loungeDimmerA.y, FIXTURES.loungeDimmerA.z]}
        wall="board"
        level={dimmer}
        onCycle={onCycleDimmer}
      />
      <DimmerSwitch
        position={[FIXTURES.loungeDimmerB.x, FIXTURES.loungeDimmerB.y, FIXTURES.loungeDimmerB.z]}
        wall="lounge"
        level={dimmer}
        onCycle={onCycleDimmer}
      />

      <LoungeSconces lightsOn={lightsOn} dimmer={dimmer} />
    </group>
  );
}

preloadKeptGltf(ROOM_GLB.television);
