import {
  Box3,
  BoxGeometry,
  BufferGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  Quaternion,
  Shape,
  ShapeGeometry,
  Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { dressFridgeAppliance, dressKitchenProduct } from './appliance-dress';
import { extractTriangles, extractTrianglesAll, extractTrianglesBy } from './mesh-extract';

function copyMesh(source: Mesh, geometry: BufferGeometry, name: string): Mesh {
  const mesh = new Mesh(geometry, source.material);
  mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.position.copy(source.position);
  mesh.quaternion.copy(source.quaternion);
  mesh.scale.copy(source.scale);
  return mesh;
}

function hingeAt(parts: Object3D[], name: string, worldHinge: Vector3): Group | null {
  if (!parts.length) return null;
  const host = parts[0]!.parent;
  if (!host) return null;
  const local = worldHinge.clone();
  host.worldToLocal(local);
  const pivot = new Group();
  pivot.name = name;
  host.add(pivot);
  pivot.position.copy(local);
  const q = new Quaternion();
  host.getWorldQuaternion(q).invert();
  pivot.quaternion.copy(q);
  const inner = new Group();
  inner.name = `${name}-leaf`;
  pivot.add(inner);
  pivot.updateWorldMatrix(true, false);
  inner.updateWorldMatrix(true, false);
  for (const part of parts) inner.attach(part);
  return pivot;
}

function collectMeshes(root: Object3D, match: RegExp): Mesh[] {
  const meshes: Mesh[] = [];
  root.traverse((obj) => {
    const mesh = obj as Mesh;
    if (!mesh.isMesh) return;
    const label = `${mesh.name} ${mesh.material && !Array.isArray(mesh.material) ? mesh.material.name : ''}`;
    if (match.test(label)) meshes.push(mesh);
  });
  return meshes;
}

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
  for (const mesh of collectMeshes(root, /.*/)) {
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

/**
 * Fridge_Brushed is liner + ice dispenser in one skin. Peel the front onto
 * the doors so shelves stay in the carcass.
 */
function peelFridgeDoorSkin(root: Object3D) {
  if (root.getObjectByName('Fridge_Brushed_liner')) return;
  const skins = collectMeshes(root, /Fridge_Brushed/i);
  for (const mesh of skins) {
    const geom = mesh.geometry;
    const pos = geom.getAttribute('position');
    if (!pos) continue;
    /** Door skins start around local Z 19; dispenser sticks out past 26. */
    const cut = 19;
    const doorGeom = extractTrianglesAll(geom, (_x, _y, z) => z > cut);
    const linerGeom = extractTrianglesBy(
      geom,
      (ax, ay, az, bx, by, bz, cx, cy, cz) => !(az > cut && bz > cut && cz > cut)
    );
    if (
      (doorGeom.getAttribute('position')?.count ?? 0) < 9 ||
      (linerGeom.getAttribute('position')?.count ?? 0) < 9
    ) {
      continue;
    }
    const parent = mesh.parent ?? root;
    const door = copyMesh(mesh, doorGeom, 'Fridge_Brushed_door');
    const liner = copyMesh(mesh, linerGeom, 'Fridge_Brushed_liner');
    const mats = Array.isArray(liner.material) ? liner.material : [liner.material];
    for (const mat of mats) {
      const m = mat as MeshStandardMaterial;
      if (!m?.color) continue;
      m.color.set('#d8dce2');
      m.metalness = 0.12;
      m.roughness = 0.58;
      m.envMapIntensity = 0.7;
      m.needsUpdate = true;
    }
    parent.add(door);
    parent.add(liner);
    parent.remove(mesh);
  }
}

function punchFridgeOpening(root: Object3D) {
  const bodies = collectMeshes(root, /Fridge_Body/i);
  for (const mesh of bodies) {
    /** Punch only the upper cavity; keep the lower freezer face as backup. */
    const punched = extractTrianglesBy(mesh.geometry, (ax, ay, az, bx, by, bz, cx, cy, cz) => {
      const back = az <= 18 && bz <= 18 && cz <= 18;
      const lower = (ay + by + cy) / 3 < -30;
      return back || lower;
    });
    if ((punched.getAttribute('position')?.count ?? 0) < 9) continue;
    mesh.geometry = punched;
  }
}

/**
 * French-door fridge: stainless / plastic / gasket are full-width skins.
 * Split on local X and swing each leaf on the front outer edge.
 */
export function splitFrenchDoors(root: Object3D) {
  if (root.getObjectByName('door_l')) return;
  root.updateWorldMatrix(true, true);
  peelFridgeDoorSkin(root);
  punchFridgeOpening(root);
  const skins = collectMeshes(
    root,
    /Fridge_Stainless|Fridge_Plastic|Fridge_Gasket|Fridge_Brushed_door/i
  );
  const left: Object3D[] = [];
  const right: Object3D[] = [];

  for (const mesh of skins) {
    const geom = mesh.geometry;
    const pos = geom.getAttribute('position');
    if (!pos) continue;
    let minX = Infinity;
    let maxX = -Infinity;
    for (let i = 0; i < pos.count; i++) {
      minX = Math.min(minX, pos.getX(i));
      maxX = Math.max(maxX, pos.getX(i));
    }
    const mid = (minX + maxX) / 2;
    const leftGeom = extractTriangles(geom, (x) => x <= mid);
    const rightGeom = extractTriangles(geom, (x) => x > mid);
    if (
      (leftGeom.getAttribute('position')?.count ?? 0) < 3 ||
      (rightGeom.getAttribute('position')?.count ?? 0) < 3
    ) {
      continue;
    }
    const parent = mesh.parent ?? root;
    const leftMesh = copyMesh(mesh, leftGeom, `${mesh.name}_L`);
    const rightMesh = copyMesh(mesh, rightGeom, `${mesh.name}_R`);
    parent.add(leftMesh);
    parent.add(rightMesh);
    parent.remove(mesh);
    left.push(leftMesh);
    right.push(rightMesh);
  }

  const box = new Box3();
  for (const part of left) box.expandByObject(part);
  hingeAt(left, 'door_l', new Vector3(box.min.x, box.min.y, box.max.z));
  box.makeEmpty();
  for (const part of right) box.expandByObject(part);
  hingeAt(right, 'door_r', new Vector3(box.max.x, box.min.y, box.max.z));
}

/**
 * Phoria dishwasher is one mesh. Front ~80 mm (local mm, parent scale 0.001) is the door.
 */
export function splitDishwasherDoor(root: Object3D) {
  if (root.getObjectByName('door_drop')) return;
  root.updateWorldMatrix(true, true);
  const mesh = collectMeshes(root, /Object_4|WDF330/)[0] ?? collectMeshes(root, /.*/)[0];
  if (!mesh) return;
  const geom = mesh.geometry;
  const pos = geom.getAttribute('position');
  if (!pos) return;
  let maxZ = -Infinity;
  for (let i = 0; i < pos.count; i++) maxZ = Math.max(maxZ, pos.getZ(i));
  const cut = maxZ - 80;
  const doorGeom = extractTriangles(geom, (_x, _y, z) => z > cut);
  const bodyGeom = extractTriangles(geom, (_x, _y, z) => z <= cut);
  if (doorGeom.getAttribute('position')?.count < 9 || bodyGeom.getAttribute('position')?.count < 9)
    return;
  const parent = mesh.parent ?? root;
  const door = copyMesh(mesh, doorGeom, 'dw_door');
  const body = copyMesh(mesh, bodyGeom, 'dw_body');
  parent.add(door);
  parent.add(body);
  parent.remove(mesh);
  // Keep the imported black control fascia. The lower door is an actual satin
  // steel panel with small side reveals, independent of the source's dark bake.
  const front = new Mesh(
    new RoundedBoxGeometry(580, 650, 5, 2, 2),
    new MeshStandardMaterial({ color: '#b3b6b5', metalness: 0.45, roughness: 0.42 })
  );
  front.name = 'dishwasher satin front';
  front.position.set(0, 428, maxZ + 1.6);
  door.add(front);
  const handle = new Group();
  handle.name = 'dishwasher-door-handle';
  handle.position.set(0, 778, maxZ + 3.2);
  const pocket = new Mesh(
    new RoundedBoxGeometry(187, 22, 6, 2, 2),
    new MeshStandardMaterial({ color: '#191d1f', roughness: 0.53 })
  );
  const lip = new Mesh(
    new RoundedBoxGeometry(187, 5, 9, 2, 2),
    new MeshStandardMaterial({ color: '#797e80', metalness: 0.5, roughness: 0.41 })
  );
  lip.position.y = 9;
  handle.add(pocket, lip);
  door.add(handle);
  const box = new Box3().setFromObject(door);
  hingeAt([door], 'door_drop', new Vector3((box.min.x + box.max.x) / 2, box.min.y, box.max.z));
  addDishwasherTub(body);
}

function addDishwasherTub(body: Mesh) {
  const pos = body.geometry.getAttribute('position');
  if (!pos || !body.parent) return;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (let i = 0; i < pos.count; i++) {
    minX = Math.min(minX, pos.getX(i));
    maxX = Math.max(maxX, pos.getX(i));
    minY = Math.min(minY, pos.getY(i));
    maxY = Math.max(maxY, pos.getY(i));
    minZ = Math.min(minZ, pos.getZ(i));
    maxZ = Math.max(maxZ, pos.getZ(i));
  }
  const w = (maxX - minX) * 0.84;
  const h = (maxY - minY) * 0.76;
  const d = Math.max(40, (maxZ - minZ) * 0.7);
  const cx = (minX + maxX) / 2;
  const cy = minY + (maxY - minY) * 0.52;
  const cz = (minZ + maxZ) / 2;
  const tubParts = [
    new BoxGeometry(w, h, 8).translate(cx, cy, cz - d / 2),
    new BoxGeometry(w, 8, d).translate(cx, cy - h / 2, cz),
    new BoxGeometry(w, 8, d).translate(cx, cy + h / 2, cz),
    ...[-1, 1].map((side) => new BoxGeometry(8, h, d).translate(cx + (side * w) / 2, cy, cz)),
  ];
  const tubGeometry = mergeGeometries(tubParts);
  tubParts.forEach((part) => part.dispose());
  if (tubGeometry) {
    const enamel = new MeshStandardMaterial({ color: '#5c6265', metalness: 0.47, roughness: 0.48 });
    const tub = new Mesh(tubGeometry, enamel);
    tub.name = 'dishwasher stainless tub';
    body.parent.add(tub);
  }

  const wires: BoxGeometry[] = [];
  for (const t of [0.34, 0.62]) {
    const y = minY + (maxY - minY) * t;
    for (let i = 0; i < 10; i++) {
      wires.push(new BoxGeometry(4, 4, d * 0.82).translate(cx + (i / 9 - 0.5) * w * 0.9, y, cz));
    }
    for (let i = 0; i < 7; i++) {
      wires.push(
        new BoxGeometry(w * 0.9, 4, 4).translate(cx, y + 2, cz + (i / 6 - 0.5) * d * 0.82)
      );
    }
    for (const side of [-1, 1]) {
      wires.push(new BoxGeometry(6, 6, d * 0.84).translate(cx + side * w * 0.45, y + 33, cz));
      wires.push(new BoxGeometry(w * 0.9, 6, 6).translate(cx, y + 33, cz + side * d * 0.42));
    }
  }
  const rackGeometry = mergeGeometries(wires);
  wires.forEach((wire) => wire.dispose());
  if (rackGeometry) {
    const wire = new MeshStandardMaterial({ color: '#bec4c4', metalness: 0.38, roughness: 0.43 });
    const racks = new Mesh(rackGeometry, wire);
    racks.name = 'dishwasher wire racks';
    body.parent.add(racks);
  }
}

export function prepareFrenchFridgeDoors3(root: Object3D) {
  dressFridgeAppliance(root);
  splitFrenchDoors(root);
}

export function preparePhoriaDishwasher(root: Object3D) {
  dressKitchenProduct(root);
  splitDishwasherDoor(root);
}

export const prepareFridge = prepareFrenchFridgeDoors3;
export const prepareDishwasher = preparePhoriaDishwasher;
