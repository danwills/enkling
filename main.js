// Email is assembled here rather than written into the HTML, to keep simple scrapers away.
const address = ['gdanzo', 'gmail.com'].join('@');
for (const a of document.querySelectorAll('a[data-mail]')) {
  a.href = 'mailto:' + address;
  if (a.closest('.email')) a.textContent = address;
}

// Background shader: slow domain-warped noise, kept dark so the text stays readable.
const canvas = document.getElementById('bg');
const gl = canvas.getContext('webgl', { antialias: false, alpha: false });

const frag = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 res;
uniform float t;
uniform float scroll;

// Hash without sin(), which loses precision on some mobile GPUs and leaves dark specks.
float hash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x),
             mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}

float fbm(vec2 p) {
  float v = 0.0, a = 0.5, norm = 0.0;
  for (int i = 0; i < 6; i++) {
    v += a * noise(p);
    norm += a;
    p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3;
    a *= 0.56;
  }
  return v / norm;
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * res) / min(res.x, res.y);
  // The pattern scrolls with the page; the vignette below stays put.
  vec2 p = (uv - vec2(0.0, scroll / min(res.x, res.y))) * 1.6;
  vec2 q = vec2(fbm(p + vec2(0.0, t * 0.02)), fbm(p + vec2(5.2, 1.3) - t * 0.015));
  float f = fbm(p + 1.4 * q + vec2(t * 0.01, 0.0));

  // Soft blend between three dark tones; the floor stays navy, never black.
  vec3 navy = vec3(0.035, 0.045, 0.075);
  vec3 teal = vec3(0.05, 0.15, 0.16);
  vec3 violet = vec3(0.13, 0.07, 0.19);
  vec3 col = mix(navy, teal, smoothstep(0.35, 0.75, f));
  col = mix(col, violet, smoothstep(0.45, 0.8, q.x) * 0.6);
  // Faint highlight along the ridges of the field.
  col += vec3(0.05, 0.10, 0.10) * smoothstep(0.6, 0.85, f);

  col *= 1.0 - 0.35 * dot(uv, uv);
  gl_FragColor = vec4(col, 1.0);
}`;

const vert = `
attribute vec2 pos;
void main() { gl_Position = vec4(pos, 0.0, 1.0); }`;

function compile(type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
  return s;
}

function start() {
  const prog = gl.createProgram();
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, vert));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, frag));
  gl.linkProgram(prog);
  gl.useProgram(prog);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'pos');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const uRes = gl.getUniformLocation(prog, 'res');
  const uT = gl.getUniformLocation(prog, 't');
  const uScroll = gl.getUniformLocation(prog, 'scroll');
  let scale = 1;

  // Render at reduced resolution: the field is soft, and this keeps laptops and phones cool.
  function resize() {
    scale = 0.5 * Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(innerWidth * scale);
    canvas.height = Math.round(innerHeight * scale);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(uRes, canvas.width, canvas.height);
  }

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const t0 = performance.now();
  let raf = 0;

  function draw(now) {
    // A little slower than the page, for a touch of parallax depth.
    gl.uniform1f(uScroll, scrollY * scale * 0.8);
    gl.uniform1f(uT, still.matches ? 40 : (now - t0) / 1000 + 40);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    raf = still.matches || document.hidden ? 0 : requestAnimationFrame(draw);
  }

  function kick() {
    if (!raf) raf = requestAnimationFrame(draw);
  }

  addEventListener('resize', () => { resize(); kick(); });
  addEventListener('scroll', kick, { passive: true });
  document.addEventListener('visibilitychange', kick);
  still.addEventListener('change', kick);
  resize();
  kick();
}

if (gl) {
  try { start(); } catch (e) { console.warn('Background shader disabled:', e); }
}
