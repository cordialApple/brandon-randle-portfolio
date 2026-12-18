import * as THREE from "three";
import { DISC_RANGE } from "./baked";
import { FLOOR_CURVES, FLOOR_LEVELS, FOG_COLOR, FOG_DENSITY, WALL_Z } from "./contracts";
import { mulberry32 } from "./random";
import { WORLD_VERTEX } from "./shaders";

export interface GlassWall {
  mesh: THREE.Mesh;
  setPower(power: number): void;
  alignRows(centerY: number): void;
}

export const BLOCK = 0.29;
// lower-left corner of one block; the floor reads it too, to reflect the wall
export const blockOrigin = { value: new THREE.Vector2(0.18, 0) };
const JOINT = 0.013;
const BEVEL = 0.16;
const TILE_BLOCKS = 2;
const TILE_PX = 192;

// each block is pressed glass: a pillowed edge around a surface of soft random ripples
function pressBlocks(anisotropy: number): THREE.DataTexture {
  const size = TILE_BLOCKS * TILE_PX;
  const height = new Float32Array(size * size);
  const body = new Float32Array(size * size);
  const shoulders = new Float32Array(size * size);
  const rand = mulberry32(68);
  for (let by = 0; by < TILE_BLOCKS; by++) {
    for (let bx = 0; bx < TILE_BLOCKS; bx++) {
      const ripples = Array.from({ length: 5 }, () => {
        const angle = rand() * Math.PI;
        const frequency = 5 + rand() * 7;
        return { x: Math.cos(angle) * frequency, y: Math.sin(angle) * frequency, phase: rand() * Math.PI * 2 };
      });
      for (let y = 0; y < TILE_PX; y++) {
        for (let x = 0; x < TILE_PX; x++) {
          const u = (x + 0.5) / TILE_PX;
          const v = (y + 0.5) / TILE_PX;
          const inset = Math.min(u, v, 1 - u, 1 - v) - JOINT / BLOCK / 2;
          const shoulder = THREE.MathUtils.clamp(inset / BEVEL, 0, 1);
          const at = (by * TILE_PX + y) * size + bx * TILE_PX + x;
          shoulders[at] = shoulder;
          let wave = 0;
          for (const r of ripples) wave += Math.sin(u * r.x + v * r.y + r.phase + 0.8 * Math.sin(v * r.x - u * r.y));
          height[at] = 0.075 * Math.sqrt(1 - (1 - shoulder) ** 2) + 0.0055 * wave * THREE.MathUtils.smoothstep(shoulder, 0, 1);
          body[at] = THREE.MathUtils.smoothstep(inset, -0.006, 0.006);
        }
      }
    }
  }
  const data = new Uint8Array(size * size * 4);
  const pack = (v: number) => Math.round(THREE.MathUtils.clamp(v * 0.5 + 0.5, 0, 1) * 255);
  const heightAt = (x: number, y: number) => height[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const at = y * size + x;
      const slopeX = ((heightAt(x + 1, y) - heightAt(x - 1, y)) * TILE_PX) / 2;
      const slopeY = ((heightAt(x, y + 1) - heightAt(x, y - 1)) * TILE_PX) / 2;
      data.set([pack(-slopeX), pack(-slopeY), Math.round(shoulders[at] * 255), Math.round(body[at] * 255)], at * 4);
    }
  }
  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = anisotropy;
  texture.needsUpdate = true;
  return texture;
}

// the floor's elliptic curves, carried on up the wall as if the floor folded: the first nine meet their
// glowing lines at the floor, the rest are further members of the family that surface higher up and arch over the cabinet
const WALL_LEVELS = [17, 27, 40, 56, 76];

const GLASS_FRAGMENT = /* glsl */ `
uniform sampler2D uTile;
uniform sampler2D uGalaxy;
uniform vec2 uOrigin;
uniform float uPower;
uniform vec3 uFogColor;
varying vec2 vUv;
varying vec3 vWorld;

vec2 hash(vec2 p) {
  return fract(sin(vec2(dot(p, vec2(41.3, 289.1)), dot(p, vec2(113.7, 71.9)))) * 43758.5);
}

// xy = which way the raised curve leans here, z = how frosted it is
vec3 relief(vec2 at) {
  vec2 p = vec2(at.x, at.y + ${(-WALL_Z - FLOOR_CURVES.offset).toFixed(3)}) * ${FLOOR_CURVES.scale.toFixed(3)};
  float F = p.y * p.y - p.x * p.x * p.x + 3.0 * p.x;
  vec2 g = vec2(3.0 - 3.0 * p.x * p.x, 2.0 * p.y);
  float steep = sqrt(dot(g, g) + 0.04);
  float lean = 0.0;
  float crest = 0.0;
  float surface = smoothstep(0.08, 0.7, at.y);
  // as fine as the floor line at the foot of the wall, then spreading into low relief
  float spread = steep * ${FLOOR_CURVES.scale.toFixed(3)} * mix(0.0085, 0.021, smoothstep(0.0, 0.55, at.y));
  float d, e;
  ${[...FLOOR_LEVELS, ...WALL_LEVELS]
    .map((b) => `d = (F - ${b.toFixed(2)}) / spread; e = exp(-d * d)${WALL_LEVELS.includes(b) ? " * surface" : ""}; lean += d * e; crest += e;`)
    .join("\n  ")}
  return vec3(g / steep * lean, min(crest, 1.0));
}

void main() {
  vec2 p = (vWorld.xy - uOrigin) / ${BLOCK.toFixed(3)};
  vec4 tile = texture2D(uTile, p / ${TILE_BLOCKS.toFixed(1)});
  vec2 lot = hash(floor(p));
  vec3 carved = relief(vWorld.xy);
  float body = tile.a * smoothstep(0.002, 0.008, vWorld.y);

  // pressed surface, low relief, and a slight tilt per block so glints travel as the view moves
  vec2 bend = tile.rg * 2.0 - 1.0;
  vec3 normal = normalize(vec3(bend * 0.5 + carved.xy * 1.15 + (lot - 0.5) * 0.09, 1.0));
  vec3 view = vWorld - cameraPosition;
  float reach = length(view);
  view /= reach;

  // behind the glass: the floor's galaxy, too diffused to read as a picture, under a glow that gathers at the cabinet
  vec2 seen = vWorld.xy + view.xy / abs(view.z) * 0.5 - normal.xy * 0.55;
  vec3 galaxy = texture2D(uGalaxy, (seen - vec2(0.1, 1.35)) / 8.0 + 0.5, 3.0).rgb * ${DISC_RANGE.toFixed(2)};
  float rise = exp(-max(seen.y, 0.0) * 0.9);
  float gather = exp(-seen.x * seen.x * 0.2 - (seen.y - 1.1) * (seen.y - 1.1) * 0.22);
  vec3 glow = vec3(0.013, 0.009, 0.050) + vec3(0.030, 0.011, 0.098) * gather + vec3(0.030, 0.006, 0.080) * rise;
  vec3 color = (glow + galaxy * 0.3 * (1.0 - 0.7 * carved.z)) * (0.72 + 0.56 * lot.x * lot.x);

  // a hollow block: the thick side walls show as a dark ring inside the face, with a lit lip around it
  float ring = smoothstep(0.10, 0.42, tile.b) * smoothstep(1.0, 0.55, tile.b);
  float lip = smoothstep(0.34, 0.06, tile.b);
  color = color * (1.0 - 0.55 * ring) + glow * lip * 1.1;

  // raised curves are frosted, so they scatter more of the light than the clear glass between them
  color += vec3(0.120, 0.058, 0.270) * carved.z * carved.z * (0.4 + 0.6 * gather);

  // light rakes up from the floor and down from the lamps; the front is glass, so it also mirrors both
  float under = max(-normal.y, 0.0) * exp(-vWorld.y * 0.75);
  float over = max(normal.y, 0.0) * smoothstep(-0.6, 3.2, vWorld.y);
  color += vec3(0.30, 0.08, 0.66) * under * 0.55 + vec3(0.24, 0.17, 0.50) * over * 0.34;
  vec3 bounce = reflect(view, normal);
  float shine = 0.05 + 0.95 * pow(1.0 - clamp(-dot(view, normal), 0.0, 1.0), 5.0);
  float lamp = exp(-pow((bounce.y - 0.66) / 0.2, 2.0)) * smoothstep(0.9, 0.2, abs(bounce.x));
  color += (vec3(0.80, 0.62, 1.50) * 2.4 * lamp + vec3(0.10, 0.03, 0.24) * smoothstep(0.1, -0.5, bounce.y)) * shine;

  color = mix(vec3(0.0045, 0.003, 0.015), color, body) * (0.4 + 0.6 * uPower);
  // the floor's light carries on up each line and gives out as the line turns to relief
  float climb = exp(-vWorld.y * 5.0);
  color += vec3(0.150, 0.030, 0.310) * carved.z * carved.z * climb * uPower;
  float fog = exp(-pow(${FOG_DENSITY.toFixed(3)} * reach, 2.0));
  gl_FragColor = vec4(mix(uFogColor, color, fog), 1.0);
}`;

export function createGlassWall(width: number, height: number, galaxy: THREE.Texture | null, anisotropy: number): GlassWall {
  const uniforms = {
    uTile: { value: pressBlocks(anisotropy) },
    uGalaxy: { value: galaxy },
    uOrigin: blockOrigin,
    uPower: { value: 0 },
    uFogColor: { value: new THREE.Color(FOG_COLOR) },
  };
  return {
    mesh: new THREE.Mesh(
      new THREE.PlaneGeometry(width, height),
      new THREE.ShaderMaterial({ vertexShader: WORLD_VERTEX, fragmentShader: GLASS_FRAGMENT, uniforms }),
    ),
    setPower(power) {
      uniforms.uPower.value = power;
    },
    alignRows(centerY) {
      blockOrigin.value.y = centerY - BLOCK / 2;
    },
  };
}
