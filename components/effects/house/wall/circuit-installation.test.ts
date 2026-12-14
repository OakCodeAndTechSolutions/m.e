import { ROOM_LOADS } from '../../switchboard/circuit-data';
import { describe, expect, it } from 'vitest';
import { BoxGeometry, Mesh, PerspectiveCamera, Raycaster, Scene, Vector2, Vector3 } from 'three';
import { sampleRoute } from '../../switchboard/wiring/cable-route';
import { exposedCables } from './exposed-wall';
import { circuitView, installationFor } from './circuit-installation';
import {
  APPLIANCE_CONNECTIONS,
  CORD_PORTS,
  OUTLET_TARGETS,
} from '../kitchen/appliance-connections';
import { registerRoomTarget, roomTargetAtPointer } from '../../scene/room-target';
import {
  FIXTURES,
  IDLE_CAMERA,
  ISLAND,
  KITCHEN,
  KITCHEN_BAYS,
  PENDANTS,
  PLAYER,
  ROOM,
  resolvePlayerPosition,
} from '../room-layout';

describe('room installation trace', () => {
  it('frames both island pendants and the worktop between the phone controls', () => {
    const aspect = 390 / 844;
    const { stand, target } = circuitView(ROOM_LOADS.lighting, aspect);
    const { x, z } = resolvePlayerPosition(...stand);
    const camera = new PerspectiveCamera(IDLE_CAMERA.portraitFov, aspect, 0.04, 60);
    camera.position.set(x, PLAYER.height, z);
    camera.lookAt(...target);
    camera.updateMatrixWorld();
    for (const pendant of PENDANTS.filter((p) => p.z === ISLAND.z)) {
      for (const height of [ROOM.height, KITCHEN.benchH]) {
        const projected = new Vector3(pendant.x, height, pendant.z).project(camera);
        expect(Math.abs(projected.x)).toBeLessThan(0.85);
        expect(Math.abs(projected.y)).toBeLessThan(0.6);
        expect(projected.z).toBeLessThan(1);
      }
    }
  });

  it('frames the dishwasher socket, cabinet hole and whole service loop clear of the phone controls', () => {
    const aspect = 390 / 844;
    const { eye, target, fov } = circuitView('dishwasher-plug', aspect);
    const camera = new PerspectiveCamera(fov, aspect, 0.04, 30);
    camera.position.set(...eye!);
    camera.lookAt(...target);
    camera.updateMatrixWorld();
    const { samples, outlet } = APPLIANCE_CONNECTIONS.dishwasher;
    const port = CORD_PORTS.dishwasher;
    const features = samples.points.filter((p) => p.x >= port.centre[0]);
    for (const side of [-1, 1]) {
      for (const up of [-1, 1]) {
        features.push(
          new Vector3(outlet[0] + side * 0.058, outlet[1] + up * 0.038, outlet[2] + 0.015)
        );
        features.push(
          new Vector3(
            port.centre[0] + 0.009,
            port.centre[1] + up * port.radius,
            port.centre[2] + side * port.radius
          )
        );
      }
    }
    for (const point of features) {
      const ndc = point.clone().project(camera);
      const x = (1 + ndc.x) * 195;
      const y = (1 - ndc.y) * 422;
      expect(x).toBeGreaterThan(40);
      expect(x).toBeLessThan(350);
      expect(y).toBeGreaterThan(145);
      expect(y).toBeLessThan(670);
    }
  });
  it('connects every outgoing circuit to the exposed cable and its room fixtures', () => {
    for (const id of Object.values(ROOM_LOADS)) {
      const exposed = exposedCables()
        .filter((cable) => cable.circuitId === id)
        .at(-1)!;
      const trace = installationFor(id)!;
      expect(trace.runs[0]![0]!.at).toEqual(exposed.corners.at(-1)!.at);
      for (const end of trace.endpoints) {
        expect(
          trace.runs.flatMap((run) => run.map((corner) => corner.at)),
          id
        ).toContainEqual(end);
      }
      for (const run of trace.runs) {
        const geometry = sampleRoute(run, { radius: 0.085 });
        expect(geometry.points.every((point) => point.toArray().every(Number.isFinite))).toBe(true);
      }
    }
  });

  it('visits the fridge outlet and appliance separately from the kitchen outlet circuit', () => {
    const fridge = installationFor(ROOM_LOADS.fridge)!;
    const kitchen = installationFor(ROOM_LOADS.power)!;
    expect(fridge.endpoints[0]).toEqual(Object.values(FIXTURES.fridgeGpo));
    expect(fridge.endpoints).toHaveLength(2);
    expect(kitchen.endpoints).toContainEqual(Object.values(FIXTURES.gpoDouble));
    expect(kitchen.endpoints).not.toContainEqual(fridge.endpoints[0]);
    expect(installationFor('submain')).toBeUndefined();
  });

  it('marks the kitchen task lights and both lounge lighting control locations', () => {
    const kitchen = installationFor(ROOM_LOADS.lighting)!;
    expect(kitchen.endpoints).toContainEqual([
      (KITCHEN_BAYS.sink.x + KITCHEN_BAYS.cook.x) / 2,
      KITCHEN.upperY - 0.014,
      KITCHEN.upperDepth - 0.05,
    ]);
    expect(kitchen.endpoints).toContainEqual([
      (KITCHEN_BAYS.cabL.x + KITCHEN_BAYS.fridge.x) / 2,
      KITCHEN.upperY - 0.014,
      KITCHEN.upperDepth - 0.05,
    ]);
    const lounge = installationFor(ROOM_LOADS.loungeLight)!;
    expect(lounge.endpoints).toContainEqual(Object.values(FIXTURES.loungeDimmerB));
    expect(lounge.endpoints).toContainEqual(Object.values(FIXTURES.loungeSconce1));
    expect(lounge.endpoints).toContainEqual(Object.values(FIXTURES.loungeSconce2));
  });

  it.each(['fridge', 'dishwasher'] as const)(
    'joins the %s flex through the plug all the way to its breaker',
    (name) => {
      const lead = APPLIANCE_CONNECTIONS[name];
      const { runs } = installationFor(lead.circuit)!;
      expect(runs).toContain(lead.flex);
      expect(runs).toContain(lead.throughPlug);
      expect(lead.throughPlug[0]!.at).toEqual(lead.outlet);
      expect(lead.throughPlug.at(-1)!.at).toEqual(lead.heel);
      expect(lead.samples.points[0]!.toArray()).toEqual(lead.heel);
      expect(lead.samples.points.at(-1)!.toArray()).toEqual(lead.entry);
      const port = CORD_PORTS[name];
      expect(
        lead.samples.points.some(
          (p) =>
            Math.hypot(p.x - port.centre[0], p.y - port.centre[1], p.z - port.centre[2]) <
            port.radius - 0.0036
        )
      ).toBe(true);

      // Follow endpoints of connected runs, rather than accepting two coincident-looking highlights.
      const visited = new Set([JSON.stringify(runs[0]![0]!.at)]);
      for (const run of runs) {
        expect(visited.has(JSON.stringify(run[0]!.at))).toBe(true);
        run.forEach(({ at }) => visited.add(JSON.stringify(at)));
      }
      expect(visited.has(JSON.stringify(lead.entry))).toBe(true);
      for (const aspect of [0.45, 1.78]) {
        const { eye, target, fov } = circuitView(name + '-plug', aspect);
        expect(eye![2]).toBeGreaterThan(target[2]);
        expect(eye![2]).toBeLessThan(KITCHEN.benchDepth);
        expect(fov).toBeGreaterThan(0);
      }
    }
  );

  it.each(['fridge', 'dishwasher'] as const)(
    'picks the occupied %s rocker independently of its plug and spare socket',
    (name) => {
      const scene = new Scene();
      const outlet = new Vector3(...APPLIANCE_CONNECTIONS[name].outlet);
      for (const [prompt, hit] of Object.entries(OUTLET_TARGETS)) {
        const mesh = new Mesh(new BoxGeometry(...hit.size));
        mesh.position.set(...hit.centre).add(outlet);
        scene.add(mesh);
        registerRoomTarget(scene, mesh, () => ({ prompt, activate: () => {} }));
      }
      for (const aspect of [390 / 844, 1120 / 760]) {
        const { eye, target, fov } = circuitView(name + '-plug', aspect);
        const camera = new PerspectiveCamera(fov, aspect, 0.04, 30);
        camera.position.set(...eye!);
        camera.lookAt(...target);
        camera.updateMatrixWorld();
        const pick = (x: number, y: number, z: number) => {
          const ndc = new Vector3(x, y, z).add(outlet).project(camera);
          return roomTargetAtPointer(
            scene,
            camera,
            new Raycaster(),
            new Vector2(ndc.x, ndc.y),
            new Vector2()
          )?.prompt;
        };
        expect(pick(-0.029, 0.02, 0.017)).toBe('rocker');
        expect(pick(-0.029, -0.006, 0.036)).toBe('plug');
        expect(pick(0.029, 0.02, 0.017)).toBeUndefined();
      }
      scene.traverse((obj) => {
        if (obj instanceof Mesh) obj.geometry.dispose();
      });
    }
  );
});
