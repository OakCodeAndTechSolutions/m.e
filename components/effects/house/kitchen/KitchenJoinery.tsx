'use client';

import { useFrame } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import { createContext, useContext, useEffect, useMemo, useRef, type ReactNode } from 'react';
import {
  BufferGeometry,
  CurvePath,
  DataTexture,
  LinearFilter,
  RedFormat,
  Float32BufferAttribute,
  Group,
  LineCurve3,
  MathUtils,
  QuadraticBezierCurve3,
  Vector3,
} from 'three';
import { KITCHEN, KITCHEN_BAYS, type RoomInteractId } from '../room-layout';
import { CordPortPanel } from '../CordPortPanel';
import type { CordedAppliance } from './appliance-connections';
import { RoomHit } from '../RoomHit';
import { CabinetHinges, DrawerRunners } from './CabinetHardware';
import { CUTLERY_DRAWER_IDS, type CupboardId } from './kitchen-handles';

type HandleState = {
  panels: Partial<Record<RoomInteractId, boolean>>;
  onToggle: (id: RoomInteractId) => void;
};

/** Grey-green lower cabinets with a chalk return above, both with the same satin surface. */
const JOINERY = '#788275';
const UPPER = '#d9d8cf';
const JoineryFinish = createContext(JOINERY);
const JOINERY_IN = '#d9d7d1';
const KICK = '#616a61';
const HANDLE = '#d2d3d2';

const PANEL = 0.018;
const REVEAL = 0.0025;
const DOOR_T = 0.018;
const KICK_RECESS = 0.036;
const HANDLE_LEN = 0.138;
const HANDLE_R = 0.005;
const HANDLE_PROJ = 0.021; // centre of the 10 mm bar, measured from the raised rail
const FIELD_DROP = 0.006;

function HandleMat() {
  const roughness = useTexture(
    '/models/learning-room/optimized/reference/brushed-steel/roughness.jpg'
  );
  return (
    <meshStandardMaterial
      color={HANDLE}
      roughness={0.9}
      roughnessMap={roughness}
      metalness={0.96}
    />
  );
}

/** Diffuse occlusion at the three joined edges of a shelf and all four rear-panel edges. */
function cabinetContact(back: boolean) {
  const size = 64;
  const data = new Uint8Array(size * size);
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      const u = (col + 0.5) / size,
        v = (row + 0.5) / size;
      const side = Math.min(u, 1 - u),
        end = back ? Math.min(v, 1 - v) : 1 - v;
      const contact = (1 - 0.4 * Math.exp(-side * 19)) * (1 - 0.42 * Math.exp(-end * 13));
      const skylight = back ? 0.72 : 1 - 0.24 * v;
      data[row * size + col] = Math.round(255 * contact * skylight);
    }
  }
  const map = new DataTexture(data, size, size, RedFormat);
  map.magFilter = map.minFilter = LinearFilter;
  map.needsUpdate = true;
  return map;
}
const CARCASS_CONTACT = { shelf: cabinetContact(false), back: cabinetContact(true) };

function LaminateFinish({
  color,
  interior,
  contact,
}: {
  color: string;
  interior?: boolean;
  contact?: keyof typeof CARCASS_CONTACT;
}) {
  const [normal, roughness] = useTexture([
    '/models/learning-room/optimized/reference/finishes/resin-normal.jpg',
    '/models/learning-room/optimized/reference/finishes/resin-roughness.jpg',
  ]);
  return (
    <meshStandardMaterial
      color={color}
      aoMap={contact ? CARCASS_CONTACT[contact] : null}
      roughness={interior ? 1 : 0.77}
      normalMap={normal}
      normalScale={[0.1, 0.1]}
      roughnessMap={roughness}
    />
  );
}

function Box({
  w,
  h,
  d,
  position,
  interior,
  cordPort,
  contact,
}: {
  w: number;
  h: number;
  d: number;
  position: [number, number, number];
  interior?: boolean;
  cordPort?: CordedAppliance;
  contact?: keyof typeof CARCASS_CONTACT;
}) {
  const finish = useContext(JoineryFinish);
  if (w < 0.004 || h < 0.004 || d < 0.004) return null;
  const material = (
    <LaminateFinish color={interior ? JOINERY_IN : finish} interior={interior} contact={contact} />
  );
  if (cordPort) {
    return (
      <CordPortPanel appliance={cordPort} size={[w, h, d]} centre={position}>
        {material}
      </CordPortPanel>
    );
  }
  return (
    <mesh position={position} castShadow receiveShadow raycast={() => null}>
      <boxGeometry args={[w, h, d]} />
      {material}
    </mesh>
  );
}

/** Berrilee proportions: a 60 mm rail, sloping field shoulder and 3 mm pencil-round edge. */
function DoorFront({ w, h }: { w: number; h: number }) {
  const color = useContext(JoineryFinish);
  const geometry = useMemo(() => {
    const vertices: number[] = [];
    const uv: number[] = [];
    const indices: number[] = [];
    const contours = [
      [0.001, 0],
      [0, 0.001],
      [0, DOOR_T - 0.003],
      [0.0004, DOOR_T - 0.0015],
      [0.0015, DOOR_T - 0.0004],
      [0.003, DOOR_T],
    ];
    // The shallow front below the oven and short cutlery fronts are plain rails.
    if (h >= 0.2) {
      contours.push(
        [0.058, DOOR_T],
        [0.059, DOOR_T - 0.0006],
        [0.0615, DOOR_T - 0.0048],
        [0.0625, DOOR_T - FIELD_DROP]
      );
    }
    for (const [inset, z] of contours as [number, number][]) {
      for (const [x, y] of [
        [inset, inset],
        [w - inset, inset],
        [w - inset, h - inset],
        [inset, h - inset],
      ] as [number, number][]) {
        vertices.push(x, y, z);
        uv.push(x / 0.38, y / 0.38);
      }
    }
    indices.push(0, 2, 1, 0, 3, 2);
    for (let ring = 0; ring < contours.length - 1; ring++) {
      for (let side = 0; side < 4; side++) {
        const i = ring * 4 + side,
          j = ring * 4 + ((side + 1) % 4);
        indices.push(i, j, j + 4, i, j + 4, i + 4);
      }
    }
    const last = (contours.length - 1) * 4;
    indices.push(last, last + 1, last + 2, last, last + 2, last + 3);
    const mesh = new BufferGeometry();
    mesh.setAttribute('position', new Float32BufferAttribute(vertices, 3));
    mesh.setAttribute('uv', new Float32BufferAttribute(uv, 2));
    mesh.setIndex(indices);
    const flat = mesh.toNonIndexed();
    flat.computeVertexNormals();
    mesh.dispose();
    return flat;
  }, [w, h]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry} castShadow receiveShadow raycast={() => null}>
      <LaminateFinish color={color} />
    </mesh>
  );
}

/** A continuous bent bar. Both ends return into the recessed field of the moving front. */
function BarHandle({
  position,
  vertical,
  length = HANDLE_LEN,
}: {
  position: [number, number, number];
  vertical: boolean;
  length?: number;
}) {
  const path = useMemo(() => {
    const half = length / 2 - HANDLE_R;
    const bend = 0.011;
    const footZ = -HANDLE_PROJ - FIELD_DROP;
    const p = (x: number, z: number) => new Vector3(x, 0, z);
    const curve = new CurvePath<Vector3>();
    curve.add(new LineCurve3(p(-half, footZ), p(-half, -bend)));
    curve.add(new QuadraticBezierCurve3(p(-half, -bend), p(-half, 0), p(-half + bend, 0)));
    curve.add(new LineCurve3(p(-half + bend, 0), p(half - bend, 0)));
    curve.add(new QuadraticBezierCurve3(p(half - bend, 0), p(half, 0), p(half, -bend)));
    curve.add(new LineCurve3(p(half, -bend), p(half, footZ)));
    return curve;
  }, [length]);
  return (
    <mesh
      position={position}
      rotation-z={vertical ? Math.PI / 2 : 0}
      castShadow
      raycast={() => null}
    >
      <tubeGeometry args={[path, 32, HANDLE_R, 12, false]} />
      <HandleMat />
    </mesh>
  );
}

function HingedDoor({
  x,
  y,
  z,
  w,
  h,
  hinge,
  open,
  handle,
  horizontal = false,
  hitId,
  onToggle,
}: {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  hinge: 'left' | 'right';
  open: boolean;
  handle: 'left' | 'right';
  horizontal?: boolean;
  hitId: RoomInteractId;
  onToggle: () => void;
}) {
  const pivot = useRef<Group>(null);
  const dir = hinge === 'left' ? -1 : 1;
  useFrame(({ invalidate }, dt) => {
    if (!pivot.current) return;
    const target = open ? dir * 1.22 : 0;
    const current = pivot.current.rotation.y;
    if (current === target) return;
    pivot.current.rotation.y =
      Math.abs(current - target) < 0.0005
        ? target
        : MathUtils.damp(current, target, 9, Math.min(dt, 0.1));
    invalidate();
  });
  const originX = hinge === 'left' ? x : x + w;
  const inset = 0.036;
  const hx = handle === 'left' ? inset : w - inset;
  // Align the near end of each pull with the opening corner, 38 mm from the rail.
  const endSetback = 0.038 + HANDLE_LEN / 2;
  const grip: [number, number, number] = [
    horizontal ? w / 2 : hx,
    horizontal ? 0.052 : y >= KITCHEN.upperY ? endSetback : h - endSetback,
    DOOR_T + HANDLE_PROJ,
  ];
  const length = horizontal ? 0.106 : HANDLE_LEN;
  return (
    <group position={[originX, y, z]}>
      <CabinetHinges pivot={pivot} height={h} right={hinge === 'right'} />
      <group ref={pivot}>
        <group position={[hinge === 'left' ? 0 : -w, 0, 0]}>
          <DoorFront w={w} h={h} />
          <BarHandle position={grip} length={length} vertical={!horizontal} />
          <RoomHit
            hitId={hitId}
            onToggle={onToggle}
            position={grip}
            size={horizontal ? [length + 0.025, 0.058, 0.072] : [0.054, length + 0.028, 0.076]}
            pullable
          />
        </group>
      </group>
    </group>
  );
}

function Carcass({
  x,
  y,
  w,
  h,
  depth,
  kick = 0,
  openTop = false,
  shelf = true,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  depth: number;
  kick?: number;
  shelf?: boolean;
  /** Leave the top open so a sink can drop through. */
  openTop?: boolean;
}) {
  const y0 = y + kick;
  const ih = h - kick;
  const back = PANEL * 0.6;
  const cx = x + w / 2;
  const zMid = depth / 2;
  const innerW = w - 2 * PANEL;
  const sideH = ih;
  const sideMidY = y0 + sideH / 2;
  return (
    <group>
      <Box
        w={PANEL}
        h={sideH}
        d={depth}
        position={[x + PANEL / 2, sideMidY, zMid]}
        interior
        cordPort={x === KITCHEN_BAYS.cabR.x && kick > 0 ? 'dishwasher' : undefined}
      />
      <Box w={PANEL} h={sideH} d={depth} position={[x + w - PANEL / 2, sideMidY, zMid]} interior />
      <Box
        w={innerW}
        h={PANEL}
        d={depth}
        position={[cx, y0 + PANEL / 2, zMid]}
        interior
        contact="shelf"
      />
      {!openTop && (
        <Box w={innerW} h={PANEL} d={depth} position={[cx, y0 + ih - PANEL / 2, zMid]} interior />
      )}
      <Box
        w={innerW}
        h={openTop ? sideH - PANEL : ih - 2 * PANEL}
        d={back}
        position={[cx, y0 + (openTop ? sideH : ih) / 2, back / 2]}
        contact="back"
        interior
      />
      {!openTop && shelf && (
        <Box
          w={innerW - 0.004}
          h={PANEL * 0.7}
          d={depth - back - 0.04}
          position={[cx, y0 + ih * 0.48, zMid + 0.01]}
          contact="shelf"
          interior
        />
      )}
    </group>
  );
}

function SlidingDrawer({
  at,
  w,
  h,
  open,
  hitId,
  onToggle,
}: {
  at: [number, number, number];
  w: number;
  h: number;
  open: boolean;
  hitId: RoomInteractId;
  onToggle: () => void;
}) {
  const slide = useRef<Group>(null);
  useFrame(({ invalidate }, dt) => {
    if (!slide.current) return;
    const target = open ? 0.433 : 0;
    const current = slide.current.position.z;
    if (current === target) return;
    slide.current.position.z =
      Math.abs(current - target) < 0.0005
        ? target
        : MathUtils.damp(current, target, 10, Math.min(dt, 0.1));
    invalidate();
  });
  const length = w < 0.3 ? 0.106 : HANDLE_LEN;
  const grip: [number, number, number] = [w / 2, h / 2, DOOR_T + HANDLE_PROJ];
  const boxDepth = 0.47;
  const boxWidth = w - PANEL * 2;
  const wall = 0.012;
  const innerH = Math.min(0.126, h * 0.64);
  return (
    <group position={at}>
      <DrawerRunners width={w} depth={boxDepth} moving={false} />
      <group ref={slide}>
        <DrawerRunners width={w} depth={boxDepth} moving />
        <DoorFront w={w} h={h} />
        <BarHandle position={grip} vertical={false} length={length} />
        <RoomHit
          hitId={hitId}
          position={grip}
          size={[length + 0.026, 0.058, 0.076]}
          onToggle={onToggle}
          pullable
        />
        <Box
          w={boxWidth}
          h={wall}
          d={boxDepth}
          position={[w / 2, wall / 2, -boxDepth / 2]}
          interior
        />
        <Box
          w={boxWidth}
          h={innerH}
          d={wall}
          position={[w / 2, innerH / 2, -boxDepth + wall / 2]}
          interior
        />
        {[PANEL + wall / 2, w - PANEL - wall / 2].map((x) => (
          <Box
            key={x}
            w={wall}
            h={innerH}
            d={boxDepth - wall}
            position={[x, innerH / 2, -(boxDepth - wall) / 2]}
            interior
          />
        ))}
      </group>
    </group>
  );
}

function KickMat() {
  return (
    <meshStandardMaterial color={KICK} roughness={0.38} metalness={0.18} envMapIntensity={0.85} />
  );
}

/** Recessed vinyl plinth — 18 mm front, dark lining so the toe-space is not a cave. */
export function JoineryKick({ x, w, returns = true }: { x: number; w: number; returns?: boolean }) {
  const t = 0.018;
  const frontZ = KITCHEN.benchDepth + DOOR_T - KICK_RECESS;
  const h = KITCHEN.kickH - 0.004;
  const y = h / 2 + 0.002;
  const liningZ = frontZ - 0.032;
  return (
    <group>
      <mesh position={[x + w / 2, y, frontZ - t / 2]} castShadow receiveShadow raycast={() => null}>
        <boxGeometry args={[w, h, t]} />
        <KickMat />
      </mesh>
      <mesh position={[x + w / 2, y, liningZ]} receiveShadow raycast={() => null}>
        <boxGeometry args={[Math.max(0.02, w - t * 2), h - 0.006, 0.01]} />
        <meshStandardMaterial color="#16181a" roughness={0.88} metalness={0.04} />
      </mesh>
      {returns && (
        <>
          <mesh
            position={[x + t / 2, y, (frontZ - t) / 2]}
            castShadow
            receiveShadow
            raycast={() => null}
          >
            <boxGeometry args={[t, h, Math.max(0.02, frontZ - t)]} />
            <KickMat />
          </mesh>
          <mesh
            position={[x + w - t / 2, y, (frontZ - t) / 2]}
            castShadow
            receiveShadow
            raycast={() => null}
          >
            <boxGeometry args={[t, h, Math.max(0.02, frontZ - t)]} />
            <KickMat />
          </mesh>
        </>
      )}
    </group>
  );
}

export function JoineryFascia({
  x,
  w,
  y,
  h,
  depth,
}: {
  x: number;
  w: number;
  y: number;
  h: number;
  depth?: number;
}) {
  if (h < 0.006) return null;
  const face = depth ?? KITCHEN.benchDepth + DOOR_T;
  return (
    <Box
      w={w - REVEAL}
      h={h - REVEAL}
      d={DOOR_T}
      position={[x + w / 2, y + h / 2, face - DOOR_T / 2]}
    />
  );
}

/** Finished gable / scribe filler, floor to a given height. */
export function JoineryEndPanel({
  x,
  w,
  y = 0,
  h,
  depth,
}: {
  x: number;
  w: number;
  y?: number;
  h: number;
  depth: number;
}) {
  if (w < 0.006 || h < 0.02) return null;
  return (
    <JoineryFinish.Provider value={y >= KITCHEN.upperY || h > KITCHEN.benchH ? UPPER : JOINERY}>
      <Box w={w} h={h} d={depth} position={[x + w / 2, y + h / 2, depth / 2]} />
    </JoineryFinish.Provider>
  );
}

/** 6–8 mm laminate packer between an appliance and the neighbouring door. */
export function JoineryPacker({
  x,
  y,
  h,
  depth,
}: {
  x: number;
  y: number;
  h: number;
  depth: number;
}) {
  const w = 0.007;
  if (h < 0.04) return null;
  return <Box w={w} h={h} d={0.018} position={[x + w / 2, y + h / 2, depth + 0.009]} />;
}

/**
 * Fridge tower with 18 mm lacquered gables and an accessible overhead cupboard.
 * Opening is the appliance cutout; leftover width is equal scribes.
 */
export function JoineryFridgeHousing({
  x,
  w,
  h,
  openingX,
  openingW,
  openingH,
  depth,
  panels,
  onToggle,
}: {
  x: number;
  w: number;
  h: number;
  openingX: number;
  openingW: number;
  openingH: number;
  depth: number;
} & HandleState) {
  const leftW = openingX - x;
  const rightW = x + w - (openingX + openingW);
  const canopyH = h - openingH;
  const kickH = KITCHEN.kickH - 0.004;
  const kickZ = depth - KICK_RECESS - 0.009;
  const overheadW = (openingW - 3 * REVEAL) / 2;
  return (
    <JoineryFinish.Provider value={UPPER}>
      <JoineryEndPanel x={x} w={leftW - PANEL - REVEAL} h={h} depth={depth - REVEAL} />
      <JoineryEndPanel x={openingX - PANEL} w={PANEL} h={h} depth={depth} />
      <JoineryEndPanel x={openingX + openingW} w={PANEL} h={h} depth={depth} />
      <JoineryEndPanel
        x={openingX + openingW + PANEL + REVEAL}
        w={rightW - PANEL - REVEAL}
        h={h}
        depth={depth - REVEAL}
      />
      {leftW > 0.008 && (
        <mesh
          position={[x + leftW / 2, kickH / 2 + 0.002, kickZ]}
          castShadow
          receiveShadow
          raycast={() => null}
        >
          <boxGeometry args={[leftW, kickH, 0.018]} />
          <KickMat />
        </mesh>
      )}
      {rightW > 0.008 && (
        <mesh
          position={[openingX + openingW + rightW / 2, kickH / 2 + 0.002, kickZ]}
          castShadow
          receiveShadow
          raycast={() => null}
        >
          <boxGeometry args={[rightW, kickH, 0.018]} />
          <KickMat />
        </mesh>
      )}
      {canopyH > 0.02 && (
        <>
          {(['fridge-overhead-left', 'fridge-overhead-right'] as const).map((hitId, index) => (
            <HingedDoor
              key={hitId}
              x={openingX + REVEAL + index * (overheadW + REVEAL)}
              y={openingH + REVEAL}
              z={depth - DOOR_T}
              w={overheadW}
              h={canopyH - 2 * REVEAL}
              hinge={index === 0 ? 'left' : 'right'}
              handle={index === 0 ? 'right' : 'left'}
              horizontal
              open={!!panels[hitId]}
              hitId={hitId}
              onToggle={() => onToggle(hitId)}
            />
          ))}
          <Box
            w={openingW}
            h={PANEL}
            d={depth}
            position={[openingX + openingW / 2, h - PANEL / 2, depth / 2]}
          />
          <Box
            w={openingW}
            h={PANEL}
            d={depth - PANEL}
            position={[openingX + openingW / 2, openingH + PANEL / 2, (depth - PANEL) / 2]}
            cordPort="fridge"
            interior
          />
        </>
      )}
    </JoineryFinish.Provider>
  );
}

/** Matching laminate drawer under the built-in oven. */
export function JoineryOvenDrawer({
  x,
  w,
  y,
  h,
  panels,
  onToggle,
}: {
  x: number;
  w: number;
  y: number;
  h: number;
} & HandleState) {
  const depth = KITCHEN.benchDepth;
  const frontW = w - REVEAL * 2;
  const frontH = h - REVEAL * 2;
  return (
    <group>
      <Box w={PANEL} h={h} d={depth} position={[x + PANEL / 2, y + h / 2, depth / 2]} />
      <Box w={PANEL} h={h} d={depth} position={[x + w - PANEL / 2, y + h / 2, depth / 2]} />
      <Box
        w={w - 2 * PANEL}
        h={PANEL}
        d={depth}
        position={[x + w / 2, y + PANEL / 2, depth / 2]}
        interior
      />
      <Box
        w={w - 2 * PANEL}
        h={h - PANEL}
        d={PANEL * 0.6}
        position={[x + w / 2, y + PANEL + (h - PANEL) / 2, PANEL * 0.3]}
        interior
      />
      <SlidingDrawer
        at={[x + REVEAL, y + REVEAL, depth]}
        w={frontW}
        h={frontH}
        open={!!panels['oven-drawer']}
        hitId="oven-drawer"
        onToggle={() => onToggle('oven-drawer')}
      />
    </group>
  );
}

/** 14 mm oak strip under the marble so the bench isn't floating on a flat hex. */
export function JoinerySubtop({
  x,
  w,
  cutX,
  cutW,
  cutZ0,
  cutZ1,
}: {
  x: number;
  w: number;
  cutX?: number;
  cutW?: number;
  cutZ0?: number;
  cutZ1?: number;
}) {
  const y = KITCHEN.benchH - 0.006;
  const d = KITCHEN.benchDepth;
  const h = 0.014;
  if (cutX == null || cutW == null || cutZ0 == null || cutZ1 == null) {
    return <Box w={w + 0.01} h={h} d={d} position={[x + w / 2, y, d / 2]} />;
  }
  const x1 = x + w;
  const cutR = cutX + cutW;
  const backD = Math.max(0, cutZ0 - 0);
  const frontD = Math.max(0, d - cutZ1);
  return (
    <group>
      <Box w={cutX - x} h={h} d={d} position={[x + (cutX - x) / 2, y, d / 2]} />
      <Box w={x1 - cutR} h={h} d={d} position={[cutR + (x1 - cutR) / 2, y, d / 2]} />
      {backD >= 0.004 && (
        <Box w={cutW} h={h} d={backD} position={[cutX + cutW / 2, y, backD / 2]} />
      )}
      {frontD >= 0.004 && (
        <Box w={cutW} h={h} d={frontD} position={[cutX + cutW / 2, y, (cutZ1 + d) / 2]} />
      )}
    </group>
  );
}

export function JoineryBay({
  x,
  w,
  y,
  h,
  depth,
  kind,
  openTop = false,
  hitId,
  panels,
  onToggle,
}: {
  x: number;
  w: number;
  y: number;
  h: number;
  depth: number;
  hitId: CupboardId | 'cabA-base';
  kind: 'base' | 'upper';
  openTop?: boolean;
} & HandleState) {
  const kick = kind === 'base' ? KITCHEN.kickH : 0;
  const doorY = y + kick + REVEAL;
  const doorH = h - kick - REVEAL * 2;
  const doorZ = depth;
  const pair = w >= 0.55 && hitId !== 'cabA-base';
  const doorW = pair ? (w - REVEAL * 3) / 2 : w - REVEAL * 2;
  const leftX = x + REVEAL;
  let fronts: ReactNode = null;
  if (hitId === 'cabA-base') {
    const count = CUTLERY_DRAWER_IDS.length;
    const usable = doorH - REVEAL * (count - 1);
    const weights = [0.34, 0.27, 0.215, 0.175];
    let bottom = doorY;
    fronts = CUTLERY_DRAWER_IDS.map((id, i) => {
      const dh = usable * weights[i]!;
      const frontY = bottom;
      bottom += dh + REVEAL;
      return (
        <SlidingDrawer
          key={id}
          at={[leftX, frontY, doorZ]}
          w={doorW}
          h={dh}
          open={!!panels[id]}
          hitId={id}
          onToggle={() => onToggle(id)}
        />
      );
    });
  } else if (pair) {
    const rightId = `${hitId}-right` as const;
    fronts = (
      <>
        <HingedDoor
          x={leftX}
          y={doorY}
          z={doorZ}
          w={doorW}
          h={doorH}
          hinge="left"
          handle="right"
          open={!!panels[hitId]}
          hitId={hitId}
          onToggle={() => onToggle(hitId)}
        />
        <HingedDoor
          x={leftX + doorW + REVEAL}
          y={doorY}
          z={doorZ}
          w={doorW}
          h={doorH}
          hinge="right"
          handle="left"
          open={!!panels[rightId]}
          hitId={rightId}
          onToggle={() => onToggle(rightId)}
        />
      </>
    );
  } else {
    fronts = (
      <HingedDoor
        x={leftX}
        y={doorY}
        z={doorZ}
        w={doorW}
        h={doorH}
        hinge="left"
        handle="right"
        open={!!panels[hitId]}
        hitId={hitId}
        onToggle={() => onToggle(hitId)}
      />
    );
  }

  return (
    <JoineryFinish.Provider value={kind === 'base' ? JOINERY : UPPER}>
      <Carcass
        x={x}
        y={y}
        w={w}
        h={h}
        depth={depth - 0.004}
        kick={kick}
        openTop={openTop}
        shelf={hitId !== 'cabA-base'}
      />
      {fronts}
    </JoineryFinish.Provider>
  );
}
