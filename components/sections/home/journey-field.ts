// A decorative WebGL surface. All navigation, images and copy remain in server-rendered HTML.
const vertex = `
attribute vec2 position;
varying vec2 uv;
void main() { uv = position * .5 + .5; gl_Position = vec4(position, 0., 1.); }
`;

const fragment = `
precision mediump float;
varying vec2 uv;
uniform vec2 resolution;
uniform vec2 pointer;
uniform float travel;
uniform float clock;
uniform float strength;
uniform vec3 base;
uniform vec3 ink;
uniform vec3 accent;
uniform vec3 cool;

void main() {
  vec2 p = (uv - .5) * vec2(resolution.x / resolution.y, 1.);
  p -= pointer * vec2(.055, .035);
  p.y += .06 * sin(travel * .55);
  float angle = atan(p.y, p.x);
  float radius = length(p);
  vec3 color = base;
  // Nested folded surfaces share a vanishing point; scrolling carries the camera through them.
  for (int i = 0; i < 5; i++) {
    float layer = float(i);
    float z = fract(layer * .2 - travel * .095);
    float size = .12 + z * z * 1.8;
    float fold = sin(angle * 3. + travel * .31 + layer * .9) * .12;
    fold += cos(angle * 2. - clock * .12 + layer) * .055;
    float distance = radius - size * (1. + fold);
    float width = (.025 + size * .18);
    float body = exp(-pow(distance / width, 2.));
    float edge = exp(-abs(distance - width * .7) / (width * .12));
    float reflection = pow(.5 + .5 * sin(angle * 2.3 + layer * 1.7 + clock * .09), 5.);
    float fade = sin(z * 3.14159);
    vec3 metal = mix(base, mix(cool, ink, reflection), .12 + reflection * .32);
    metal = mix(metal, mix(base, accent, .35), pow(.5 + .5 * cos(angle - travel * .3), 8.) * .6);
    color = mix(color, metal, body * fade * strength * .8);
    color = mix(color, ink, edge * fade * strength * .08);
  }
  float haze = exp(-radius * radius * 2.5);
  color += accent * haze * .018 * strength;
  gl_FragColor = vec4(color, 1.);
}
`;

function rgb(value: string): [number, number, number] {
  const [h, s, l] = value.trim().split(/\s+/).map(parseFloat);
  const saturation = s / 100;
  const lightness = l / 100;
  const a = saturation * Math.min(lightness, 1 - lightness);
  const channel = (n: number) => {
    const k = (n + h / 30) % 12;
    return lightness - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };
  return [channel(0), channel(8), channel(4)];
}

export function mountJourneyField(
  root: HTMLElement,
  canvas: HTMLCanvasElement
): (() => void) | undefined {
  const gl = canvas.getContext('webgl', {
    alpha: false,
    antialias: false,
    powerPreference: 'low-power',
  });
  if (!gl) return;
  const resources: WebGLShader[] = [];
  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type);
    if (!shader) return null;
    resources.push(shader);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
  };
  const vs = compile(gl.VERTEX_SHADER, vertex);
  const fs = compile(gl.FRAGMENT_SHADER, fragment);
  const program = gl.createProgram();
  if (!vs || !fs || !program) {
    resources.forEach((shader) => gl.deleteShader(shader));
    if (program) gl.deleteProgram(program);
    return;
  }
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    resources.forEach((shader) => gl.deleteShader(shader));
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
    ['resolution', 'pointer', 'travel', 'clock', 'strength', 'base', 'ink', 'accent', 'cool'].map(
      (name) => [name, gl.getUniformLocation(program, name)]
    )
  );
  const target = { x: 0, y: 0 };
  const pointer = { x: 0, y: 0 };
  let frame = 0;
  let last = 0;
  let stopped = false;
  let visible = true;
  let travel = window.scrollY / window.innerHeight;
  let viewHeight = window.innerHeight;
  let offset = root.getBoundingClientRect().top + window.scrollY;
  let bottom = offset + root.offsetHeight;

  function resize() {
    // This translucent, soft field sits behind the full-resolution room footage.
    const ratio = window.matchMedia('(pointer: coarse)').matches
      ? 0.625
      : Math.min(window.devicePixelRatio || 1, 1.25);
    viewHeight = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.round(window.innerWidth * ratio);
    canvas.height = Math.round(viewHeight * ratio);
    gl!.viewport(0, 0, canvas.width, canvas.height);
    gl!.uniform2f(uniforms.resolution, canvas.width, canvas.height);
    offset = root.getBoundingClientRect().top + window.scrollY;
    bottom = offset + root.offsetHeight;
    wake();
  }
  function palette() {
    const css = getComputedStyle(root);
    for (const [name, token] of [
      ['base', '--background'],
      ['ink', '--foreground'],
      ['accent', '--primary'],
      ['cool', '--accent-chrome'],
    ]) {
      gl!.uniform3fv(uniforms[name], rgb(css.getPropertyValue(token)));
    }
  }
  function render(now: number) {
    frame = 0;
    if (stopped || !visible || document.hidden || root.dataset.boardView === 'true') {
      return;
    }
    // Cap the decorative layer at 30fps and resolution independently of the crisp HTML.
    if (now - last < 32) {
      frame = requestAnimationFrame(render);
      return;
    }
    last = now;
    travel += ((window.scrollY - offset) / viewHeight - travel) * 0.18;
    pointer.x += (target.x - pointer.x) * 0.07;
    pointer.y += (target.y - pointer.y) * 0.07;
    gl!.uniform2f(uniforms.pointer, pointer.x, pointer.y);
    gl!.uniform1f(uniforms.travel, travel);
    gl!.uniform1f(uniforms.clock, travel * 0.7 + pointer.x);
    gl!.uniform1f(uniforms.strength, Math.min(1, Math.max(0, travel * 0.9)));
    gl!.drawArrays(gl!.TRIANGLES, 0, 6);
    if (
      Math.abs((window.scrollY - offset) / viewHeight - travel) > 0.002 ||
      Math.abs(target.x - pointer.x) + Math.abs(target.y - pointer.y) > 0.002
    ) {
      frame = requestAnimationFrame(render);
    }
  }
  function wake() {
    visible =
      window.scrollY + viewHeight > offset &&
      window.scrollY < bottom &&
      !document.documentElement.classList.contains('room-playing');
    if (!frame && visible && !document.hidden && !stopped) frame = requestAnimationFrame(render);
  }
  function move(event: PointerEvent) {
    if (event.pointerType !== 'mouse') return;
    target.x = event.clientX / window.innerWidth - 0.5;
    target.y = 0.5 - event.clientY / viewHeight;
    wake();
  }
  function leave() {
    target.x = 0;
    target.y = 0;
    wake();
  }
  function lost(event: Event) {
    event.preventDefault();
    stopped = true;
    cancelAnimationFrame(frame);
    delete root.dataset.field;
  }
  const sizeObserver = new ResizeObserver(resize);
  sizeObserver.observe(root);
  const sectionObserver = new MutationObserver(wake);
  sectionObserver.observe(root, { attributes: true, attributeFilter: ['data-board-view'] });
  const themeObserver = new MutationObserver(() => {
    palette();
    wake();
  });
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  window.addEventListener('resize', resize);
  window.addEventListener('scroll', wake, { passive: true });
  root.addEventListener('pointermove', move, { passive: true });
  root.addEventListener('pointerleave', leave);
  document.addEventListener('visibilitychange', wake);
  canvas.addEventListener('webglcontextlost', lost);
  resize();
  palette();
  root.dataset.field = 'ready';
  wake();

  return () => {
    stopped = true;
    cancelAnimationFrame(frame);
    sizeObserver.disconnect();
    sectionObserver.disconnect();
    themeObserver.disconnect();
    window.removeEventListener('resize', resize);
    window.removeEventListener('scroll', wake);
    root.removeEventListener('pointermove', move);
    root.removeEventListener('pointerleave', leave);
    document.removeEventListener('visibilitychange', wake);
    canvas.removeEventListener('webglcontextlost', lost);
    delete root.dataset.field;
    gl.deleteBuffer(buffer);
    resources.forEach((shader) => gl.deleteShader(shader));
    gl.deleteProgram(program);
  };
}
