import {
  Box3,
  Group,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  Quaternion,
  Shape,
  ShapeGeometry,
  Vector3,
} from 'three';
import { dressKitchenProduct } from './appliance-dress';

/** The source CAD has a test pattern on two overlapping sheets. Rebuild the illuminated
 * apertures on the front of the clock glass, in the original mesh's millimetre frame. */
function ovenClock(mesh: Mesh) {
  const parent = mesh.parent;
  if (!parent) return;
  const shapes: Shape[] = [];
  function segment(x: number, y: number, vertical: boolean) {
    const half = vertical ? 3.7 : 2.8;
    const radius = 0.76;
    const shape = new Shape();
    const points = [
      [-half, 0],
      [-half + radius, -radius],
      [half - radius, -radius],
      [half, 0],
      [half - radius, radius],
      [-half + radius, radius],
    ];
    for (let i = 0; i < points.length; i++) {
      const [u, v] = points[i]!;
      const px = x + (vertical ? -v! : u!),
        py = y + (vertical ? u! : v!);
      if (i === 0) shape.moveTo(px, py);
      else shape.lineTo(px, py);
    }
    shape.closePath();
    shapes.push(shape);
  }
  // Top, upper right, lower right, bottom, lower left, upper left, centre.
  const apertures = [
    [0, 8.5, false],
    [2.9, 4.4, true],
    [2.9, -4.4, true],
    [0, -8.5, false],
    [-2.9, -4.4, true],
    [-2.9, 4.4, true],
    [0, 0, false],
  ] as const;
  ['12', '01346', '012345', '012345'].forEach((bars, digit) => {
    for (const bar of bars) {
      const [x, y, vertical] = apertures[Number(bar)]!;
      segment(-18.8 + digit * 13.27 + x, y, vertical);
    }
  });
  for (const y of [-2.8, 2.8]) {
    const dot = new Shape();
    dot.absarc(1.0, y, 0.85, 0, Math.PI * 2, false);
    shapes.push(dot);
  }
  const bounds = new Box3().setFromObject(mesh);
  const geometry = new ShapeGeometry(shapes, 3);
  geometry.rotateY(Math.PI / 2).translate(bounds.max.x + 0.55, 538.5, 0);
  geometry.applyMatrix4(parent.matrixWorld.clone().invert());
  const lit = new Mesh(
    geometry,
    new MeshStandardMaterial({
      color: '#c55338',
      emissive: '#fa4723',
      emissiveIntensity: 1.4,
      roughness: 0.5,
    })
  );
  lit.name = 'oven-clock-lit';
  parent.add(lit);
}

/** Identify the complete Gorenje drop door in the source model's millimetre coordinates. */
export function prepareBuiltInOven(root: Object3D) {
  dressKitchenProduct(root);
  root.updateWorldMatrix(true, true);
  const bounds = new Box3();
  const centre = new Vector3();
  // Collect first because adding the clock changes the tree.
  const meshes: Mesh[] = [];
  root.traverse((part) => {
    if (part instanceof Mesh) meshes.push(part);
  });
  for (const mesh of meshes) {
    bounds.setFromObject(mesh);
    bounds.getCenter(centre);
    // In this GLB the oven depth is X; the fitting rotates the source to face the room.
    const door = bounds.min.x > 190 && bounds.max.y < 480;
    const handle = door && centre.y > 411;
    if (door) mesh.name = `oven-door-${handle ? 'handle' : mesh.name}`;

    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const value of materials) {
      const material = value as MeshStandardMaterial;
      if (!material?.isMeshStandardMaterial) continue;
      if (/^Hard_Shiny_Plastic_Red/.test(material.name)) {
        material.color.set('#242021');
        material.metalness = 0;
        material.roughness = 0.55;
        if (material.name.endsWith('_1')) ovenClock(mesh);
        else mesh.visible = false;
      } else if (/candy_apple_red/i.test(material.name)) {
        material.color.set('#762d28');
        material.metalness = 0.05;
      } else if (/glass/i.test(material.name)) {
        material.color.set('#484b4c');
        material.roughness = 0.075;
        material.metalness = 0.04;
        material.transparent = true;
        material.opacity = 0.42;
        material.depthWrite = false;
      } else if (handle || (/brushed/i.test(material.name) && !door)) {
        material.color.set(handle ? '#d2d3d0' : '#c0c3c1');
        material.roughness = handle ? 0.25 : 0.34;
        material.metalness = 0.88;
      } else if (/steel_rough|black150|color128|brushed/i.test(material.name)) {
        material.color.set(door ? '#292c2d' : '#323737');
        material.roughness = 0.44;
        material.metalness = 0.21;
      }
      material.needsUpdate = true;
    }
  }
}

/** Rig the fitted drop door once, in the world frame shared by the handle and its hit box. */
export function hingeOvenDoor(root: Object3D): Group | null {
  const existing = root.getObjectByName('oven-hinge');
  if (existing instanceof Group) return existing;
  const parts: Object3D[] = [];
  root.traverse((obj) => {
    if (obj.name.startsWith('oven-door-')) parts.push(obj);
  });
  if (!parts.length) return null;
  const box = new Box3();
  for (const part of parts) box.expandByObject(part);
  const worldHinge = new Vector3((box.min.x + box.max.x) / 2, box.min.y, box.min.z + 0.014);
  const host = parts[0]!.parent;
  if (!host) return null;
  const local = worldHinge.clone();
  host.worldToLocal(local);
  const pivot = new Group();
  pivot.name = 'hinge-pivot';
  host.add(pivot);
  pivot.position.copy(local);
  const q = new Quaternion();
  host.getWorldQuaternion(q).invert();
  pivot.quaternion.copy(q);
  const inner = new Group();
  inner.name = 'oven-hinge';
  pivot.add(inner);
  pivot.updateWorldMatrix(true, false);
  inner.updateWorldMatrix(true, false);
  for (const part of parts) inner.attach(part);
  return inner;
}
