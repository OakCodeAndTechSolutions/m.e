const vertex = `
attribute vec2 position;
varying vec2 uv;
void main() { uv = position * .5 + .5; gl_Position = vec4(position, 0., 1.); }
`;
const fragment = `
precision mediump float;
varying vec2 uv;
uniform sampler2D image;
uniform vec2 pointer;
uniform float energy;
uniform float clock;
uniform float aspect;
void main() {
  vec2 p = uv;
  vec2 delta = (p - pointer) * vec2(aspect, 1.);
  float distance = length(delta);
  float lens = exp(-distance * distance * 14.);
  float ripple = sin(distance * 23. - clock * 4.) * exp(-distance * 4.);
  p += delta / vec2(aspect, 1.) * (lens * .13 + ripple * .023) * energy;
  p.x += sin(p.y * 5. + clock * .8) * energy * .009;
  vec2 fringe = delta * lens * energy * .004;
  vec3 color;
  color.r = texture2D(image, clamp(p + fringe, .001, .999)).r;
  color.g = texture2D(image, clamp(p, .001, .999)).g;
  color.b = texture2D(image, clamp(p - fringe, .001, .999)).b;
  float edge = exp(-pow((distance - .24) * 42., 2.)) * energy;
  color += vec3(.10, .08, .06) * edge;
  gl_FragColor = vec4(color, 1.);
}
`;

export function mountProjectSurface(
  root: HTMLElement,
  canvas: HTMLCanvasElement
): (() => void) | undefined {
  const source = root.querySelector('img');
  if (!source) return;
  const gl = canvas.getContext('webgl', {
    alpha: false,
    antialias: false,
    powerPreference: 'low-power',
  });
  if (!gl) return;
  const shaders: WebGLShader[] = [];
  const compile = (kind: number, code: string) => {
    const shader = gl.createShader(kind);
    if (!shader) return null;
    shaders.push(shader);
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
  };
  const vs = compile(gl.VERTEX_SHADER, vertex);
  const fs = compile(gl.FRAGMENT_SHADER, fragment);
  const program = gl.createProgram();
  if (!vs || !fs || !program) {
    shaders.forEach((shader) => gl.deleteShader(shader));
    if (program) gl.deleteProgram(program);
    return;
  }
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    shaders.forEach((shader) => gl.deleteShader(shader));
    gl.deleteProgram(program);
    return;
  }
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
    gl.STATIC_DRAW
  );
  const position = gl.getAttribLocation(program, 'position');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const uniforms = Object.fromEntries(
    ['pointer', 'energy', 'clock', 'aspect'].map((name) => [
      name,
      gl.getUniformLocation(program, name),
    ])
  );
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  let disposed = false;
  let ready = false;
  let frame = 0;
  let last = 0;
  let lastScroll = window.scrollY;
  let impulse = 0;
  let energy = 0;
  let hover = false;
  const target = { x: 0.5, y: 0.5 };
  const pointer = { ...target };

  function resize() {
    canvas.width = Math.min(
      source!.naturalWidth || 1280,
      Math.round(root.clientWidth * Math.min(window.devicePixelRatio, 1.5))
    );
    canvas.height = Math.round((canvas.width * root.clientHeight) / Math.max(1, root.clientWidth));
    gl!.viewport(0, 0, canvas.width, canvas.height);
    gl!.uniform1f(uniforms.aspect, canvas.width / canvas.height);
  }
  function render(now: number) {
    frame = 0;
    if (disposed || !ready || document.hidden) return;
    if (now - last < 16) {
      frame = requestAnimationFrame(render);
      return;
    }
    last = now;
    impulse *= 0.88;
    const desired = hover ? 0.8 : impulse;
    energy += (desired - energy) * 0.12;
    pointer.x += (target.x - pointer.x) * 0.15;
    pointer.y += (target.y - pointer.y) * 0.15;
    gl!.uniform2f(uniforms.pointer, pointer.x, pointer.y);
    gl!.uniform1f(uniforms.energy, energy);
    gl!.uniform1f(uniforms.clock, window.scrollY / window.innerHeight + pointer.x + pointer.y);
    gl!.drawArrays(gl!.TRIANGLES, 0, 6);
    if (
      Math.abs(desired - energy) > 0.002 ||
      impulse > 0.002 ||
      Math.abs(target.x - pointer.x) + Math.abs(target.y - pointer.y) > 0.002
    )
      frame = requestAnimationFrame(render);
  }
  function wake() {
    if (!frame && !disposed && ready) frame = requestAnimationFrame(render);
  }
  function scroll() {
    impulse = Math.min(0.75, Math.abs(window.scrollY - lastScroll) / 160);
    lastScroll = window.scrollY;
    wake();
  }
  function move(event: PointerEvent) {
    if (event.pointerType !== 'mouse') return;
    const rect = root.getBoundingClientRect();
    target.x = (event.clientX - rect.left) / rect.width;
    target.y = 1 - (event.clientY - rect.top) / rect.height;
    hover = true;
    wake();
  }
  function leave() {
    hover = false;
    wake();
  }
  function lost(event: Event) {
    event.preventDefault();
    ready = false;
    delete root.dataset.lens;
    cancelAnimationFrame(frame);
  }
  void source
    .decode()
    .then(() => {
      if (disposed) return;
      gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, gl!.RGBA, gl!.UNSIGNED_BYTE, source);
      if (gl!.getError() !== gl!.NO_ERROR) return;
      ready = true;
      resize();
      root.dataset.lens = 'ready';
      impulse = 0.25;
      wake();
    })
    .catch(() => {
      /* The original HTML image remains visible when decoding fails. */
    });
  const observer = new ResizeObserver(() => {
    resize();
    wake();
  });
  observer.observe(root);
  root.addEventListener('pointermove', move, { passive: true });
  root.addEventListener('pointerleave', leave);
  window.addEventListener('scroll', scroll, { passive: true });
  document.addEventListener('visibilitychange', wake);
  canvas.addEventListener('webglcontextlost', lost);
  return () => {
    disposed = true;
    cancelAnimationFrame(frame);
    delete root.dataset.lens;
    observer.disconnect();
    root.removeEventListener('pointermove', move);
    root.removeEventListener('pointerleave', leave);
    window.removeEventListener('scroll', scroll);
    document.removeEventListener('visibilitychange', wake);
    canvas.removeEventListener('webglcontextlost', lost);
    gl.deleteTexture(texture);
    gl.deleteBuffer(buffer);
    shaders.forEach((shader) => gl.deleteShader(shader));
    gl.deleteProgram(program);
  };
}
