import {
  HalfFloatType,
  Mesh,
  PerspectiveCamera,
  Vector3,
  WebGLRenderTarget,
  type Scene,
  type WebGLRenderer,
} from 'three';

function encode(view: ArrayBufferView) {
  const bytes = new Uint8Array(view.buffer, view.byteOffset, view.byteLength);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 8192) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  }
  return btoa(binary);
}

/** Artist export, invoked from the development console with the room fully loaded. */
export function captureRoomLight(scene: Scene, gl: WebGLRenderer) {
  scene.updateMatrixWorld(true);
  const meshes: [string, string, string | null][] = [];
  scene.traverseVisible((mesh) => {
    if (!(mesh instanceof Mesh) || !mesh.castShadow || 'isInstancedMesh' in mesh) return;
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    if (
      materials.every(
        (m) => !m.visible || m.opacity < 0.55 || (m.transparent && m.alphaTest < 0.001)
      )
    )
      return;
    const positions = mesh.geometry.getAttribute('position');
    if (!positions) return;
    const vertices = new Float32Array(positions.count * 3);
    const p = new Vector3();
    for (let i = 0; i < positions.count; i++) {
      p.fromBufferAttribute(positions, i)
        .applyMatrix4(mesh.matrixWorld)
        .toArray(vertices, i * 3);
    }
    const indices = mesh.geometry.index;
    meshes.push([
      mesh.name,
      encode(vertices),
      indices ? encode(Uint32Array.from(indices.array)) : null,
    ]);
  });

  const size = 256;
  const target = new WebGLRenderTarget(size, size, { type: HalfFloatType });
  const camera = new PerspectiveCamera(90, 1, 0.035, 65);
  camera.position.set(4.15, 1.28, 2.93);
  const directions = [
    [1, 0, 0],
    [-1, 0, 0],
    [0, 1, 0],
    [0, -1, 0],
    [0, 0, 1],
    [0, 0, -1],
  ] as const;
  const faces: string[] = [];
  const previous = gl.getRenderTarget();
  const xr = gl.xr.enabled;
  try {
    gl.xr.enabled = false;
    for (const xyz of directions) {
      camera.up.set(0, 1, 0);
      if (xyz[1]) camera.up.set(0, 0, -xyz[1]);
      camera.lookAt(new Vector3(...xyz).add(camera.position));
      camera.updateMatrixWorld();
      gl.setRenderTarget(target);
      gl.clear();
      gl.render(scene, camera);
      const pixels = new Uint16Array(size * size * 4);
      gl.readRenderTargetPixels(target, 0, 0, size, size, pixels);
      faces.push(encode(pixels));
    }
  } finally {
    gl.setRenderTarget(previous);
    gl.xr.enabled = xr;
    target.dispose();
  }
  const link = document.createElement('a');
  const url = URL.createObjectURL(
    new Blob([JSON.stringify({ meshes, faces })], { type: 'application/json' })
  );
  link.href = url;
  link.download = 'room-light.json';
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 30000);
}
