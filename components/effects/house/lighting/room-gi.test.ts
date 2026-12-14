import { expect, it } from 'vitest';
import { Group, Mesh, MeshStandardMaterial } from 'three';
import { applyRoomGi } from './room-gi';

it('lights streamed finishes only once, including ones revealed after loading', () => {
  const room = new Group();
  const inside = new Group();
  room.add(inside);
  inside.visible = false;
  const original = new MeshStandardMaterial();
  inside.add(new Mesh(undefined, original));
  applyRoomGi(room);
  expect(original.version).toBe(1);

  const late = new MeshStandardMaterial();
  inside.add(new Mesh(undefined, [original, late]));
  applyRoomGi(room, true);
  expect(late.version).toBe(0);
  inside.visible = true;
  applyRoomGi(room, true);
  expect(late.version).toBe(1);
  expect(original.version).toBe(1);
});
