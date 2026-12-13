'use client';

import type { RefObject } from 'react';
import type { Group } from 'three';
import { BOARD } from '../circuit-data';
import { DevicePart } from '../devices/DeviceRow';
import { MM, NOSE_LAYOUT } from '../din';
import { useRoomTarget } from '../learning-room/use-room-target';

type Props = {
  handleRef: RefObject<Group | null>;
  /** Physical contact position, independent of upstream supply. */
  on: boolean;
  isolator?: boolean;
  label?: string;
  deviceId: string;
  onToggle: () => void;
  disabled?: boolean;
  onHover?: () => void;
  onHoverEnd?: () => void;
};

const OPENING_H = NOSE_LAYOUT.toggle.openingHeight;

export function ModuleToggle({
  handleRef,
  on,
  isolator = false,
  label = 'breaker',
  deviceId,
  onToggle,
  disabled = false,
  onHover,
  onHoverEnd,
}: Props) {
  const target = useRoomTarget({
    activate: onToggle,
    prompt: (on ? 'Turn off ' : 'Turn on ') + label.toLowerCase(),
    device: { id: deviceId, kind: 'toggle' },
    enabled: !disabled,
    onHover,
    onLeave: onHoverEnd,
  });

  return (
    <group>
      {/* O.OFF and I.ON are printed on the barrel, so the lever itself carries its contact flag. */}
      <group ref={handleRef} position={[0, -0.6 * MM, -NOSE_LAYOUT.toggle.pivot]}>
        <DevicePart name={isolator ? 'lever-main' : 'lever-rcbo'} />
      </group>

      <mesh visible={false} position={[0, 0, 3.2 * MM]} {...target}>
        <boxGeometry args={[BOARD.rcboWidth * 0.92, OPENING_H + 2 * MM, 12 * MM]} />
      </mesh>
    </group>
  );
}
