/**
 * Original C2000-style AU electrical fittings. Mounting boxes, clips and the moving
 * controls are separate from the screwless front plates.
 * Run: npm run generate:learning-room-models
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  BoxGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  Path,
  Scene,
  Shape,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';

class FileReaderPolyfill {
  result = null;
  readyState = 0;
  onload = null;
  onloadend = null;
  onerror = null;
  readAsArrayBuffer(blob) {
    this.readyState = 1;
    Promise.resolve(blob.arrayBuffer())
      .then((buf) => {
        this.result = buf;
        this.readyState = 2;
        const ev = { target: this };
        this.onload?.(ev);
        this.onloadend?.(ev);
      })
      .catch((err) => this.onerror?.(err));
  }
}
globalThis.FileReader = FileReaderPolyfill;

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = join(__dirname, '..', 'public', 'models', 'learning-room');

const TYPE_I = { color: '#f1f1ed', roughness: 0.29, metalness: 0 };

const MAT = {
  plate: () => new MeshStandardMaterial({ ...TYPE_I, name: 'plate' }),
  rocker: () => new MeshStandardMaterial({ color: '#ffffff', roughness: 0.62, metalness: 0.02, name: 'rocker' }),
  well: () => new MeshStandardMaterial({ color: '#1a1a1c', roughness: 0.5, metalness: 0.04, name: 'well' }),
  pvc: () => new MeshStandardMaterial({ color: '#8b9096', roughness: 0.78, metalness: 0.04, name: 'box' }),
};

function add(root, mesh) {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  root.add(mesh);
  return mesh;
}

function roundMesh(mat, w, h, d, r = 0.003, segs = 6) {
  return new Mesh(new RoundedBoxGeometry(w, h, d, segs, r), mat);
}

function boxMesh(mat, w, h, d) {
  return new Mesh(new BoxGeometry(w, h, d), mat);
}

function cylMesh(mat, r, h, seg = 20) {
  return new Mesh(new CylinderGeometry(r, r, h, seg), mat);
}

function roundedRect(path, w, h, r, cx = 0, cy = 0, ccw = true) {
  const x0 = cx - w / 2;
  const x1 = cx + w / 2;
  const y0 = cy - h / 2;
  const y1 = cy + h / 2;
  const rr = Math.min(r, w / 2 - 0.0004, h / 2 - 0.0004);
  if (ccw) {
    path.moveTo(x0 + rr, y0);
    path.lineTo(x1 - rr, y0);
    path.quadraticCurveTo(x1, y0, x1, y0 + rr);
    path.lineTo(x1, y1 - rr);
    path.quadraticCurveTo(x1, y1, x1 - rr, y1);
    path.lineTo(x0 + rr, y1);
    path.quadraticCurveTo(x0, y1, x0, y1 - rr);
    path.lineTo(x0, y0 + rr);
    path.quadraticCurveTo(x0, y0, x0 + rr, y0);
  } else {
    path.moveTo(x0 + rr, y0);
    path.quadraticCurveTo(x0, y0, x0, y0 + rr);
    path.lineTo(x0, y1 - rr);
    path.quadraticCurveTo(x0, y1, x0 + rr, y1);
    path.lineTo(x1 - rr, y1);
    path.quadraticCurveTo(x1, y1, x1, y1 - rr);
    path.lineTo(x1, y0 + rr);
    path.quadraticCurveTo(x1, y0, x1 - rr, y0);
    path.lineTo(x0 + rr, y0);
  }
}

function extrudedPlate(w, h, d, r, holes = []) {
  const shape = new Shape();
  roundedRect(shape, w, h, r, 0, 0, true);
  for (const hole of holes) {
    const p = new Path();
    roundedRect(p, hole.w, hole.h, hole.r ?? 0.003, hole.x ?? 0, hole.y ?? 0, false);
    shape.holes.push(p);
  }
  const geo = new ExtrudeGeometry(shape, {
    depth: d,
    bevelEnabled: true,
    bevelThickness: 0.0011,
    bevelSize: 0.0012,
    bevelOffset: 0,
    bevelSegments: 2,
    curveSegments: 18,
  });
  return new Mesh(geo, MAT.plate());
}

/** Grey PVC wall box behind the plate, into the cavity. */
function wallBox(root, w = 0.05, h = 0.072, d = 0.036) {
  const shell = 0.003;
  add(root, layerBox(MAT.pvc(), w, h, shell, 0, 0, -d));
  add(root, layerBox(MAT.pvc(), shell, h, d, -w / 2 + shell / 2, 0, -d));
  add(root, layerBox(MAT.pvc(), shell, h, d, w / 2 - shell / 2, 0, -d));
  add(root, layerBox(MAT.pvc(), w, shell, d, 0, h / 2 - shell / 2, -d));
  add(root, layerBox(MAT.pvc(), w, shell, d, 0, -h / 2 + shell / 2, -d));
  const cable = cylMesh(MAT.well(), 0.006, shell + 0.002, 12);
  cable.rotation.x = Math.PI / 2;
  cable.position.set(0, 0.018, -d + shell / 2);
  add(root, cable);
}

function layerBox(mat, w, h, d, x, y, z0) {
  const mesh = boxMesh(mat, w, h, d);
  mesh.position.set(x, y, z0 + d / 2);
  return mesh;
}

function buildRocker(mat, w, h, d) {
  const group = new Group();
  group.name = 'Rocker';
  const outline = new Shape();
  roundedRect(outline, w - .003, h - .003, Math.min(h, w) * .33);
  const geom = new ExtrudeGeometry(outline, {
    depth: d - .0032, bevelThickness: .0016, bevelSize: .0016,
    bevelSegments: 4, curveSegments: 10,
  });
  geom.translate(0, 0, -(d - .0032) / 2);
  const body = new Mesh(geom, mat);
  group.add(body);
  return group;
}

const PLATE_W = 0.076;
const PLATE_H = 0.116;
const PLATE_D = 0.009;

function gangPlate(root, holes, horizontal = false) {
  const width = horizontal ? PLATE_H : PLATE_W;
  const height = horizontal ? PLATE_W : PLATE_H;
  add(root, extrudedPlate(width, height, PLATE_D, 0.0045, holes));
  wallBox(root);
}

function gridAndRocker(root, mat, { y = 0, w = 0.018, h = 0.018, d = 0.006 } = {}) {
  const lining = roundMesh(MAT.well(), w + 0.0032, h + 0.0036, 0.0024, 0.0018, 4);
  lining.position.set(0, y, PLATE_D * 0.55);
  add(root, lining);
  const rocker = buildRocker(mat, w, h, d);
  rocker.position.set(0, y, PLATE_D + 0.0035);
  root.add(rocker);
}

function buildSwitch() {
  const root = new Group();
  root.name = 'switch';
  gangPlate(root, [{ w: 0.021, h: 0.021, r: 0.007, y: 0 }]);
  gridAndRocker(root, MAT.rocker());
  return root;
}

function buildIsolator() {
  const root = new Group();
  root.name = 'isolator';
  const aperture = {w: .027, h: .024, r: .007};
  gangPlate(root, [aperture], true);
  const collar = extrudedPlate(.036, .033, .001, .009, [aperture]);
  collar.position.z = PLATE_D + .0002;
  add(root, collar);
  gridAndRocker(root, MAT.rocker(), { w: 0.024, h: 0.021, d: 0.007 });
  return root;
}

/** C2000 rotary dimmer — same plate family as the rocker switch. */
function buildDimmer() {
  const root = new Group();
  root.name = 'dimmer';
  gangPlate(root, [{ w: 0.026, h: 0.026, r: 0.013 }]);
  const well = cylMesh(MAT.well(), 0.013, 0.0028, 32);
  well.rotation.x = Math.PI / 2;
  well.position.set(0, 0, PLATE_D * 0.55);
  add(root, well);
  const knob = new Group();
  knob.name = 'Knob';
  const body = new Mesh(new CylinderGeometry(.0112,.0126,.014,48), MAT.rocker());
  body.rotation.x = Math.PI / 2;
  knob.add(body);
  const cap = cylMesh(MAT.rocker(), 0.0104, 0.0016, 48);
  cap.rotation.x = Math.PI / 2;
  cap.position.set(0, 0, 0.0072);
  knob.add(cap);
  const tick = boxMesh(MAT.well(), 0.0008, 0.0036, 0.0004);
  tick.position.set(0, 0.007, 0.0081);
  knob.add(tick);
  knob.position.set(0, 0, PLATE_D + 0.006);
  root.add(knob);
  return root;
}

async function exportGlb(root, filename) {
  const scene = new Scene();
  scene.add(root);
  const exporter = new GLTFExporter();
  const data = await exporter.parseAsync(scene, { binary: true });
  writeFileSync(join(OUT, filename), Buffer.from(data));
  console.log(`wrote ${filename} (${data.byteLength} bytes)`);
}

mkdirSync(OUT, { recursive: true });
await exportGlb(buildSwitch(), 'switch.glb');
await exportGlb(buildIsolator(), 'isolator.glb');
await exportGlb(buildDimmer(), 'dimmer.glb');
console.log('done');
