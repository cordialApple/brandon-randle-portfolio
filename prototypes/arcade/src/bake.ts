import * as THREE from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";
import { CUBE_LEVELS, CUBE_SIZE, DISC, DISC_RANGE, REFLECTION_RANGE, TWIST } from "./baked";
import { FULLSCREEN_VERTEX } from "./shaders";

// development only: scripts/bake.mjs calls this and stores the results in public/arcade

const DISC_PIXELS = 1536;
const CUBE_ROWS = Array.from({ length: CUBE_LEVELS }, (_, lod) => CUBE_SIZE >> lod).reduce((a, b) => a + b);

const DISC_FRAGMENT = /* glsl */ `
varying vec2 vUv;

vec2 hash2(vec2 p) {
  vec3 q = fract(p.xyx * vec3(0.1031, 0.1030, 0.0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.xx + q.yz) * q.zy);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(
    mix(hash2(i).x, hash2(i + vec2(1.0, 0.0)).x, f.x),
    mix(hash2(i + vec2(0.0, 1.0)).x, hash2(i + 1.0).x, f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 6; i++) {
    v += a * noise(p);
    p = mat2(1.6, 1.2, -1.2, 1.6) * p + 5.1;
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 p = (vUv - 0.5) * ${DISC.toFixed(1)};
  float r = length(p);
  vec2 warp = vec2(fbm(p * 0.9 + 2.0), fbm(p * 0.9 + 19.0)) - 0.5;
  vec2 q = p + warp * 0.7;
  float turn = 2.0 * (atan(q.y, q.x) + ${TWIST.toFixed(2)} * log(length(q) + 0.3));
  float across = atan(sin(turn), cos(turn)) / 3.14159;

  // streaks run along the arms, because the noise is sampled in spiral coordinates
  vec2 along = vec2(across * 3.0, log(r + 0.3) * 3.5);
  float streak = fbm(along * vec2(2.2, 1.0) + warp * 2.0);
  float mottle = fbm(q * 3.1 + 7.0);

  float arm = exp(-across * across * 9.0);
  float haze = exp(-across * across * 2.2);
  float disc = exp(-r * 0.36) * smoothstep(6.3, 3.5, r);
  float dust = exp(-pow((across + 0.2) * 7.5, 2.0)) * smoothstep(0.35, 0.65, mottle + streak * 0.3);
  float core = exp(-r * r * 0.9);

  vec3 indigo = vec3(0.07, 0.09, 0.62);
  vec3 violet = vec3(0.30, 0.10, 0.85);
  vec3 rose = vec3(0.85, 0.16, 0.55);
  vec3 pearl = vec3(0.55, 0.24, 1.0);

  vec3 color = indigo * haze * disc * (0.25 + 1.1 * mottle);
  color += violet * arm * disc * smoothstep(0.25, 0.85, streak) * 2.0;
  color += pearl * core * (0.25 + 0.45 * mottle);

  vec2 cell = floor(q * 3.4);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 c = cell + vec2(float(x), float(y));
    vec2 h = hash2(c + 31.0);
    float d = length(q * 3.4 - c - h);
    color += rose * step(0.62, h.x) * exp(-d * d * (14.0 + 30.0 * h.y)) * arm * disc * 0.9;
  }

  color *= 1.0 - 0.85 * dust;
  gl_FragColor = vec4(color, 1.0);
}`;

function draw(renderer: THREE.WebGLRenderer, width: number, height: number, shader: THREE.ShaderMaterialParameters): THREE.WebGLRenderTarget {
  const target = new THREE.WebGLRenderTarget(width, height, { type: THREE.HalfFloatType, depthBuffer: false });
  const quad = new FullScreenQuad(new THREE.ShaderMaterial({ vertexShader: FULLSCREEN_VERTEX, ...shader }));
  renderer.setRenderTarget(target);
  quad.render(renderer);
  renderer.setRenderTarget(null);
  return target;
}

function renderReflections(renderer: THREE.WebGLRenderer): THREE.WebGLRenderTarget {
  const room = new THREE.Scene();
  const panel = (color: string, gain: number, w: number, h: number, at: [number, number, number]) => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(gain), side: THREE.DoubleSide }),
    );
    mesh.position.set(...at);
    mesh.lookAt(0, 0, 0);
    room.add(mesh);
  };
  room.background = new THREE.Color("#07060f");
  panel("#6A2CB8", 0.5, 12, 12, [0, -2.2, 0]);
  panel("#A86CFF", 1.6, 5, 2.5, [1.5, -2.1, 2.5]);
  panel("#DCD2FF", 7, 3.2, 0.5, [-0.8, 3.2, 3]);
  panel("#CBB8FF", 5, 0.35, 3, [4.2, 1.2, 1.2]);
  for (let i = 0; i < 4; i++) {
    panel("#2E9BFF", 5, 1.1, 0.3, [-3.4, 1.4 - i * 0.65, 2.2]);
    panel("#FF5CB1", 5, 1.1, 0.3, [3.4, 1.4 - i * 0.65, 2.6]);
  }
  const pmrem = new THREE.PMREMGenerator(renderer);
  return pmrem.fromScene(room, 0.015, 0.1, 20, { size: CUBE_SIZE });
}

function encode(renderer: THREE.WebGLRenderer, target: THREE.WebGLRenderTarget, range: number): string {
  const { width, height } = target;
  const half = new Uint16Array(width * height * 4);
  renderer.readRenderTargetPixels(target, 0, 0, width, height, half);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  const image = ctx.createImageData(width, height);
  const color = new THREE.Color();
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const from = ((height - 1 - y) * width + x) * 4;
      const to = (y * width + x) * 4;
      color.fromArray([0, 1, 2].map((c) => Math.min(1, THREE.DataUtils.fromHalfFloat(half[from + c]) / range))).convertLinearToSRGB();
      image.data.set([color.r * 255 + 0.5, color.g * 255 + 0.5, color.b * 255 + 0.5, 255], to);
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvas.toDataURL("image/png");
}

// every face of every mip, laid out as baked.ts reads them: a column per face, a row of shrinking squares per mip
function unfold(renderer: THREE.WebGLRenderer, cube: THREE.Texture): THREE.WebGLRenderTarget {
  return draw(renderer, CUBE_SIZE * 6, CUBE_ROWS, {
    fragmentShader: /* glsl */ `
uniform samplerCube uCube;
void main() {
  vec2 p = floor(gl_FragCoord.xy);
  float size = ${CUBE_SIZE.toFixed(1)};
  float lod = 0.0;
  for (int i = 0; i < ${CUBE_LEVELS - 1}; i++) {
    if (p.y < size) break;
    p.y -= size;
    size *= 0.5;
    lod += 1.0;
  }
  float face = floor(p.x / size);
  if (face > 5.0) { gl_FragColor = vec4(0.0); return; }
  vec2 s = (vec2(p.x - face * size, p.y) + 0.5) / size * 2.0 - 1.0;
  vec3 dir = face < 0.5 ? vec3(1.0, -s.y, -s.x)
    : face < 1.5 ? vec3(-1.0, -s.y, s.x)
    : face < 2.5 ? vec3(s.x, 1.0, s.y)
    : face < 3.5 ? vec3(s.x, -1.0, -s.y)
    : face < 4.5 ? vec3(s.x, -s.y, 1.0)
    : vec3(-s.x, -s.y, -1.0);
  // three mirrors x when it samples an uploaded cube, but not a rendered one
  dir.x = -dir.x;
  gl_FragColor = vec4(textureLod(uCube, dir, lod).rgb, 1.0);
}`,
    uniforms: { uCube: { value: cube } },
  });
}

export function bake(renderer: THREE.WebGLRenderer): { reflections: string; galaxy: string } {
  const galaxy = draw(renderer, DISC_PIXELS, DISC_PIXELS, { fragmentShader: DISC_FRAGMENT });
  const env = renderReflections(renderer);
  if (env.width !== CUBE_SIZE) throw new Error(`reflection cube is ${env.width}, expected ${CUBE_SIZE}`);
  const reflections = unfold(renderer, env.texture);
  return { reflections: encode(renderer, reflections, REFLECTION_RANGE), galaxy: encode(renderer, galaxy, DISC_RANGE) };
}
