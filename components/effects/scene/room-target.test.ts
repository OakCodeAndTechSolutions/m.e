import { describe, expect, it } from 'vitest';
import {
  BoxGeometry,
  Group,
  Mesh,
  PerspectiveCamera,
  Raycaster,
  Scene,
  Vector2,
  Vector3,
} from 'three';
import { FRIDGE_HANDLE } from '../house/kitchen/kitchen-handles';
import { registerRoomTarget, roomTargetAtPointer } from './room-target';

describe('kitchen handle picking', () => {
  it('targets the handle in both door positions while ignoring the door panel', () => {
    const scene = new Scene();
    const camera = new PerspectiveCamera(58, 1.5, 0.01, 30);
    camera.position.set(0, 0.25, 1.5);
    camera.lookAt(0, 0.25, 0);
    camera.updateMatrixWorld();

    const hinge = new Group();
    const handle = new Mesh(new BoxGeometry(...FRIDGE_HANDLE.fridge.size));
    handle.position.set(...FRIDGE_HANDLE.fridge.position);
    handle.visible = false;
    hinge.add(handle);
    scene.add(hinge);
    const unregister = registerRoomTarget(scene, handle, () => ({
      prompt: 'Open fridge',
      activate: () => {},
      pullable: true,
    }));

    const project = (world: Vector3) => {
      const point = world.project(camera);
      return new Vector2(point.x, point.y);
    };
    const ray = new Raycaster();
    const exact = new Vector2();
    const pick = (point: Vector2, margin = exact) =>
      roomTargetAtPointer(scene, camera, ray, point, margin);

    const closed = project(handle.getWorldPosition(new Vector3()));
    expect(pick(closed)?.pullable).toBe(true);
    expect(pick(project(new Vector3(0.2, 0.4, 0.1)))).toBeNull();
    const near = project(
      handle
        .getWorldPosition(new Vector3())
        .add(new Vector3(0, FRIDGE_HANDLE.fridge.size[1] / 2 + 0.018, 0))
    );
    expect(pick(near)).toBeNull();
    expect(pick(near, new Vector2(0.05, 0.05))?.prompt).toBe('Open fridge');

    hinge.rotation.y = -1.53;
    const opened = project(handle.getWorldPosition(new Vector3()));
    expect(pick(closed)).toBeNull();
    expect(pick(opened)?.pullable).toBe(true);
    unregister();
    expect(pick(opened)).toBeNull();
  });
});
