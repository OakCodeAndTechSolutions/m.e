'use client';

import { Print } from './BoardModel';
import { BOARD, mainSwitchX, moduleBodyZ } from './circuit-data';
import { DIN_Z, MM, NOSE_LAYOUT } from './din';
import { TOGGLE_OFF, TOGGLE_ON, useDampRotation } from './hooks/useDampRotation';
import { ModuleToggle } from './parts/ModuleToggle';

type Props = {
  on: boolean;
  onToggle: () => void;
  onHover: (id: string | null) => void;
  disabled?: boolean;
};

/** Main switch: an isolator with a red handle so it stands apart from the RCBOs. */
export function MainSwitch({ on, onToggle, onHover, disabled = false }: Props) {
  const handleRef = useDampRotation(on ? TOGGLE_ON : TOGGLE_OFF);
  const nose = DIN_Z.nose;
  const hover = () => onHover('main');
  const unhover = () => onHover(null);

  return (
    <group name="main-switch" position={[mainSwitchX(), BOARD.railY, moduleBodyZ()]}>
      <Print name="face-main" at={[0, NOSE_LAYOUT.label.y, nose + 0.05 * MM]} />

      <group name="interact:main-toggle" position={[0, NOSE_LAYOUT.toggle.y, nose]}>
        <ModuleToggle
          handleRef={handleRef}
          on={on}
          isolator
          label="Main switch"
          deviceId="main"
          onToggle={onToggle}
          disabled={disabled}
          onHover={hover}
          onHoverEnd={unhover}
        />
      </group>
    </group>
  );
}
