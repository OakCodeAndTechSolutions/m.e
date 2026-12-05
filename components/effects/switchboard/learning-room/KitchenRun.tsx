'use client';

import { useFrame } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import { useEffect, useRef, useMemo } from 'react';
import {
  Box3,
  CanvasTexture,
  Group,
  MathUtils,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  Path,
  Quaternion,
  Shape,
  Sprite,
  SRGBColorSpace,
  Vector3,
} from 'three';
import { PathWire } from '../wiring/PathWire';
import { dressCooktop, dressKitchenProduct } from './appliance-dress';
import { prepareBuiltInOven } from './appliance-hinge';
import { HouseModel } from './HouseModel';
import { TiledSplash } from './TiledSplash';
import { Dishwasher } from './Dishwasher';
import { Refrigerator } from './Refrigerator';
import { FittedGltf, findNamed } from './FittedGltf';
import { PaintedPlaster } from './FinishedInterior';
import {
  JoineryBay,
  JoineryEndPanel,
  JoineryFascia,
  JoineryFridgeHousing,
  JoineryKick,
  JoineryOvenDrawer,
  JoineryPacker,
  JoinerySubtop,
} from './KitchenJoinery';
import { HOUSE_GLB, POLYHAVEN, ROOM_GLB } from './room-assets';
import { useRepeatingPbr } from './room-textures';
import { preloadKeptGltf, useKeptGltf } from './useKeptGltf';
import { WallSwitch } from './WallSwitch';
import { FIXTURES, KITCHEN, KITCHEN_BAYS, ROOM, type RoomInteractId } from './room-layout';
import { RoomHit } from './RoomHit';
import { OUTLET_PLUG, PowerPointPlate, SwitchedPowerPoint } from './SwitchedPowerPoint';
import { ApplianceConnection } from './ApplianceConnection';

const BENCH_T = 0.03;
const BENCH_EDGE = 0.0018;
const BENCH_EXTRUSION = {
  depth: BENCH_T - BENCH_EDGE * 2,
  bevelEnabled: true,
  bevelSize: BENCH_EDGE,
  bevelThickness: BENCH_EDGE,
  bevelSegments: 1,
  steps: 1,
};
const FACE = KITCHEN.benchDepth;
/** Center of overlay doors (hinge on FACE, 18 mm thick). */
const FRONT = FACE + 0.018;
/** Marble hole sits under the rim so the cupboard never shows around the bowls. */
const SINK_CUT = { w: 0.732, d: 0.447, cz: 0.3 } as const;
/** The built-in oven sits above a shallow drawer and a 16 mm rail. */
const RAIL_H = 0.016;
const OVEN_H = 0.595;
const OVEN_DRAWER_H = KITCHEN.benchH - KITCHEN.kickH - RAIL_H - OVEN_H;
const FILL = 0.018;
const PACK = 0.01;
const HOUSING_H = KITCHEN.upperY + KITCHEN.upperH;
const FRIDGE_W = 0.953;
const FRIDGE_H = 1.82;
const FRIDGE_GABLE_DEPTH = 0.692;

/** A continuous honed slab, with the sink cut into it and a softened exposed edge. */
function BenchRun({ startX, endX, sinkX }: { startX: number; endX: number; sinkX: number }) {
  const maps = useRepeatingPbr(POLYHAVEN.marbleSlab, [0.45, 0.45]);
  const slab = useMemo(() => {
    const outline = new Shape();
    const front = -(KITCHEN.benchDepth + 0.03 - BENCH_EDGE);
    outline.moveTo(startX - 0.004 + BENCH_EDGE, -BENCH_EDGE);
    outline.lineTo(endX + 0.004 - BENCH_EDGE, -BENCH_EDGE);
    outline.lineTo(endX + 0.004 - BENCH_EDGE, front);
    outline.lineTo(startX - 0.004 + BENCH_EDGE, front);
    outline.closePath();

    const cut = new Path();
    const left = sinkX - SINK_CUT.w / 2 - BENCH_EDGE;
    const right = sinkX + SINK_CUT.w / 2 + BENCH_EDGE;
    const back = -(SINK_CUT.cz - SINK_CUT.d / 2 - BENCH_EDGE);
    const innerFront = -(SINK_CUT.cz + SINK_CUT.d / 2 + BENCH_EDGE);
    cut.moveTo(left, back);
    cut.lineTo(left, innerFront);
    cut.lineTo(right, innerFront);
    cut.lineTo(right, back);
    cut.closePath();
    outline.holes.push(cut);
    return outline;
  }, [startX, endX, sinkX]);
  return (
    <mesh
      position={[0, KITCHEN.benchH + BENCH_EDGE, 0]}
      rotation-x={-Math.PI / 2}
      castShadow
      receiveShadow
    >
      <extrudeGeometry args={[slab, BENCH_EXTRUSION]} />
      <meshStandardMaterial
        map={maps.map}
        normalMap={maps.normalMap}
        normalScale={[0.14, 0.14]}
        roughnessMap={maps.roughnessMap}
        roughness={1}
      />
    </mesh>
  );
}

function SplashUpstand({ x0, x1 }: { x0: number; x1: number }) {
  const w = x1 - x0;
  const maps = useRepeatingPbr(POLYHAVEN.marbleSlab, [Math.max(1.2, w / 2.1), 0.12]);
  return (
    <group>
      <mesh
        position={[(x0 + x1) / 2, KITCHEN.benchH + BENCH_T + 0.012, 0.022]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[w, 0.024, 0.018]} />
        <meshStandardMaterial
          map={maps.map}
          normalMap={maps.normalMap}
          roughnessMap={maps.roughnessMap}
          roughness={1}
          normalScale={[0.14, 0.14]}
          envMapIntensity={1.05}
        />
      </mesh>
      <mesh position={[(x0 + x1) / 2, KITCHEN.benchH + BENCH_T + 0.001, 0.032]}>
        <boxGeometry args={[w, 0.003, 0.004]} />
        <meshStandardMaterial color="#aaa9a1" roughness={0.7} />
      </mesh>
    </group>
  );
}

function UnderCabinetLed({ x0, x1, live }: { x0: number; x1: number; live: boolean }) {
  const w = x1 - x0;
  if (w < 0.12) return null;
  const y = KITCHEN.upperY + 0.002;
  const z = KITCHEN.upperDepth - 0.05;
  const cx = (x0 + x1) / 2;
  return (
    <group>
      <mesh position={[cx, y, z]} castShadow>
        <boxGeometry args={[w - 0.06, 0.008, 0.017]} />
        <meshStandardMaterial color="#c5c9ce" metalness={0.7} roughness={0.28} />
      </mesh>
      <mesh position={[cx, y - 0.004, z]}>
        <boxGeometry args={[w - 0.063, 0.0014, 0.013]} />
        <meshStandardMaterial
          color="#fff6e0"
          emissive="#fff1c2"
          emissiveIntensity={live ? 1.1 : 0.08}
          roughness={0.3}
        />
      </mesh>
    </group>
  );
}

/** Line the duct chase to the ceiling, following the deeper refrigerator tower. */
function KitchenBulkhead({ x0, x1, depth }: { x0: number; x1: number; depth: number }) {
  const h = ROOM.height - HOUSING_H;
  return (
    <mesh position={[(x0 + x1) / 2, HOUSING_H + h / 2, depth / 2]} receiveShadow castShadow>
      <boxGeometry args={[x1 - x0, h, depth]} />
      <PaintedPlaster size={[x1 - x0, h]} color="#eee9df" />
    </mesh>
  );
}

function fitExtractorChimney(root: Object3D) {
  dressKitchenProduct(root);
  root.traverse((part) => {
    const mesh = part as Mesh;
    if (!mesh.isMesh || (mesh.material as MeshStandardMaterial).name !== 'Hood_metal') return;
    const geometry = mesh.geometry.clone();
    geometry.computeBoundingBox();
    const bounds = geometry.boundingBox!;
    // Only the top row of the telescoping duct extends. The canopy retains its original proportions.
    const width = bounds.max.x - bounds.min.x;
    const top = bounds.min.y + ((KITCHEN.upperH + 0.005) * width) / KITCHEN_BAYS.cook.w;
    const vertices = geometry.getAttribute('position');
    for (let i = 0; i < vertices.count; i++) {
      if (vertices.getY(i) > bounds.max.y - 0.0005) vertices.setY(i, top);
    }
    vertices.needsUpdate = true;
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    mesh.geometry = geometry;
  });
}

function ToasterFlex() {
  const mat = useMemo(
    () => new MeshStandardMaterial({ color: '#1c1d20', roughness: 0.64, metalness: 0.06 }),
    []
  );
  const t = FIXTURES.toaster;
  const g = FIXTURES.gpoDouble;
  const bench = KITCHEN.benchH + BENCH_T;
  return (
    <PathWire
      points={[
        [t.x + 0.06, bench + 0.022, t.z + 0.01],
        [t.x + 0.104, bench + 0.007, 0.347],
        [t.x + 0.136, bench + 0.005, 0.304],
        [t.x + 0.146, bench + 0.009, 0.244],
        [g.x - 0.075, bench + 0.026, 0.17],
        [g.x - 0.063, bench + 0.073, 0.116],
        [g.x - 0.055, g.y - 0.061, 0.075],
        [g.x + OUTLET_PLUG.x, g.y - 0.066, g.z + OUTLET_PLUG.z],
        [g.x + OUTLET_PLUG.x, g.y + OUTLET_PLUG.y, g.z + OUTLET_PLUG.z],
      ]}
      radius={0.0042}
      material={mat}
      segments={32}
      oval={1}
      soft={false}
    />
  );
}

function hingeParts(root: Object3D, match: RegExp, extra?: RegExp): Group | null {
  const existing = root.userData.hinge as Group | undefined;
  if (existing) return existing;
  const parts: Object3D[] = [];
  root.traverse((obj) => {
    if (!obj.name) return;
    if (match.test(obj.name) || (extra && extra.test(obj.name))) parts.push(obj);
  });
  if (!parts.length) return null;
  const box = new Box3();
  for (const part of parts) box.expandByObject(part);
  const worldHinge = new Vector3((box.min.x + box.max.x) / 2, box.min.y, box.min.z + 0.014);
  const host = parts[0]!.parent;
  if (!host) return null;
  const local = worldHinge.clone();
  host.worldToLocal(local);
  const pivot = new Group();
  pivot.name = 'hinge-pivot';
  host.add(pivot);
  pivot.position.copy(local);
  const q = new Quaternion();
  host.getWorldQuaternion(q).invert();
  pivot.quaternion.copy(q);
  const inner = new Group();
  inner.name = 'hinge-inner';
  pivot.add(inner);
  pivot.updateWorldMatrix(true, false);
  inner.updateWorldMatrix(true, false);
  for (const part of parts) inner.attach(part);
  root.userData.hinge = inner;
  return inner;
}

/** Product GLB whose door/glass mesh drops open around the bottom-front edge. */
function HingedAppliance({
  open,
  supplied,
  doorMatch,
  extraMatch,
  openAngle = 1.2,
  axis = 'x',
  url,
  maxSize,
  position,
  rotation,
  align,
  pin,
  pinPad,
  fit,
  preScale,
  envIntensity,
  hide,
  prepare,
  hitId,
  hitSize,
  onToggle,
}: {
  hitId: 'oven' | 'dishwasher';
  supplied: boolean;
  hitSize: [number, number, number];
  onToggle: () => void;
  url: string;
  maxSize: [number, number, number];
  position?: [number, number, number];
  rotation?: [number, number, number];
  align?: 'bottom' | 'center';
  pin?: 'center' | 'min' | 'front' | 'back';
  pinPad?: number;
  fit?: 'contain' | 'width' | 'height' | 'stretch';
  preScale?: number;
  envIntensity?: number;
  hide?: RegExp;
  prepare?: (root: Object3D) => void;
  open: boolean;
  doorMatch: RegExp;
  extraMatch?: RegExp;
  openAngle?: number;
  axis?: 'x' | 'y';
}) {
  const clock = useRef<Object3D | undefined>(undefined);
  useEffect(() => {
    if (clock.current) clock.current.visible = supplied;
  }, [supplied]);
  const pivot = useRef<Group | null>(null);
  const handleLocal = useRef<Matrix4 | null>(null);
  const hitGroup = useRef<Group>(null);
  useFrame(({ invalidate }, delta) => {
    const g = pivot.current;
    if (!g) return;
    const target = open ? openAngle : 0;
    const current = g.rotation[axis];
    if (current !== target) {
      g.rotation[axis] =
        Math.abs(current - target) < 0.0005
          ? target
          : MathUtils.damp(current, target, 8, Math.min(delta, 0.1));
      invalidate();
    }
    const hit = hitGroup.current;
    if (!hit || !handleLocal.current) return;
    g.updateWorldMatrix(true, false);
    hit.visible = true;
    hit.matrix.multiplyMatrices(g.matrixWorld, handleLocal.current);
    hit.updateMatrixWorld(true);
  });
  return (
    <>
      <FittedGltf
        url={url}
        maxSize={maxSize}
        position={position}
        rotation={rotation}
        align={align}
        pin={pin}
        pinPad={pinPad}
        fit={fit}
        preScale={preScale}
        envIntensity={envIntensity}
        hide={hide}
        prepare={prepare ?? dressKitchenProduct}
        onReady={(root) => {
          clock.current = root.getObjectByName('oven-clock-lit');
          if (clock.current) clock.current.visible = supplied;
          const pre = findNamed(root, /^door_drop$/);
          const hinge = (pre as Group | null) ?? hingeParts(root, doorMatch, extraMatch);
          pivot.current = hinge;
          const handle = findNamed(root, /^(oven|dishwasher)-door-handle$/);
          if (!hinge || !handle) return;
          // Measure the fitted hardware once and store the hit box in hinge space.
          const centre = new Box3().setFromObject(handle).getCenter(new Vector3());
          hinge.updateWorldMatrix(true, false);
          handleLocal.current = hinge.matrixWorld
            .clone()
            .invert()
            .multiply(new Matrix4().makeTranslation(centre.x, centre.y, centre.z));
        }}
      />
      <group ref={hitGroup} matrixAutoUpdate={false} visible={false}>
        <RoomHit hitId={hitId} size={hitSize} onToggle={onToggle} pullable />
      </group>
    </>
  );
}

function CookIsolator({
  position,
  on,
  onToggle,
}: {
  position: [number, number, number];
  on: boolean;
  onToggle: () => void;
}) {
  return <WallSwitch position={position} wall="kitchen" on={on} onToggle={onToggle} isolator />;
}

function CookPot({ boiling, position }: { boiling: boolean; position: [number, number, number] }) {
  const steam = useRef<Group>(null);
  const vapour = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 96;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    for (let i = 0; i < 13; i++) {
      const t = i / 12;
      const x = 48 + Math.sin(t * 7 + 1.2) * (3 + t * 12);
      const y = 108 - t * 86;
      const radius = 8 + t * 14;
      const falloff = ctx.createRadialGradient(x, y, 1, x, y, radius);
      falloff.addColorStop(0, 'rgba(239,242,242,.34)');
      falloff.addColorStop(1, 'rgba(239,242,242,0)');
      ctx.fillStyle = falloff;
      ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
    return new CanvasTexture(canvas);
  }, []);
  useEffect(() => () => vapour.dispose(), [vapour]);
  useFrame(({ clock }) => {
    const g = steam.current;
    if (!g) return;
    g.visible = boiling;
    if (!boiling) return;
    g.children.forEach((child, i) => {
      const t = (clock.elapsedTime * 0.7 + i * 0.22) % 1;
      child.position.y = 0.164 + t * 0.105;
      child.position.x = 0.091 + Math.sin(clock.elapsedTime * 2 + i) * 0.008;
      child.scale.set(0.045 + t * 0.055, 0.065 + t * 0.09, 1);
      (child as Sprite).material.opacity = Math.sin(t * Math.PI) * 0.28;
    });
  });
  return (
    <group position={position}>
      <HouseModel asset="casserole" at={[0, 0, 0]} />
      <group ref={steam} visible={boiling}>
        {Array.from({ length: 4 }, (_, i) => (
          <sprite key={i} raycast={() => null}>
            <spriteMaterial map={vapour} transparent depthWrite={false} toneMapped={false} />
          </sprite>
        ))}
      </group>
    </group>
  );
}

function ToastSlices({ heating, at }: { heating: boolean; at: [number, number, number] }) {
  const bread = useRef<Group>(null);
  useFrame((_, dt) => {
    if (bread.current)
      bread.current.position.y = MathUtils.damp(
        bread.current.position.y,
        heating ? -0.057 : 0,
        heating ? 8 : 18,
        Math.min(dt, 0.1)
      );
  });
  return (
    <group position={at}>
      <group ref={bread}>
        {[-0.031, 0.031].map((z) => (
          <HouseModel key={z} asset="bread-slice" at={[0, 0, z]} />
        ))}
      </group>
    </group>
  );
}

function InstalledSink({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  const { scene } = useKeptGltf(HOUSE_GLB['sink-mixer']);
  const { fixture, lever } = useMemo(() => {
    const fixture = scene.clone(true);
    fixture.traverse((part) => {
      if (!(part as Mesh).isMesh) return;
      part.castShadow = part.receiveShadow = true;
      part.raycast = () => null;
    });
    const lever = fixture.getObjectByName('mixer-lever');
    if (!lever) throw new Error('Missing sink mixer lever');
    fixture.updateWorldMatrix(true, true);
    const frame = new Group();
    frame.position.set(-0.029, 0.11, -0.186);
    fixture.add(frame);
    frame.attach(lever);
    fixture.remove(frame);
    frame.remove(lever);
    return { fixture, lever };
  }, [scene]);
  const mixer = useRef<Group>(null);
  useFrame(({ invalidate }, dt) => {
    if (!mixer.current) return;
    const target = on ? -0.37 : 0;
    const current = mixer.current.rotation.z;
    if (current === target) return;
    mixer.current.rotation.z =
      Math.abs(current - target) < 0.001
        ? target
        : MathUtils.damp(current, target, 15, Math.min(dt, 0.1));
    invalidate();
  });
  return (
    <group position={[FIXTURES.sink.x, KITCHEN.benchH + BENCH_T, SINK_CUT.cz]}>
      <primitive object={fixture} dispose={null} />
      <group ref={mixer} position={[-0.029, 0.11, -0.186]}>
        <primitive object={lever} dispose={null} />
        <RoomHit
          onToggle={onToggle}
          hitId="sink"
          position={[0, 0.045, 0]}
          size={[0.071, 0.124, 0.096]}
        />
      </group>
    </group>
  );
}

function Cooktop({ live, benchTop }: { live: boolean; benchTop: number }) {
  const [idle, level] = useTexture([
    '/models/learning-room/optimized/real/cooktop-lutz-idle.jpg',
    '/models/learning-room/optimized/real/cooktop-level.png',
  ]);
  const face = useRef<MeshStandardMaterial | null>(null);
  useEffect(() => {
    if (face.current) face.current.emissiveIntensity = live ? 1.8 : 0;
  }, [live]);
  return (
    <FittedGltf
      url={ROOM_GLB.cooktop}
      maxSize={[0.58, 0.06, 0.52]}
      position={[FIXTURES.cooktop.x, benchTop, FIXTURES.cooktop.z]}
      align="bottom"
      fit="width"
      prepare={dressCooktop}
      envIntensity={1}
      onReady={(root) => {
        root.traverse((part) => {
          const material = (part as Mesh).material as MeshStandardMaterial | undefined;
          if (material?.name !== 'Material.009') return;
          idle.flipY = level.flipY = false;
          idle.colorSpace = SRGBColorSpace;
          material.map = idle;
          material.emissiveMap = level;
          material.emissive.set('#ff4425');
          material.emissiveIntensity = live ? 1.8 : 0;
          material.needsUpdate = true;
          face.current = material;
        });
      }}
    />
  );
}

function TapWater({ x, y, z }: { x: number; y: number; z: number }) {
  return (
    <mesh position={[x, y - 0.207, z]}>
      <cylinderGeometry args={[0.0036, 0.0055, 0.414, 12]} />
      <meshPhysicalMaterial
        color="#d6e0df"
        transparent
        opacity={0.35}
        roughness={0.055}
        ior={1.33}
        clearcoat={1}
        clearcoatRoughness={0.06}
        depthWrite={false}
      />
    </mesh>
  );
}

type KitchenProps = {
  socketOn: boolean;
  onToggleSocket: () => void;
  lightsOn: boolean;
  powerLive: boolean;
  fridgeLive: boolean;
  dishwasherLive: boolean;
  ovenLive: boolean;
  hobLive: boolean;
  isolatorOn: boolean;
  fridgeOpen: boolean;
  toasterPop: boolean;
  dishwasherRunning: boolean;
  sinkOn: boolean;
  boiling: boolean;
  openById: Partial<Record<RoomInteractId, boolean>>;
  onToggle: (id: RoomInteractId) => void;
  onToggleToaster: () => void;
  onToggleIsolator: () => void;
  onToggleSink: () => void;
  onToggleBoil: () => void;
};

export function KitchenRun({
  socketOn,
  onToggleSocket,
  lightsOn,
  powerLive,
  fridgeLive,
  dishwasherLive,
  ovenLive,
  hobLive,
  isolatorOn,
  fridgeOpen,
  toasterPop,
  dishwasherRunning,
  sinkOn,
  boiling,
  openById = {},
  onToggle = () => {},
  onToggleToaster,
  onToggleIsolator,
  onToggleSink,
  onToggleBoil,
}: KitchenProps) {
  const sink = KITCHEN_BAYS.sink;
  const cabA = KITCHEN_BAYS.cabA;
  const cook = KITCHEN_BAYS.cook;
  const cabL = KITCHEN_BAYS.cabL;
  const dw = KITCHEN_BAYS.dw;
  const cabR = KITCHEN_BAYS.cabR;
  const fridge = KITCHEN_BAYS.fridge;

  const joineryEnd = fridge.x;
  const cookX = FIXTURES.cooktop.x;
  const toasterX = FIXTURES.toaster.x;
  const benchY = KITCHEN.benchH;
  const benchTop = KITCHEN.benchH + BENCH_T;
  const benchZ = 0.32;
  const splashY = KITCHEN.splashGpoY;
  const splashZ = 0.018;
  const splashH = KITCHEN.upperY - (KITCHEN.benchH + BENCH_T) - 0.01;
  const hood = FIXTURES.rangehood;

  const ovenOpen = !!openById.oven;
  const dwOpen = !!openById.dishwasher;
  const joineryState = { panels: openById, onToggle };

  const fridgeLeft = fridge.x + (fridge.w - FRIDGE_W) / 2;
  const fridgeMid = fridgeLeft + FRIDGE_W / 2;
  const ovenY = KITCHEN.kickH + OVEN_DRAWER_H;
  const gableDepth = KITCHEN.benchDepth + 0.018;
  const kickEnd = fridge.x;
  // Keep one appliance accent in the shader rather than five mostly dark lights.
  // Appliance surfaces retain their own powered/emissive state.
  const glow =
    ovenOpen && ovenLive
      ? {
          position: [FIXTURES.oven.x, 0.48, 0.4],
          intensity: 0.35,
          distance: 0.8,
          color: '#fdba74',
        }
      : dwOpen && dishwasherLive
        ? {
            position: [dw.x + dw.w / 2, 0.46, 0.42],
            intensity: 0.22,
            distance: 0.7,
            color: '#e8eef5',
          }
        : powerLive && socketOn && toasterPop
          ? {
              position: [toasterX, benchY + 0.26, 0.34],
              intensity: 0.35,
              distance: 1.1,
              color: '#fde68a',
            }
          : {
              position: [cookX, benchY + 0.18, 0.3],
              intensity: hobLive && boiling ? 0.18 : 0,
              distance: 0.5,
              color: '#fdba74',
            };

  return (
    <group>
      <KitchenBulkhead x0={0} x1={fridge.x} depth={KITCHEN.upperDepth - 0.006} />
      <KitchenBulkhead x0={fridge.x} x1={fridge.x + fridge.w} depth={FRIDGE_GABLE_DEPTH - 0.016} />
      <JoineryKick x={sink.x - FILL} w={dw.x - (sink.x - FILL)} returns />
      <JoineryKick x={dw.x + dw.w} w={kickEnd - dw.x - dw.w} returns />
      <JoineryEndPanel x={sink.x - FILL} w={FILL} h={KITCHEN.benchH} depth={gableDepth} />
      <JoineryEndPanel
        x={sink.x - FILL}
        w={FILL}
        y={KITCHEN.upperY}
        h={KITCHEN.upperH}
        depth={KITCHEN.upperDepth + 0.018}
      />
      <BenchRun startX={KITCHEN.startX} endX={joineryEnd} sinkX={FIXTURES.sink.x} />
      <JoinerySubtop
        x={KITCHEN.startX}
        w={joineryEnd - KITCHEN.startX}
        cutX={sink.x}
        cutW={sink.w}
        cutZ0={0}
        cutZ1={KITCHEN.benchDepth}
      />
      <TiledSplash
        at={[KITCHEN.startX, benchTop, splashZ]}
        width={joineryEnd - KITCHEN.startX}
        height={splashH}
      />
      <SplashUpstand x0={KITCHEN.startX} x1={joineryEnd} />
      <UnderCabinetLed x0={sink.x} x1={cook.x} live={lightsOn} />
      <UnderCabinetLed x0={cabL.x} x1={fridge.x} live={lightsOn} />

      <JoineryBay
        {...joineryState}
        hitId="sink-base"
        x={sink.x}
        w={sink.w}
        y={0}
        h={KITCHEN.benchH}
        depth={KITCHEN.benchDepth}
        kind="base"
        openTop
      />
      <JoineryBay
        {...joineryState}
        hitId="cabA-base"
        x={cabA.x}
        w={cabA.w}
        y={0}
        h={KITCHEN.benchH}
        depth={KITCHEN.benchDepth}
        kind="base"
      />
      <JoineryBay
        {...joineryState}
        hitId="cabL-base"
        x={cabL.x}
        w={cabL.w}
        y={0}
        h={KITCHEN.benchH}
        depth={KITCHEN.benchDepth}
        kind="base"
      />
      <JoineryBay
        {...joineryState}
        hitId="cabR-base"
        x={cabR.x}
        w={cabR.w}
        y={0}
        h={KITCHEN.benchH}
        depth={KITCHEN.benchDepth}
        kind="base"
      />

      <JoineryBay
        {...joineryState}
        hitId="sink-upper"
        x={sink.x}
        w={sink.w}
        y={KITCHEN.upperY}
        h={KITCHEN.upperH}
        depth={KITCHEN.upperDepth}
        kind="upper"
      />
      <JoineryBay
        {...joineryState}
        hitId="cabA-upper"
        x={cabA.x}
        w={cabA.w}
        y={KITCHEN.upperY}
        h={KITCHEN.upperH}
        depth={KITCHEN.upperDepth}
        kind="upper"
      />
      <JoineryBay
        {...joineryState}
        hitId="cabL-upper"
        x={cabL.x}
        w={cabL.w}
        y={KITCHEN.upperY}
        h={KITCHEN.upperH}
        depth={KITCHEN.upperDepth}
        kind="upper"
      />
      <JoineryBay
        {...joineryState}
        hitId="dw-upper"
        x={dw.x}
        w={dw.w}
        y={KITCHEN.upperY}
        h={KITCHEN.upperH}
        depth={KITCHEN.upperDepth}
        kind="upper"
      />
      <JoineryBay
        {...joineryState}
        hitId="cabR-upper"
        x={cabR.x}
        w={cabR.w}
        y={KITCHEN.upperY}
        h={KITCHEN.upperH}
        depth={KITCHEN.upperDepth}
        kind="upper"
      />

      <InstalledSink on={sinkOn} onToggle={onToggleSink} />
      <Cooktop live={hobLive && boiling} benchTop={benchTop} />
      <JoineryOvenDrawer
        {...joineryState}
        x={cook.x}
        w={cook.w}
        y={KITCHEN.kickH}
        h={OVEN_DRAWER_H}
      />
      <HingedAppliance
        url={ROOM_GLB.oven}
        supplied={ovenLive}
        hitId="oven"
        hitSize={[0.49, 0.08, 0.09]}
        onToggle={() => onToggle('oven')}
        maxSize={[cook.w - 0.008, OVEN_H, 0.72]}
        position={[FIXTURES.oven.x, ovenY, FRONT]}
        rotation={[0, -Math.PI / 2, 0]}
        align="bottom"
        pin="front"
        pinPad={0.024}
        preScale={0.001}
        fit="width"
        envIntensity={1}
        prepare={prepareBuiltInOven}
        open={ovenOpen}
        doorMatch={/^oven-door-/}
        openAngle={Math.PI * 0.495}
      />
      <JoineryPacker x={cook.x} y={ovenY} h={OVEN_H} depth={KITCHEN.benchDepth} />
      <JoineryPacker x={cook.x + cook.w - 0.007} y={ovenY} h={OVEN_H} depth={KITCHEN.benchDepth} />
      <JoineryFascia
        x={cook.x + PACK}
        w={cook.w - PACK * 2}
        y={KITCHEN.benchH - RAIL_H}
        h={RAIL_H}
      />
      <FittedGltf
        url={ROOM_GLB.hood}
        maxSize={[cook.w, KITCHEN.upperH + 0.005, 0.5]}
        position={[FIXTURES.rangehood.x, KITCHEN.upperY, 0.011]}
        align="bottom"
        pin="back"
        fit="stretch"
        prepare={fitExtractorChimney}
        envIntensity={1}
      />
      <Dishwasher open={dwOpen} running={dishwasherLive && dishwasherRunning} onToggle={onToggle} />
      <JoineryFascia x={dw.x + PACK} w={dw.w - PACK * 2} y={KITCHEN.benchH - RAIL_H} h={RAIL_H} />
      <JoineryFridgeHousing
        {...joineryState}
        x={fridge.x}
        w={fridge.w}
        h={HOUSING_H}
        openingX={fridgeLeft}
        openingW={FRIDGE_W}
        openingH={FRIDGE_H}
        depth={FRIDGE_GABLE_DEPTH}
      />
      <Refrigerator
        onToggle={onToggle}
        leftOpen={fridgeOpen}
        panels={openById}
        supplied={fridgeLive}
        at={[fridgeMid, 0, 0.035]}
      />
      <FittedGltf
        url={ROOM_GLB.toaster}
        maxSize={[0.31, 0.204, 0.195]}
        position={[toasterX, benchTop, 0.34]}
        prepare={dressKitchenProduct}
        envIntensity={1}
      />

      <RoomHit
        onToggle={onToggleBoil}
        hitId="cooktop"
        size={[0.56, 0.1, 0.48]}
        position={[cookX, benchY + 0.08, benchZ]}
      />
      <RoomHit
        onToggle={onToggleToaster}
        hitId="toaster"
        size={[0.32, 0.22, 0.2]}
        position={[toasterX, benchY + 0.14, benchZ]}
      />

      <CookPot
        boiling={hobLive && boiling}
        position={[cookX - 0.132, benchTop + 0.0029, FIXTURES.cooktop.z - 0.103]}
      />
      {sinkOn && (
        <TapWater x={FIXTURES.sink.x + 0.0884} y={benchTop + 0.228} z={SINK_CUT.cz - 0.00543} />
      )}
      <HouseModel asset="oven-roast" at={[FIXTURES.oven.x, ovenY + 0.132, 0.372]} />
      <ToastSlices
        heating={powerLive && socketOn && toasterPop}
        at={[toasterX - 0.012, benchTop + 0.183, 0.34]}
      />

      <group position={[FIXTURES.gpoDouble.x, FIXTURES.gpoDouble.y, FIXTURES.gpoDouble.z]}>
        <SwitchedPowerPoint on={socketOn} onToggle={onToggleSocket} hitId="gpoDouble" />
      </group>
      <group position={[FIXTURES.gpoSingle.x, FIXTURES.gpoSingle.y, FIXTURES.gpoSingle.z]}>
        <PowerPointPlate />
      </group>
      <ApplianceConnection
        appliance="fridge"
        cupboardOpen={!!openById['fridge-overhead-left']}
        onToggle={() => onToggle('fridgeGpo')}
      />
      <ApplianceConnection
        appliance="dishwasher"
        cupboardOpen={!!openById['cabR-base']}
        onToggle={() => onToggle('dwGpo')}
      />
      <CookIsolator
        position={[FIXTURES.cookIsolator.x, splashY, splashZ]}
        on={isolatorOn}
        onToggle={onToggleIsolator}
      />
      <ToasterFlex />

      <pointLight
        position={glow.position as [number, number, number]}
        intensity={glow.intensity}
        distance={glow.distance}
        color={glow.color}
      />
      <pointLight
        position={[hood.x, 1.48, 0.28]}
        intensity={lightsOn ? 0.28 : 0}
        distance={2.6}
        color="#f4f1ea"
      />
    </group>
  );
}

preloadKeptGltf(ROOM_GLB.oven);
preloadKeptGltf(ROOM_GLB.cooktop);
preloadKeptGltf(ROOM_GLB.toaster);
preloadKeptGltf(ROOM_GLB.hood);
preloadKeptGltf(HOUSE_GLB.casserole);
preloadKeptGltf(HOUSE_GLB['bread-slice']);
