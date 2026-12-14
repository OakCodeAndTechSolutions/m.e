'use client';

import { useEffect, useMemo, type ReactNode } from 'react';
import { ExtrudeGeometry, Path, Shape } from 'three';
import type { Vec3 } from '../switchboard/circuit-data';
import { CORD_PORTS, type CordedAppliance } from './kitchen/appliance-connections';

/** The cable passes through a bored panel. The narrow lip finishes the hole on its inside face. */
export function CordPortPanel({
  appliance,
  size,
  centre,
  children,
}: {
  appliance: CordedAppliance;
  size: Vec3;
  centre: Vec3;
  children: ReactNode;
}) {
  const side = appliance === 'dishwasher';
  const { centre: port, radius } = CORD_PORTS[appliance];
  const [w, h, d] = size;
  const [x, y, z] = centre;
  const geometry = useMemo(() => {
    const hw = (side ? d : w) / 2;
    const hh = (side ? h : d) / 2;
    const depth = side ? w : h;
    const shape = new Shape();
    shape.moveTo(-hw, -hh);
    shape.lineTo(hw, -hh);
    shape.lineTo(hw, hh);
    shape.lineTo(-hw, hh);
    shape.closePath();
    const hole = new Path();
    hole.absarc(
      side ? z - port[2] : port[0] - x,
      side ? port[1] - y : z - port[2],
      radius,
      0,
      2 * Math.PI,
      true
    );
    shape.holes.push(hole);
    const panel = new ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 12 });
    panel.translate(0, 0, -depth / 2);
    if (side) panel.rotateY(Math.PI / 2);
    else panel.rotateX(-Math.PI / 2);
    return panel;
  }, [d, h, port, radius, side, w, x, y, z]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <group>
      <mesh position={centre} geometry={geometry} castShadow receiveShadow raycast={() => null}>
        {children}
      </mesh>
      <mesh
        position={[side ? x + w / 2 : port[0], side ? port[1] : y + h / 2, port[2]]}
        rotation={side ? [0, Math.PI / 2, 0] : [-Math.PI / 2, 0, 0]}
        raycast={() => null}
      >
        <torusGeometry args={[radius, 0.0016, 6, 32]} />
        <meshStandardMaterial color="#42403c" roughness={0.64} />
      </mesh>
    </group>
  );
}
