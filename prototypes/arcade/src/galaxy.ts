import * as THREE from "three";
import { DISC, DISC_RANGE, TWIST } from "./baked";
import { FOG_DENSITY, WALL_Z } from "./contracts";
import { BLOCK, blockOrigin } from "./glasswall";
import { mulberry32 } from "./random";
import { ADDITIVE } from "./shaders";

const DISC_DEPTH = 0.45;
const FLOOR_W = 16;
const FLOOR_D = 9;
const STARS = 6500;
const SPIN = 0.008;

const WAVE = /* glsl */ `
uniform sampler2D uState;
uniform vec4 uPool;
vec3 stateAt(vec2 xz) {
  vec2 uv = (vec2(xz.x, -xz.y) - uPool.xy) / uPool.zw;
  vec2 edge = min(uv, 1.0 - uv);
  return texture2D(uState, uv).rgb * step(0.0, min(edge.x, edge.y));
}
vec2 slopeAt(vec2 xz) {
  vec2 s = vec2(
    stateAt(xz + vec2(0.04, 0.0)).r - stateAt(xz - vec2(0.04, 0.0)).r,
    stateAt(xz + vec2(0.0, 0.04)).r - stateAt(xz - vec2(0.0, 0.04)).r
  );
  return s / (1.0 + 2.2 * length(s));
}`;

const SKY_VERTEX = /* glsl */ `
varying vec3 vWorld;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const SKY_FRAGMENT = /* glsl */ `
uniform sampler2D uDisc;
uniform float uTurn;
uniform float uPower;
uniform float uFogDensity;
uniform vec2 uBlockOrigin;
varying vec3 vWorld;
${WAVE}
void main() {
  vec3 view = normalize(vWorld - cameraPosition);
  vec2 p = vWorld.xz + view.xz / max(-view.y, 0.3) * ${DISC_DEPTH.toFixed(2)};
  vec3 s = stateAt(vWorld.xz);
  vec2 slope = slopeAt(vWorld.xz);
  p += slope * 0.9;
  float c = cos(uTurn);
  float n = sin(uTurn);
  vec3 color = texture2D(uDisc, mat2(c, n, -n, c) * p / ${DISC.toFixed(1)} + 0.5).rgb * ${DISC_RANGE.toFixed(2)};
  float fog = exp(-pow(uFogDensity * distance(vWorld, cameraPosition) * 0.8, 2.0));
  float fade = smoothstep(${(FLOOR_W / 2).toFixed(1)}, ${(FLOOR_W / 2 - 2).toFixed(1)}, abs(vWorld.x));

  // the glass wall mirrored in the floor: where the bounced line of sight meets it, blurring and fading with height
  float run = (vWorld.z - ${WALL_Z.toFixed(2)}) / max(-view.z, 0.05);
  vec2 hit = vec2(vWorld.x + view.x * run, -view.y * run) + slope * 0.5;
  vec2 cell = abs(fract((hit - uBlockOrigin) / ${BLOCK.toFixed(3)}) - 0.5);
  float soft = 0.02 + 0.10 * hit.y;
  float pane = smoothstep(0.5, 0.46 - soft, max(cell.x, cell.y));
  float mirror = 0.10 + 0.90 * pow(1.0 - clamp(-view.y, 0.0, 1.0), 4.0);
  vec3 wall = vec3(0.016, 0.010, 0.058) + vec3(0.070, 0.020, 0.200) * exp(-hit.x * hit.x * 0.2);
  wall *= mix(1.0, 0.35 + 0.65 * pane, exp(-hit.y * 1.2)) * exp(-hit.y * 1.5);

  gl_FragColor = vec4((color * (0.44 + 0.4 * s.b) + wall * mirror) * fog * fade * uPower, 1.0);
}`;

// stars live below the floor and are drawn where the line of sight crosses it, which gives true parallax
const STAR_VERTEX = /* glsl */ `
attribute vec4 aStar;
uniform float uTurn;
uniform float uTime;
uniform float uPower;
uniform float uScale;
uniform float uFogDensity;
varying vec3 vColor;
${WAVE}
void main() {
  float c = cos(uTurn);
  float n = sin(uTurn);
  vec3 star = vec3(c * position.x - n * position.z, position.y, n * position.x + c * position.z);
  vec3 at = mix(cameraPosition, star, cameraPosition.y / (cameraPosition.y - star.y));
  vec3 s = stateAt(at.xz);
  at.xz -= slopeAt(at.xz) * 0.5;
  at.y = 0.005;

  vec4 mv = viewMatrix * vec4(at, 1.0);
  gl_Position = projectionMatrix * mv;
  float span = distance(star, cameraPosition);
  float size = aStar.x * uScale / span;
  gl_PointSize = max(size, 1.6);
  float twinkle = 0.75 + 0.25 * sin(uTime * (0.5 + aStar.w) + aStar.w * 90.0);
  float seen = step(${(WALL_Z + 0.02).toFixed(2)}, at.z) * min(1.0, pow(size / 1.6, 2.0));
  float fog = exp(-pow(uFogDensity * span * 0.65, 2.0));
  vec3 tint = mix(vec3(0.42, 0.55, 1.0), vec3(0.95, 0.62, 1.0), aStar.z);
  vColor = tint * aStar.y * twinkle * (1.0 + 1.6 * s.b) * seen * fog * uPower;
}`;

const STAR_FRAGMENT = /* glsl */ `
varying vec3 vColor;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float halo = max(0.0, 1.0 - d);
  gl_FragColor = vec4(vColor * (halo * halo * 0.6 + smoothstep(0.45, 0.1, d)), 1.0);
}`;

export interface Galaxy {
  group: THREE.Group;
  setPower(p: number): void;
  resize(drawingHeight: number): void;
  update(dt: number): void;
}

function scatterStars(): THREE.BufferGeometry {
  const rand = mulberry32(68);
  const position = new Float32Array(STARS * 3);
  const star = new Float32Array(STARS * 4);
  for (let i = 0; i < STARS; i++) {
    const inArm = i % 5 < 2;
    const radius = inArm ? 0.5 + 5 * rand() : 9 * Math.sqrt(rand());
    const angle = inArm
      ? Math.round(rand()) * Math.PI - TWIST * Math.log(radius + 0.3) + (rand() + rand() - 1) * 0.55
      : rand() * Math.PI * 2;
    position.set([Math.cos(angle) * radius, -0.2 - 2.6 * rand() ** 1.5, Math.sin(angle) * radius], i * 3);
    const bright = rand() ** 9;
    star.set([0.0085 + 0.024 * bright, 0.4 + 2.2 * bright, rand() ** 1.6, rand()], i * 4);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(position, 3));
  geometry.setAttribute("aStar", new THREE.BufferAttribute(star, 4));
  return geometry;
}

export function createGalaxy(disc: THREE.Texture | null, state: THREE.IUniform<THREE.Texture>, pool: THREE.Vector4): Galaxy {
  const group = new THREE.Group();
  const shared = {
    uState: state,
    uPool: { value: pool },
    uTurn: { value: 0 },
    uPower: { value: 0 },
    uFogDensity: { value: FOG_DENSITY },
  };

  const sky = new THREE.Mesh(
    new THREE.PlaneGeometry(FLOOR_W, FLOOR_D),
    new THREE.ShaderMaterial({
      vertexShader: SKY_VERTEX,
      fragmentShader: SKY_FRAGMENT,
      uniforms: { ...shared, uDisc: { value: disc }, uBlockOrigin: blockOrigin },
      ...ADDITIVE,
    }),
  );
  sky.rotation.x = -Math.PI / 2;
  sky.position.set(0, 0.003, WALL_Z + FLOOR_D / 2);

  const time = { value: 0 };
  const scale = { value: 900 };
  const stars = new THREE.Points(
    scatterStars(),
    new THREE.ShaderMaterial({
      vertexShader: STAR_VERTEX,
      fragmentShader: STAR_FRAGMENT,
      uniforms: { ...shared, uTime: time, uScale: scale },
      ...ADDITIVE,
    }),
  );
  stars.frustumCulled = false;

  // just under the floor, so it lights the cabinet's coin door and not the concrete
  const uplight = new THREE.PointLight("#B866FF", 0, 1.3, 1.2);
  uplight.position.set(0, -0.03, 0.8);
  group.add(sky, stars, uplight);

  return {
    group,
    setPower(p) {
      shared.uPower.value = p;
      uplight.intensity = p * 1.6;
    },
    resize(drawingHeight) {
      scale.value = drawingHeight * 1.5;
    },
    update(dt) {
      time.value += dt;
      shared.uTurn.value += dt * SPIN;
    },
  };
}
