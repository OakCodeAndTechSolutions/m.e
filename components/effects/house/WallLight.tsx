'use client';

import { RoundedBox } from '@react-three/drei';

type Props = {
  position: [number, number, number];
  rotationY: number;
  level: number;
};

const bronze = { color: '#53483f', metalness: 0.77, roughness: 0.39 };

/** Existing dimmed outlets carry the two gallery lights, centred over their prints. */
export function WallLight({ position, rotationY, level }: Props) {
  return (
    <group position={position} rotation-y={rotationY}>
      <RoundedBox args={[0.104, 0.052, 0.022]} radius={0.0016} smoothness={2} position-z={0.011}>
        <meshStandardMaterial {...bronze} />
      </RoundedBox>
      <RoundedBox
        args={[0.014, 0.008, 0.148]}
        radius={0.001}
        smoothness={2}
        position={[0, 0.018, 0.093]}
        castShadow
      >
        <meshStandardMaterial {...bronze} />
      </RoundedBox>
      <group position={[0, 0.018, 0.175]} rotation-x={-0.26}>
        <RoundedBox args={[0.4, 0.015, 0.019]} radius={0.0014} smoothness={2} castShadow>
          <meshStandardMaterial {...bronze} />
        </RoundedBox>
        <mesh position-y={-0.0076} rotation-x={Math.PI / 2}>
          <planeGeometry args={[0.383, 0.011]} />
          <meshStandardMaterial
            color="#eee3c9"
            emissive="#ffdeb2"
            emissiveIntensity={level * 9}
            roughness={0.47}
          />
        </mesh>
      </group>
    </group>
  );
}
