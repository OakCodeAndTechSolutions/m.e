'use client';

import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useState } from 'react';
import { Vector3 } from 'three';
import { cableGeometry } from '../../switchboard/wiring/cable-geometry';
import { useSwitchboard } from '../../switchboard/SwitchboardContext';
import { useGameInput } from '../../scene/GameInputContext';
import {
  APPLIANCE_CONNECTIONS,
  CABINET_INSPECTION_DISTANCE,
  OUTLET_TARGETS,
  type CordedAppliance,
} from './appliance-connections';
import { RoomHit } from '../RoomHit';
import { PowerPointPlate } from '../SwitchedPowerPoint';
import { useRoomTarget } from '../../scene/use-room-target';

export function ApplianceConnection({
  appliance,
  cupboardOpen,
  onToggle,
}: {
  appliance: CordedAppliance;
  cupboardOpen: boolean;
  onToggle: () => void;
}) {
  const { outlet, entry, samples, circuit } = APPLIANCE_CONNECTIONS[appliance];
  const { play, setTraceCircuit, setTraceDetail, visitCircuit } = useGameInput();
  const { coverOpen } = useSwitchboard();
  const isFridge = appliance === 'fridge';
  const switchedOn = isFridge ? play.fridgeSocketOn : play.dishwasherSocketOn;
  const [insideCupboard, setInsideCupboard] = useState(false);
  const outletPosition = useMemo(() => new Vector3(...outlet), [outlet]);
  useFrame(({ camera }) => {
    const inside =
      camera.position.distanceToSquared(outletPosition) < CABINET_INSPECTION_DISTANCE ** 2;
    if (inside !== insideCupboard) setInsideCupboard(inside);
  });
  const accessible = !coverOpen && (cupboardOpen || insideCupboard);
  const target = useRoomTarget({
    enabled: accessible,
    prompt: 'Trace ' + appliance + ' lead to switchboard',
    activate: () => {
      setTraceDetail(false);
      setTraceCircuit(circuit);
      visitCircuit('submain');
    },
  });
  const cord = useMemo(
    () =>
      cableGeometry(samples, {
        width: 0.0072,
        thickness: 0.0072,
        capSteps: 6,
        caps: false,
      }),
    [samples]
  );
  useEffect(() => () => cord.dispose(), [cord]);
  return (
    <group name={appliance + '-power-connection'}>
      <group position={outlet}>
        <PowerPointPlate plugged darkPlug={isFridge} on={switchedOn} />
        {accessible && (
          <group>
            <RoomHit
              hitId={isFridge ? 'fridgeGpo' : 'dwGpo'}
              onToggle={onToggle}
              position={OUTLET_TARGETS.rocker.centre}
              size={OUTLET_TARGETS.rocker.size}
            />
            <mesh
              name={'interact:' + appliance + '-plug'}
              position={OUTLET_TARGETS.plug.centre}
              visible={false}
              {...target}
            >
              <boxGeometry args={OUTLET_TARGETS.plug.size} />
            </mesh>
          </group>
        )}
      </group>
      <mesh
        name={appliance + '-power-flex'}
        geometry={cord}
        castShadow
        receiveShadow
        raycast={() => null}
      >
        <meshStandardMaterial color={isFridge ? '#282a28' : '#918f87'} roughness={0.53} />
      </mesh>
      <group name={appliance + '-cable-entry'} position={entry} rotation={[-Math.PI / 2, 0, 0]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.012, 0.0135, 0.009, 24]} />
          <meshStandardMaterial color="#333632" roughness={0.57} />
        </mesh>
        <mesh position-y={0.008} castShadow>
          <cylinderGeometry args={[0.0057, 0.0088, 0.009, 20]} />
          <meshStandardMaterial color="#434541" roughness={0.62} />
        </mesh>
      </group>
    </group>
  );
}
