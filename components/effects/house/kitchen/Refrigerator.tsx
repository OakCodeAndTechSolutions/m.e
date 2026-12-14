'use client';

import { useFrame } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { MathUtils, type Mesh, type MeshStandardMaterial, type Object3D } from 'three';
import type { Vec3 } from '../../switchboard/circuit-data';
import { FRIDGE_HANDLE } from './kitchen-handles';
import { RoomHit } from '../RoomHit';
import { ROOM_GLB } from '../../scene/room-assets';
import { REFRIGERATOR, type RoomInteractId } from '../room-layout';
import { useKeptGltf } from '../../scene/useKeptGltf';

function part(root: Object3D, name: string) {
  const section = root.getObjectByName(name);
  if (!section) throw new Error(`Missing refrigerator section: ${name}`);
  return section;
}

export function Refrigerator({
  at,
  leftOpen,
  panels,
  supplied,
  onToggle,
}: {
  at: Vec3;
  leftOpen: boolean;
  panels: Partial<Record<RoomInteractId, boolean>>;
  supplied: boolean;
  onToggle: (id: RoomInteractId) => void;
}) {
  const { scene } = useKeptGltf(ROOM_GLB.fridge);
  const rig = useMemo(() => {
    const root = scene.clone(true);
    const lamps = new Map<MeshStandardMaterial, MeshStandardMaterial>();
    const displays = new Map<MeshStandardMaterial, MeshStandardMaterial>();
    root.traverse((object) => {
      const mesh = object as Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      // The transparent controls ride on the authored hinges and slides. Appliance
      // surfaces sit outside the room-picking system so bins don't steal door taps.
      mesh.raycast = () => null;
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const localMaterials = materials.map((value) => {
        const material = value as MeshStandardMaterial;
        if (!material.isMeshStandardMaterial) return value;
        const isLamp = material.name === 'Fridge LED diffuser';
        if (!isLamp && material.name !== 'Frosted display segments') return value;
        const overrides = isLamp ? lamps : displays;
        let local = overrides.get(material);
        if (!local) {
          local = material.clone();
          local.emissive.set(isLamp ? '#e3f4ff' : '#c9dcdf');
          if (!isLamp) local.emissiveIntensity = 0.26;
          overrides.set(material, local);
        }
        return local;
      });
      mesh.material = Array.isArray(mesh.material) ? localMaterials : localMaterials[0]!;
    });
    const upper = part(root, 'drawer-upper');
    const lower = part(root, 'drawer-lower');
    const left = part(root, 'door-left');
    const right = part(root, 'door-right');
    return {
      cabinet: part(root, 'case'),
      left,
      right,
      doorRestZ: left.position.z,
      upper,
      lower,
      upperRest: upper.position.z,
      lowerRest: lower.position.z,
      lamps: Array.from(lamps.values()),
      displays: Array.from(displays.values()),
    };
  }, [scene]);

  const mounted = useRef(rig);
  useLayoutEffect(() => {
    mounted.current = rig;
  }, [rig]);

  const rightOpen = !!panels['fridge-right'];
  const lightOn = supplied && (leftOpen || rightOpen);
  useEffect(() => {
    for (const lamp of mounted.current.lamps)
      lamp.setValues({ emissiveIntensity: lightOn ? 1.1 : 0 });
    for (const display of mounted.current.displays) display.setValues({ visible: supplied });
  }, [lightOn, supplied, rig]);
  useEffect(
    () => () => [...rig.lamps, ...rig.displays].forEach((material) => material.dispose()),
    [rig]
  );

  useFrame(({ invalidate }, dt) => {
    const moving = mounted.current;
    const delta = Math.min(dt, 0.1);
    let animating = false;
    const approach = (from: number, to: number) => {
      if (Math.abs(to - from) < 0.0002) return to;
      animating = true;
      return MathUtils.damp(from, to, 7, delta);
    };
    moving.left.rotation.y = approach(
      moving.left.rotation.y,
      leftOpen ? -REFRIGERATOR.openAngle : 0
    );
    moving.right.rotation.y = approach(
      moving.right.rotation.y,
      rightOpen ? REFRIGERATOR.openAngle : 0
    );
    // The hinge cam carries the skin forward as it clears the cabinet gable.
    // Each door then opens wide enough to see and reach its bottle pockets.
    for (const door of [moving.left, moving.right]) {
      door.position.z =
        moving.doorRestZ +
        REFRIGERATOR.camTravel *
          MathUtils.smoothstep(Math.abs(door.rotation.y), 1.13, REFRIGERATOR.openAngle);
    }
    moving.upper.position.z = approach(
      moving.upper.position.z,
      moving.upperRest + (panels['freezer-upper'] ? REFRIGERATOR.upperTravel : 0)
    );
    moving.lower.position.z = approach(
      moving.lower.position.z,
      moving.lowerRest + (panels['freezer-lower'] ? REFRIGERATOR.lowerTravel : 0)
    );
    if (animating) invalidate();
  });

  return (
    <group position={at} name="kitchen-refrigerator">
      <primitive object={rig.cabinet} dispose={null} />
      <primitive object={rig.left} dispose={null}>
        <RoomHit
          hitId="fridge"
          onToggle={() => onToggle('fridge')}
          {...FRIDGE_HANDLE.fridge}
          pullable
        />
      </primitive>
      <primitive object={rig.right} dispose={null}>
        <RoomHit
          hitId="fridge-right"
          onToggle={() => onToggle('fridge-right')}
          {...FRIDGE_HANDLE['fridge-right']}
          pullable
        />
      </primitive>
      <primitive object={rig.upper} dispose={null}>
        <RoomHit
          hitId="freezer-upper"
          onToggle={() => onToggle('freezer-upper')}
          {...FRIDGE_HANDLE['freezer-upper']}
          pullable
        />
      </primitive>
      <primitive object={rig.lower} dispose={null}>
        <RoomHit
          hitId="freezer-lower"
          onToggle={() => onToggle('freezer-lower')}
          {...FRIDGE_HANDLE['freezer-lower']}
          pullable
        />
      </primitive>
      <pointLight
        position={[0, 1.55, 0.43]}
        intensity={lightOn ? 0.29 : 0}
        distance={0.93}
        color="#edf7ff"
        decay={2}
      />
    </group>
  );
}
