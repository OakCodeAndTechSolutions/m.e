'use client';

import { RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { ExtrudeGeometry, LatheGeometry, MathUtils, Path, Shape, Vector2, type Group } from 'three';
import { OUTLET_PLUG } from './kitchen/appliance-connections';
import { RoomHit } from './RoomHit';
import type { RoomInteractId } from './room-layout';
import { FITTING_PLASTIC, FITTING_ROUGHNESS, useFittingLegend } from './type-i-plastic';

const OUTLET_CENTRES = [-0.029, 0.029] as const;
const FACE_FRONT = 0.0145;
const FACE_THICKNESS = 0.0065;
const ROCKER_Y = 0.02;

export { OUTLET_PLUG };

/** Cuts a blind recess with a rectangular opening in the visible surface of the fitting. */
function recess(x: number, y: number, width: number, height: number, angle = 0) {
  const path = new Path();
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const corners = [
    [-width / 2, -height / 2],
    [-width / 2, height / 2],
    [width / 2, height / 2],
    [width / 2, -height / 2],
  ] as const;
  for (const [index, [dx, dy]] of corners.entries()) {
    const px = x + dx * cos - dy * sin;
    const py = y + dx * sin + dy * cos;
    if (index === 0) path.moveTo(px, py);
    else path.lineTo(px, py);
  }
  path.closePath();
  return path;
}

/** Eight eased corners around each moulded socket insert on a C2000 twin plate. */
function socketOutline(x: number, inset = 0) {
  const width = 0.0154 - inset;
  const height = 0.0185 - inset;
  const bevel = 0.0059;
  const points: [number, number][] = [
    [-width + bevel, -height],
    [width - bevel, -height],
    [width, -height + bevel],
    [width, height - bevel],
    [width - bevel, height],
    [-width + bevel, height],
    [-width, height - bevel],
    [-width, -height + bevel],
  ];
  const shape = new Shape();
  const cy = -0.01;
  const vertex = (i: number) => points[i % points.length]!;
  for (let i = 0; i < points.length; i++) {
    const [px, py] = vertex(i);
    const [ax, ay] = vertex(i + points.length - 1);
    const [bx, by] = vertex(i + 1);
    const startX = x + px + 0.13 * (ax - px);
    const startY = cy + py + 0.13 * (ay - py);
    if (i === 0) shape.moveTo(startX, startY);
    else shape.lineTo(startX, startY);
    shape.quadraticCurveTo(x + px, cy + py, x + px + 0.13 * (bx - px), cy + py + 0.13 * (by - py));
  }
  shape.closePath();
  return shape;
}

function makeSocketInsert() {
  const socket = socketOutline(0, 0.0005);
  socket.holes.push(
    recess(-0.0085, -0.0035, 0.0028, 0.009, -Math.PI / 6),
    recess(0.0085, -0.0035, 0.0028, 0.009, Math.PI / 6),
    recess(0, -0.0175, 0.0028, 0.0095)
  );
  return new ExtrudeGeometry(socket, {
    depth: 0.002,
    bevelEnabled: true,
    bevelThickness: 0.00025,
    bevelSize: 0.0002,
    bevelSegments: 2,
    curveSegments: 6,
  });
}

function rockerOutline(x: number, y: number, hw: number, hh: number) {
  const r = hw * 0.72;
  const s = new Shape();
  s.moveTo(x - hw + r, y - hh);
  s.lineTo(x + hw - r, y - hh);
  s.quadraticCurveTo(x + hw, y - hh, x + hw, y - hh + r);
  s.lineTo(x + hw, y + hh - r);
  s.quadraticCurveTo(x + hw, y + hh, x + hw - r, y + hh);
  s.lineTo(x - hw + r, y + hh);
  s.quadraticCurveTo(x - hw, y + hh, x - hw, y + hh - r);
  s.lineTo(x - hw, y - hh + r);
  s.quadraticCurveTo(x - hw, y - hh, x - hw + r, y - hh);
  s.closePath();
  return s;
}

function makeOutletFace() {
  const hw = 0.057;
  const hh = 0.037;
  const r = 0.006;
  const shape = new Shape();
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  for (const x of OUTLET_CENTRES) {
    shape.holes.push(socketOutline(x), rockerOutline(x, ROCKER_Y, 0.0103, 0.0094));
  }
  return new ExtrudeGeometry(shape, {
    depth: FACE_THICKNESS,
    bevelEnabled: true,
    bevelSize: 0.0006,
    bevelThickness: 0.0006,
    bevelSegments: 2,
    curveSegments: 6,
  });
}

/** Two moulded shells, a parting line, grip ribs, and a tapered bend relief leading into the flex. */
function DownwardExitPlug({ dark }: { dark: boolean }) {
  const { shell, relief } = useMemo(() => {
    const s = new Shape();
    s.moveTo(-0.012, 0.009);
    s.quadraticCurveTo(-0.02, 0.008, -0.02, 0);
    s.lineTo(-0.018, -0.014);
    s.quadraticCurveTo(-0.017, -0.019, -0.009, -0.023);
    s.lineTo(-0.007, -0.028);
    s.lineTo(0.007, -0.028);
    s.lineTo(0.009, -0.023);
    s.quadraticCurveTo(0.017, -0.019, 0.018, -0.014);
    s.lineTo(0.02, 0);
    s.quadraticCurveTo(0.02, 0.008, 0.012, 0.009);
    s.quadraticCurveTo(0, 0.011, -0.012, 0.009);
    const shell = new ExtrudeGeometry(s, {
      depth: 0.009,
      bevelEnabled: true,
      bevelSize: 0.0012,
      bevelThickness: 0.0012,
      bevelSegments: 3,
      curveSegments: 5,
    });
    const profile = [new Vector2(0.0036, OUTLET_PLUG.y)];
    for (let i = 0; i < 4; i++) {
      const y = -0.045 + i * 0.0045;
      const r = 0.0039 + i * 0.0005;
      profile.push(
        new Vector2(r, y),
        new Vector2(r + 0.0009, y + 0.0008),
        new Vector2(r + 0.0009, y + 0.0021),
        new Vector2(r, y + 0.0027)
      );
    }
    profile.push(new Vector2(0.0065, -0.026));
    return { shell, relief: new LatheGeometry(profile, 18) };
  }, []);
  useEffect(
    () => () => {
      shell.dispose();
      relief.dispose();
    },
    [shell, relief]
  );
  const body = dark ? '#353634' : '#dad8cf';
  return (
    <group position-x={OUTLET_PLUG.x}>
      <mesh geometry={shell} position-z={FACE_FRONT + 0.001} castShadow>
        <meshStandardMaterial color={dark ? '#292b2a' : '#c6c4bb'} roughness={0.45} />
      </mesh>
      <mesh geometry={shell} position-z={FACE_FRONT + 0.012} castShadow>
        <meshStandardMaterial color={body} roughness={0.39} />
      </mesh>
      {[-0.006, -0.001, 0.004].map((y) => (
        <RoundedBox
          key={y}
          position={[0, y, FACE_FRONT + 0.0217]}
          args={[0.024, 0.0013, 0.0016]}
          radius={0.0006}
          smoothness={2}
        >
          <meshStandardMaterial color={body} roughness={0.43} />
        </RoundedBox>
      ))}
      <mesh geometry={relief} position-z={OUTLET_PLUG.z} castShadow>
        <meshStandardMaterial color={dark ? '#333532' : '#c5c4bb'} roughness={0.57} />
      </mesh>
    </group>
  );
}

/** A flush, unbranded Australian twin outlet. The optional plug occupies its left socket. */
export function PowerPointPlate({
  plugged = false,
  darkPlug = false,
  on = false,
  onToggle,
  hitId,
}: {
  plugged?: boolean;
  darkPlug?: boolean;
  on?: boolean;
  onToggle?: () => void;
  hitId?: RoomInteractId;
}) {
  const face = useMemo(() => makeOutletFace(), []);
  const socket = useMemo(() => makeSocketInsert(), []);
  const button = useMemo(() => {
    const geom = new ExtrudeGeometry(rockerOutline(0, 0, 0.0079, 0.007), {
      depth: 0.0024,
      bevelEnabled: true,
      bevelThickness: 0.0019,
      bevelSize: 0.0016,
      bevelSegments: 4,
      curveSegments: 8,
    });
    geom.translate(0, 0, -0.0012);
    return geom;
  }, []);
  const rating = useFittingLegend('10A', '#bcbcb5');
  useEffect(() => () => face.dispose(), [face]);
  useEffect(() => () => socket.dispose(), [socket]);
  useEffect(() => () => button.dispose(), [button]);
  const rocker = useRef<Group>(null);

  useFrame((_, delta) => {
    if (rocker.current) {
      rocker.current.rotation.x = MathUtils.damp(
        rocker.current.rotation.x,
        on ? -0.2 : 0.2,
        18,
        delta
      );
    }
  });

  return (
    <group>
      <RoundedBox
        args={[0.116, 0.076, 0.01]}
        radius={0.004}
        smoothness={3}
        position={[0, 0, 0.005]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color="#e1dfd6" roughness={0.48} />
      </RoundedBox>
      {OUTLET_CENTRES.map((x, index) => (
        <group key={x} position={[x, 0, 0]}>
          {rating && (!plugged || index === 1) && (
            <mesh position={[0, -0.009, FACE_FRONT + 0.00045]}>
              <planeGeometry args={[0.026, 0.006]} />
              <meshStandardMaterial map={rating} transparent depthWrite={false} roughness={0.45} />
            </mesh>
          )}
          {/* Darkness is behind the pin openings, inside the body of the faceplate. */}
          <mesh position={[0, -0.01, 0.0105]}>
            <planeGeometry args={[0.033, 0.039]} />
            <meshStandardMaterial color="#343532" roughness={0.95} />
          </mesh>
          <mesh geometry={socket} position-z={FACE_FRONT - 0.0019} castShadow receiveShadow>
            <meshStandardMaterial color={FITTING_PLASTIC} roughness={FITTING_ROUGHNESS} />
          </mesh>
          <mesh position={[0, ROCKER_Y, 0.011]}>
            <planeGeometry args={[0.019, 0.017]} />
            <meshStandardMaterial color="#89867e" roughness={0.8} />
          </mesh>
          <group
            ref={index === 0 ? rocker : undefined}
            position={[0, ROCKER_Y, FACE_FRONT]}
            rotation={[index === 0 && on ? -0.2 : 0.2, 0, 0]}
          >
            <mesh geometry={button}>
              <meshStandardMaterial color={FITTING_PLASTIC} roughness={FITTING_ROUGHNESS} />
            </mesh>
            {index === 0 && on && (
              <mesh position={[0, 0.004, 0.00315]}>
                <planeGeometry args={[0.006, 0.0012]} />
                <meshStandardMaterial color="#a54737" roughness={0.72} />
              </mesh>
            )}
          </group>
        </group>
      ))}
      <mesh geometry={face} position-z={FACE_FRONT - FACE_THICKNESS} castShadow receiveShadow>
        <meshStandardMaterial color={FITTING_PLASTIC} roughness={FITTING_ROUGHNESS} />
      </mesh>
      {plugged && <DownwardExitPlug dark={darkPlug} />}
      {hitId && onToggle && (
        <RoomHit
          onToggle={onToggle}
          hitId={hitId}
          position={[OUTLET_PLUG.x, ROCKER_Y, 0.035]}
          size={[0.054, 0.048, 0.04]}
        />
      )}
    </group>
  );
}

export function SwitchedPowerPoint({
  on,
  onToggle,
  hitId,
}: {
  on: boolean;
  onToggle: () => void;
  hitId: RoomInteractId;
}) {
  return <PowerPointPlate plugged on={on} onToggle={onToggle} hitId={hitId} />;
}
