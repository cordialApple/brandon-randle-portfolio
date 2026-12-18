import * as THREE from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";
import { FLOOR_CURVES, FLOOR_LEVELS, FOG_DENSITY, WALL_Z } from "./contracts";
import { createGalaxy } from "./galaxy";
import { ADDITIVE, FULLSCREEN_VERTEX, WORLD_VERTEX } from "./shaders";

const WIDTH = 6.4;
const DEPTH = 4.8;
const SIM_W = 256;
const SIM_H = 192;
const CELL = WIDTH / SIM_W;
const STEP = 1 / 60;
const MAX_STEPS = 3;
const WAVE_SPEED = 0.85;
const SETTLE_SECONDS = 7;

const SPLASH_SPEED = 2.2;
const SPRAY_SPEED = 0.6;
const SPRAY_PER_METER = 26;
const DROPS = 180;
const GRAVITY = 5.5;
const LANDINGS = 4;

// state: r = height, g = velocity, b = bioluminescence
const SIM_FRAGMENT = /* glsl */ `
uniform sampler2D uState;
uniform vec2 uTexel;
uniform vec2 uSize;
uniform vec4 uStroke;
uniform float uPush;
uniform vec4 uLandings[${LANDINGS}];
varying vec2 vUv;

float segment(vec2 p, vec2 a, vec2 b) {
  vec2 ab = b - a;
  float t = clamp(dot(p - a, ab) / max(dot(ab, ab), 1e-6), 0.0, 1.0);
  return length(p - a - ab * t);
}

void main() {
  vec3 s = texture2D(uState, vUv).rgb;
  float lap =
    texture2D(uState, vUv + vec2(uTexel.x, 0.0)).r + texture2D(uState, vUv - vec2(uTexel.x, 0.0)).r +
    texture2D(uState, vUv + vec2(0.0, uTexel.y)).r + texture2D(uState, vUv - vec2(0.0, uTexel.y)).r - 4.0 * s.r;
  float v = (s.g + lap * ${((WAVE_SPEED * STEP) / CELL) ** 2}) * 0.986;
  float glow = s.b * 0.97;

  vec2 p = vUv * uSize;
  float d = segment(p, uStroke.xy, uStroke.zw) / 0.11;
  float hit = uPush * exp(-d * d);
  v -= hit * 0.075;
  glow += hit * 0.16;
  for (int i = 0; i < ${LANDINGS}; i++) {
    float r = distance(p, uLandings[i].xy) / uLandings[i].z;
    float drop = uLandings[i].w * exp(-r * r);
    v -= drop * 0.13;
    glow += drop * 0.3;
  }

  float h = (s.r + lap * 0.03 + v) * 0.994;
  glow = min(max(glow, smoothstep(0.015, 0.4, abs(h))), 1.0);
  vec2 edge = min(vUv, 1.0 - vUv);
  float shore = smoothstep(0.0, 0.06, edge.x) * smoothstep(0.0, 0.06, edge.y + step(0.5, vUv.y));
  gl_FragColor = vec4(h * mix(0.94, 1.0, shore), v * mix(0.94, 1.0, shore), glow, 1.0);
}`;

// every line is a level set b of y^2 - x^3 + 3x, i.e. the elliptic curve y^2 = x^3 - 3x + b
const FLOOR_FRAGMENT = /* glsl */ `
uniform sampler2D uState;
uniform vec2 uTexel;
uniform float uTime;
uniform float uPower;
uniform float uFogDensity;
uniform vec3 uHover;
varying vec2 vUv;
varying vec3 vWorld;

const float LEVELS[${FLOOR_LEVELS.length}] = float[](${FLOOR_LEVELS.map((b) => b.toFixed(2)).join(", ")});
const float SCALE = ${FLOOR_CURVES.scale.toFixed(3)};
const vec2 ORIGIN = vec2(0.0, ${FLOOR_CURVES.offset.toFixed(3)});

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

void main() {
  vec3 s = texture2D(uState, vUv).rgb;
  vec2 reach = uTexel * 1.5;
  float east = texture2D(uState, vUv + vec2(reach.x, 0.0)).r;
  float west = texture2D(uState, vUv - vec2(reach.x, 0.0)).r;
  float north = texture2D(uState, vUv + vec2(0.0, reach.y)).r;
  float south = texture2D(uState, vUv - vec2(0.0, reach.y)).r;
  vec2 slope = vec2(east - west, north - south);
  slope /= 1.0 + 2.2 * length(slope);
  vec2 world = vec2(vWorld.x, -vWorld.z);
  // pinned at the wall, where each line carries on up the glass
  float loose = smoothstep(0.0, 0.5, ${(-WALL_Z).toFixed(2)} - world.y);
  vec2 p = (world - ORIGIN + slope * 0.34 * loose) * SCALE;
  p += 0.02 * loose * vec2(sin(uTime * 0.5 + p.y * 2.1), cos(uTime * 0.43 + p.x * 1.7));

  float F = p.y * p.y - p.x * p.x * p.x + 3.0 * p.x;
  vec2 g = vec2(3.0 - 3.0 * p.x * p.x, 2.0 * p.y);
  float steep = sqrt(dot(g, g) + 0.04);
  float px = fwidth(F) / steep / SCALE;

  float core = 0.0;
  float halo = 0.0;
  for (int i = 0; i < ${FLOOR_LEVELS.length}; i++) {
    float fi = float(i);
    float b = LEVELS[i];
    float d = abs(F - b) / steep / SCALE;
    float w = max(0.0065, px * 0.8);
    float weight = b == 0.0 ? 1.0 : 0.62;
    weight *= 0.82 + 0.18 * sin(uTime * 0.7 + fi * 1.9 + world.x * 1.3);
    core += weight * (0.0065 / w) * exp(-d * d / (w * w));
    halo += weight * exp(-d / 0.05);
  }

  float glow = s.b;
  vec2 away = vWorld.xz - uHover.xy;
  float near = uHover.z * exp(-dot(away, away) / 0.45);
  float crest = clamp(abs(s.r) * 3.0, 0.0, 1.0);
  vec3 deep = vec3(0.16, 0.02, 0.62);
  vec3 violet = vec3(0.48, 0.10, 1.0);
  vec3 hot = vec3(0.66, 0.20, 1.0);

  vec3 color = deep * halo * (0.05 + 0.12 * near + 0.9 * glow);
  color += mix(violet, hot, clamp(glow, 0.0, 1.0)) * core * (0.5 + 0.75 * near + 3.4 * glow);
  float caustic = max(0.0, 4.0 * s.r - east - west - north - south);
  caustic = caustic / (caustic + 0.16);
  color += violet * caustic * caustic * 0.75 + deep * (crest * 0.05 + glow * 0.06);

  vec2 cell = floor(world * 46.0);
  vec2 at = fract(world * 46.0) - 0.5;
  float seed = hash(cell);
  float speck = step(0.93, seed) * smoothstep(0.22, 0.0, length(at)) * (0.5 + 0.5 * sin(uTime * 5.0 + seed * 90.0));
  color += hot * speck * glow * 1.6;

  float depth = distance(vWorld, cameraPosition);
  float fog = exp(-pow(uFogDensity * depth, 2.0));
  vec2 edge = min(vUv, 1.0 - vUv);
  float fade = smoothstep(0.0, 0.16, edge.x) * smoothstep(0.0, 0.16, vUv.y);
  gl_FragColor = vec4(color * fog * fade * uPower, 1.0);
}`;

const SPRAY_VERTEX = /* glsl */ `
attribute float aLife;
uniform float uScale;
varying float vLife;
void main() {
  vLife = aLife;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = aLife > 0.0 ? max(2.0, 0.026 * uScale / -mv.z) : 0.0;
}`;

const SPRAY_FRAGMENT = /* glsl */ `
varying float vLife;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float a = smoothstep(1.0, 0.0, d);
  vec3 color = mix(vec3(0.48, 0.10, 1.0), vec3(0.78, 0.38, 1.0), a * a);
  gl_FragColor = vec4(color * a * a * 2.6 * smoothstep(0.0, 0.25, vLife), 1.0);
}`;

export interface GlowFloor {
  group: THREE.Group;
  contains(x: number, z: number): boolean;
  moveTo(x: number, z: number): void;
  leave(): void;
  splash(x: number, z: number): void;
  setPower(p: number): void;
  resize(drawingHeight: number): void;
  update(dt: number): void;
}

export function createGlowFloor(renderer: THREE.WebGLRenderer, still: boolean, disc: THREE.Texture | null): GlowFloor {
  const group = new THREE.Group();
  const texel = new THREE.Vector2(1 / SIM_W, 1 / SIM_H);
  const target = () =>
    new THREE.WebGLRenderTarget(SIM_W, SIM_H, {
      type: THREE.HalfFloatType,
      depthBuffer: false,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
    });
  let read = target();
  let write = target();

  const landings = Array.from({ length: LANDINGS }, () => new THREE.Vector4(0, 0, 1, 0));
  const sim = new THREE.ShaderMaterial({
    vertexShader: FULLSCREEN_VERTEX,
    fragmentShader: SIM_FRAGMENT,
    uniforms: {
      uState: { value: read.texture },
      uTexel: { value: texel },
      uSize: { value: new THREE.Vector2(WIDTH, DEPTH) },
      uStroke: { value: new THREE.Vector4() },
      uPush: { value: 0 },
      uLandings: { value: landings },
    },
    depthTest: false,
    depthWrite: false,
  });
  const quad = new FullScreenQuad(sim);

  const hover = new THREE.Vector3();
  const state = { value: read.texture };
  const material = new THREE.ShaderMaterial({
    vertexShader: WORLD_VERTEX,
    fragmentShader: FLOOR_FRAGMENT,
    uniforms: {
      uState: state,
      uTexel: { value: texel },
      uTime: { value: 0 },
      uPower: { value: 0 },
      uFogDensity: { value: FOG_DENSITY },
      uHover: { value: hover },
    },
    ...ADDITIVE,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(WIDTH, DEPTH), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(0, 0.004, WALL_Z + DEPTH / 2);
  const galaxy = createGalaxy(disc, state, new THREE.Vector4(-WIDTH / 2, -(WALL_Z + DEPTH), WIDTH, DEPTH));
  group.add(galaxy.group, mesh);

  const positions = new Float32Array(DROPS * 3);
  const lives = new Float32Array(DROPS);
  const velocities = new Float32Array(DROPS * 3);
  const sprayGeo = new THREE.BufferGeometry();
  const positionAttr = new THREE.BufferAttribute(positions, 3);
  const lifeAttr = new THREE.BufferAttribute(lives, 1);
  sprayGeo.setAttribute("position", positionAttr);
  sprayGeo.setAttribute("aLife", lifeAttr);
  const sprayMat = new THREE.ShaderMaterial({
    vertexShader: SPRAY_VERTEX,
    fragmentShader: SPRAY_FRAGMENT,
    uniforms: { uScale: { value: 900 } },
    ...ADDITIVE,
  });
  const spray = new THREE.Points(sprayGeo, sprayMat);
  spray.frustumCulled = false;
  spray.visible = false;
  group.add(spray);

  const toSim = (x: number, z: number): [number, number] => [x + WIDTH / 2, WALL_Z + DEPTH - z];
  const queue: THREE.Vector4[] = [];
  const last = new THREE.Vector2();
  const next = new THREE.Vector2();
  let tracking = false;
  let moved = false;
  let awake = 0;
  let pending = 0;
  let nextDrop = 0;
  let owed = 0;

  function land(x: number, z: number, radius: number, strength: number) {
    if (queue.length < 24) queue.push(new THREE.Vector4(...toSim(x, z), radius, strength));
    awake = SETTLE_SECONDS;
  }

  function fling(x: number, z: number, dx: number, dz: number, up: number) {
    const i = nextDrop;
    nextDrop = (nextDrop + 1) % DROPS;
    const angle = Math.random() * Math.PI * 2;
    const out = 0.12 + Math.random() * 0.3;
    positions.set([x, 0.01, z], i * 3);
    velocities.set([Math.cos(angle) * out + dx, up * (0.55 + Math.random() * 0.75), Math.sin(angle) * out + dz], i * 3);
    lives[i] = 1;
    spray.visible = true;
  }

  function stepSpray(dt: number) {
    if (!spray.visible) return;
    let live = false;
    for (let i = 0; i < DROPS; i++) {
      if (lives[i] <= 0) continue;
      const o = i * 3;
      velocities[o + 1] -= GRAVITY * dt;
      for (let k = 0; k < 3; k++) positions[o + k] += velocities[o + k] * dt;
      if (positions[o + 1] <= 0) {
        lives[i] = 0;
        if (positions[o + 2] > WALL_Z) land(positions[o], positions[o + 2], 0.06, 0.3);
        continue;
      }
      live = true;
    }
    spray.visible = live;
    positionAttr.needsUpdate = true;
    lifeAttr.needsUpdate = true;
  }

  function stroke(dt: number): number {
    if (!moved) return 0;
    moved = false;
    const dx = next.x - last.x;
    const dz = next.y - last.y;
    const dist = Math.hypot(dx, dz);
    const speed = dist / Math.max(dt, 1e-3);
    sim.uniforms.uStroke.value.set(...toSim(last.x, last.y), ...toSim(next.x, next.y));
    awake = SETTLE_SECONDS;
    if (speed > SPRAY_SPEED) {
      owed = Math.min(owed + dist * SPRAY_PER_METER, 8);
      const push = Math.min(speed, SPLASH_SPEED) / SPLASH_SPEED;
      for (; owed >= 1; owed--) {
        const t = Math.random();
        fling(last.x + dx * t, last.y + dz * t, (dx / dist) * push * 0.5, (dz / dist) * push * 0.5, 0.6 + push * 0.7);
      }
    }
    last.copy(next);
    return THREE.MathUtils.clamp(speed / SPLASH_SPEED, 0.12, 1);
  }

  function stepSim(push: number) {
    sim.uniforms.uPush.value = push;
    for (const l of landings) {
      const q = queue.shift();
      if (q) l.copy(q);
      else l.w = 0;
    }
    sim.uniforms.uState.value = read.texture;
    renderer.setRenderTarget(write);
    quad.render(renderer);
    [read, write] = [write, read];
  }

  return {
    group,
    contains: (x, z) => z > WALL_Z && z < WALL_Z + DEPTH && Math.abs(x) < WIDTH / 2,
    moveTo(x, z) {
      if (still) return;
      if (!tracking) last.set(x, z);
      next.set(x, z);
      hover.setX(x).setY(z);
      moved = tracking;
      tracking = true;
    },
    leave() {
      tracking = moved = false;
    },
    splash(x, z) {
      if (still) return;
      land(x, z, 0.11, 1.6);
      for (let i = 0; i < 22; i++) fling(x, z, 0, 0, 1.35);
    },
    setPower(p) {
      material.uniforms.uPower.value = p;
      galaxy.setPower(p);
    },
    resize(drawingHeight) {
      sprayMat.uniforms.uScale.value = drawingHeight * 1.5;
      galaxy.resize(drawingHeight);
    },
    update(dt) {
      hover.z += ((tracking ? 1 : 0) - hover.z) * (1 - Math.exp(-dt * 4));
      if (!still) {
        material.uniforms.uTime.value += dt;
        galaxy.update(dt);
      }
      const push = stroke(dt);
      stepSpray(dt);
      if (awake <= 0) return;
      awake -= dt;
      pending = Math.min(pending + dt, STEP * MAX_STEPS);
      const steps = push ? Math.max(1, Math.floor(pending / STEP)) : Math.floor(pending / STEP);
      const previous = renderer.getRenderTarget();
      for (let i = 0; i < steps; i++) stepSim(push);
      renderer.setRenderTarget(previous);
      pending = Math.max(0, pending - steps * STEP);
      state.value = read.texture;
    },
  };
}
