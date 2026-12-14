import * as THREE from "three";
import { RectAreaLightUniformsLib } from "three/examples/jsm/lights/RectAreaLightUniformsLib.js";
import {
  BloomEffect,
  EffectComposer,
  EffectPass,
  NoiseEffect,
  RenderPass,
  ToneMappingEffect,
  ToneMappingMode,
  VignetteEffect,
} from "postprocessing";
import type { Cabinet, Environment } from "./contracts";
import { mulberry32 } from "./random";

const EXPOSURE = 0.7;
const FOG_COLOR = "#0A0B16";
const FOG_DENSITY = 0.18;
const HEMI_INTENSITY = 0.02;
const SCREEN_LIGHT_MAX = 12;
const SCREEN_LIGHT_GAIN = 20;
const LIGHT_RESPONSE = 8;
const COIN_INTENSITY = 0.03;
const DUST_COUNT = 300;
const DUST_LENGTH = 1.8;
const MAX_PIXEL_RATIO = 2;
const FLOOR_SIZE = 24;
const FLOOR_TILE_METERS = 2.5;

const targetPixelRatio = () => Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO);
const msaaSamples = (pixelRatio: number) => (pixelRatio >= 2 ? 0 : 4);

function makeCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2d canvas unavailable");
  return [canvas, ctx];
}

function tilingFbm(size: number, baseCells: number, octaves: number, rand: () => number): Float32Array {
  const out = new Float32Array(size * size);
  let amp = 1;
  let total = 0;
  for (let o = 0; o < octaves; o++) {
    const cells = baseCells << o;
    const lattice = new Float32Array(cells * cells);
    for (let i = 0; i < lattice.length; i++) lattice[i] = rand();
    const step = cells / size;
    for (let y = 0; y < size; y++) {
      const fy = y * step;
      const y0 = Math.floor(fy);
      const ty = fy - y0;
      const sy = ty * ty * (3 - 2 * ty);
      const r0 = y0 * cells;
      const r1 = ((y0 + 1) % cells) * cells;
      for (let x = 0; x < size; x++) {
        const fx = x * step;
        const x0 = Math.floor(fx);
        const tx = fx - x0;
        const sx = tx * tx * (3 - 2 * tx);
        const x1 = (x0 + 1) % cells;
        const a = lattice[r0 + x0] + (lattice[r0 + x1] - lattice[r0 + x0]) * sx;
        const b = lattice[r1 + x0] + (lattice[r1 + x1] - lattice[r1 + x0]) * sx;
        out[y * size + x] += (a + (b - a) * sy) * amp;
      }
    }
    total += amp;
    amp *= 0.5;
  }
  for (let i = 0; i < out.length; i++) out[i] /= total;
  return out;
}

function smoothstep(e0: number, e1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

function makeConcreteTextures(anisotropy: number): { map: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture } {
  const size = 512;
  const rand = mulberry32(1337);
  const blotch = tilingFbm(size, 4, 5, rand);
  const detail = tilingFbm(size, 24, 3, rand);
  const [colorCanvas, colorCtx] = makeCanvas(size);
  const [roughCanvas, roughCtx] = makeCanvas(size);
  const colorData = colorCtx.createImageData(size, size);
  const roughData = roughCtx.createImageData(size, size);

  for (let i = 0; i < size * size; i++) {
    const n1 = blotch[i];
    const n2 = detail[i];
    const grain = rand() - 0.5;
    const worn = smoothstep(0.55, 0.72, n1);
    const stain = smoothstep(0.38, 0.22, n1);
    let v = 0.78 + 0.45 * (n1 - 0.5) + 0.2 * (n2 - 0.5) + 0.1 * grain + 0.06 * worn - 0.18 * stain;
    let rough = 0.9 + 0.12 * (n2 - 0.5) + 0.05 * grain - 0.28 * worn + 0.05 * stain;
    const fleck = rand();
    if (fleck < 0.004) v *= 1.3;
    else if (fleck < 0.008) {
      v *= 0.55;
      rough = 1;
    }
    const o = i * 4;
    colorData.data[o] = Math.min(255, 100 * v);
    colorData.data[o + 1] = Math.min(255, 106 * v);
    colorData.data[o + 2] = Math.min(255, 126 * v);
    colorData.data[o + 3] = 255;
    const r = Math.min(255, Math.max(0, rough * 255));
    roughData.data[o] = roughData.data[o + 1] = roughData.data[o + 2] = r;
    roughData.data[o + 3] = 255;
  }
  colorCtx.putImageData(colorData, 0, 0);
  roughCtx.putImageData(roughData, 0, 0);

  colorCtx.fillStyle = "rgba(8, 9, 14, 0.55)";
  colorCtx.fillRect(0, 0, size, 2);
  colorCtx.fillRect(0, 0, 2, size);
  roughCtx.fillStyle = "rgba(255, 255, 255, 0.8)";
  roughCtx.fillRect(0, 0, size, 2);
  roughCtx.fillRect(0, 0, 2, size);

  for (let c = 0; c < 5; c++) {
    const pts: [number, number][] = [];
    let x = rand() * size;
    let y = rand() * size;
    let angle = rand() * Math.PI * 2;
    const segments = 18 + Math.floor(rand() * 30);
    for (let s = 0; s < segments; s++) {
      pts.push([x, y]);
      angle += (rand() - 0.5) * 0.9;
      const len = 3 + rand() * 7;
      x += Math.cos(angle) * len;
      y += Math.sin(angle) * len;
    }
    const width = 0.6 + rand() * 1.1;
    for (let ox = -size; ox <= size; ox += size) {
      for (let oy = -size; oy <= size; oy += size) {
        for (const [ctx, style] of [
          [colorCtx, "rgba(6, 7, 11, 0.6)"],
          [roughCtx, "rgba(255, 255, 255, 0.7)"],
        ] as const) {
          ctx.strokeStyle = style;
          ctx.lineWidth = width;
          ctx.beginPath();
          pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px + ox, py + oy) : ctx.lineTo(px + ox, py + oy)));
          ctx.stroke();
        }
      }
    }
  }

  const repeat = FLOOR_SIZE / FLOOR_TILE_METERS;
  const setup = (tex: THREE.CanvasTexture, srgb: boolean) => {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat, repeat);
    tex.anisotropy = anisotropy;
    tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    return tex;
  };
  return {
    map: setup(new THREE.CanvasTexture(colorCanvas), true),
    roughnessMap: setup(new THREE.CanvasTexture(roughCanvas), false),
  };
}

function makeContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size);
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, size, size);
  const blob = (sx: number, sy: number, inner: number, alpha: number) => {
    ctx.save();
    ctx.translate(size / 2, size / 2);
    ctx.scale(sx, sy);
    const g = ctx.createRadialGradient(0, 0, inner, 0, 0, size / 2);
    g.addColorStop(0, `rgba(255,255,255,${alpha})`);
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, size / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  blob(1, 1, 0, 0.55);
  blob(0.62, 0.66, size * 0.18, 0.9);
  return new THREE.CanvasTexture(canvas);
}

const dustVertex = /* glsl */ `
attribute vec4 aSeed;
uniform float uTime;
uniform float uLength;
uniform float uScale;
uniform float uSize;
uniform float uFogDensity;
uniform float uIntensity;
varying float vAlpha;
void main() {
  float t = aSeed.x;
  float z = 0.04 + t * uLength;
  float span = 0.14 + 0.5 * t;
  float a = aSeed.z * 6.2831853;
  float r = sqrt(aSeed.y);
  float rise = fract(aSeed.w + uTime * (0.006 + 0.012 * aSeed.y));
  vec3 p = vec3(
    cos(a) * r * span * 1.25 + sin(uTime * 0.21 + aSeed.z * 31.0) * 0.035,
    (rise * 2.0 - 1.0) * span,
    z + sin(uTime * 0.17 + aSeed.y * 27.0) * 0.04
  );
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float depth = -mv.z;
  gl_PointSize = max(1.5, uSize * (0.6 + 0.8 * aSeed.z) * uScale / depth);
  float wrapFade = smoothstep(0.0, 0.12, rise) * smoothstep(1.0, 0.88, rise);
  float falloff = 1.0 / (1.0 + 2.2 * z * z);
  float edge = 1.0 - 0.7 * r * r;
  float twinkle = 0.65 + 0.35 * sin(uTime * 0.9 + aSeed.w * 53.0);
  float fog = exp(-pow(uFogDensity * depth, 2.0));
  vAlpha = uIntensity * wrapFade * falloff * edge * twinkle * fog;
}`;

const dustFragment = /* glsl */ `
uniform vec3 uColor;
varying float vAlpha;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float soft = smoothstep(0.5, 0.0, d);
  gl_FragColor = vec4(uColor, soft * soft * vAlpha);
}`;

function makeDust(): { points: THREE.Points; uniforms: Record<string, THREE.IUniform> } {
  const rand = mulberry32(4242);
  const seeds = new Float32Array(DUST_COUNT * 4);
  for (let i = 0; i < seeds.length; i++) seeds[i] = rand();
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(DUST_COUNT * 3), 3));
  geometry.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 4));
  const uniforms: Record<string, THREE.IUniform> = {
    uTime: { value: 0 },
    uLength: { value: DUST_LENGTH },
    uScale: { value: 450 },
    uSize: { value: 0.009 },
    uFogDensity: { value: FOG_DENSITY },
    uIntensity: { value: 0 },
    uColor: { value: new THREE.Color() },
  };
  const material = new THREE.ShaderMaterial({
    vertexShader: dustVertex,
    fragmentShader: dustFragment,
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  points.renderOrder = 2;
  return { points, uniforms };
}

function makeNeighbor(side: -1 | 1, body: THREE.Material, glass: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.66, 1.8, 0.8), body);
  box.position.y = 0.9;
  g.add(box);
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.4), glass);
  pane.position.set(0, 1.35, 0.401);
  pane.rotation.x = -0.21;
  g.add(pane);
  g.position.set(side * 1.5, 0, -0.2);
  g.rotation.y = -side * 0.2;
  return g;
}

function localTransform(group: THREE.Object3D, obj: THREE.Object3D) {
  const m = new THREE.Matrix4().copy(group.matrixWorld).invert().multiply(obj.matrixWorld);
  const position = new THREE.Vector3();
  const quaternion = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  m.decompose(position, quaternion, scale);
  return { matrix: m, position, quaternion };
}

export function createEnvironment(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  cabinet: Cabinet,
): Environment {
  RectAreaLightUniformsLib.init();

  renderer.toneMapping = THREE.NoToneMapping;
  renderer.toneMappingExposure = EXPOSURE;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setPixelRatio(targetPixelRatio());

  const fogColor = new THREE.Color(FOG_COLOR);
  scene.fog = new THREE.FogExp2(fogColor, FOG_DENSITY);
  scene.background = fogColor;

  scene.add(new THREE.HemisphereLight("#2B2F6E", "#050508", HEMI_INTENSITY));

  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const concrete = makeConcreteTextures(anisotropy);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(FLOOR_SIZE, FLOOR_SIZE),
    new THREE.MeshStandardMaterial({
      map: concrete.map,
      roughnessMap: concrete.roughnessMap,
      roughness: 1,
      metalness: 0,
    }),
  );
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  const wall = new THREE.Mesh(
    new THREE.PlaneGeometry(FLOOR_SIZE, 6),
    new THREE.MeshStandardMaterial({ color: "#12141D", roughness: 0.95, metalness: 0 }),
  );
  wall.position.set(0, 3, -2.4);
  scene.add(wall);

  const neighborBody = new THREE.MeshStandardMaterial({ color: "#0B0C12", roughness: 0.6, metalness: 0 });
  const neighborGlass = new THREE.MeshStandardMaterial({ color: "#040406", roughness: 0.12, metalness: 0 });
  scene.add(makeNeighbor(-1, neighborBody, neighborGlass), makeNeighbor(1, neighborBody, neighborGlass));

  const group = cabinet.group;
  group.updateWorldMatrix(true, true);

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 1.6),
    new THREE.MeshBasicMaterial({
      color: 0x000000,
      alphaMap: makeContactShadowTexture(),
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.002;
  shadow.renderOrder = 1;
  group.add(shadow);

  const screenXform = localTransform(group, cabinet.screen);
  const screenFrame = new THREE.Object3D();
  screenFrame.position.copy(screenXform.position);
  screenFrame.quaternion.copy(screenXform.quaternion);
  group.add(screenFrame);

  const screenLight = new THREE.RectAreaLight(0x000000, 0, cabinet.screenSize.w, cabinet.screenSize.h);
  screenLight.position.z = 0.01;
  screenLight.rotation.y = Math.PI;
  screenFrame.add(screenLight);

  const dust = makeDust();
  screenFrame.add(dust.points);

  const marqueeBox = new THREE.Box3();
  cabinet.marquee.geometry.computeBoundingBox();
  if (cabinet.marquee.geometry.boundingBox) {
    marqueeBox.copy(cabinet.marquee.geometry.boundingBox).applyMatrix4(localTransform(group, cabinet.marquee).matrix);
  }
  const marqueeSize = marqueeBox.getSize(new THREE.Vector3());
  const marqueeCenter = marqueeBox.getCenter(new THREE.Vector3());
  const marqueeLight = new THREE.RectAreaLight("#F2DCFF", 0, Math.max(0.2, marqueeSize.x * 0.85), 0.06);
  marqueeLight.position.set(marqueeCenter.x, marqueeBox.min.y - 0.015, marqueeBox.max.z - 0.05);
  group.add(marqueeLight);
  group.updateWorldMatrix(false, true);
  marqueeLight.lookAt(
    group.localToWorld(new THREE.Vector3(marqueeCenter.x, marqueeBox.min.y - 1, marqueeBox.max.z + 0.3)),
  );

  const coinLight = new THREE.PointLight("#FF2A1C", COIN_INTENSITY, 0.6, 2);
  const coinPos = localTransform(group, cabinet.coinSlot).position;
  coinLight.position.set(coinPos.x, coinPos.y, coinPos.z + 0.12);
  group.add(coinLight);

  const composer = new EffectComposer(renderer, {
    frameBufferType: THREE.HalfFloatType,
    multisampling: msaaSamples(renderer.getPixelRatio()),
  });
  composer.addPass(new RenderPass(scene, camera));

  const bloom = new BloomEffect({
    mipmapBlur: true,
    luminanceThreshold: 1.0,
    luminanceSmoothing: 0.2,
    intensity: 1.0,
    radius: 0.85,
    levels: 8,
  });
  const vignette = new VignetteEffect({ offset: 0.32, darkness: 0.5 });
  const noise = new NoiseEffect({ premultiply: true });
  noise.blendMode.opacity.value = 0.04;
  const toneMapping = new ToneMappingEffect({ mode: ToneMappingMode.AGX });
  composer.addPass(new EffectPass(camera, bloom, vignette, noise, toneMapping));

  const targetColor = new THREE.Color(0x000000);
  let targetScreen = 0;
  let targetMarquee = 0;
  let screenIntensity = 0;
  let marqueeIntensity = 0;
  let time = 0;
  const dustColor = dust.uniforms.uColor.value as THREE.Color;

  const updateDustScale = () => {
    dust.uniforms.uScale.value = renderer.getDrawingBufferSize(new THREE.Vector2()).y * 0.5;
  };
  updateDustScale();

  return {
    render(dt: number) {
      time += dt;
      const k = 1 - Math.exp(-dt * LIGHT_RESPONSE);
      screenLight.color.lerp(targetColor, k);
      screenIntensity += (targetScreen - screenIntensity) * k;
      marqueeIntensity += (targetMarquee - marqueeIntensity) * k;
      screenLight.intensity = screenIntensity * SCREEN_LIGHT_GAIN;
      marqueeLight.intensity = marqueeIntensity;
      coinLight.intensity = COIN_INTENSITY * (0.88 + 0.12 * Math.sin(time * 2.1));

      dustColor.copy(screenLight.color);
      dust.uniforms.uIntensity.value = Math.min(1.2, screenIntensity / 6);
      dust.uniforms.uTime.value = time;

      composer.render(dt);
    },

    resize(w: number, h: number) {
      const pr = targetPixelRatio();
      if (renderer.getPixelRatio() !== pr) renderer.setPixelRatio(pr);
      const samples = msaaSamples(pr);
      if (composer.multisampling !== samples) composer.multisampling = samples;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      composer.setSize(w, h);
      updateDustScale();
    },

    setScreenLight(color: THREE.Color, intensity: number) {
      targetColor.copy(color);
      targetScreen = THREE.MathUtils.clamp(intensity, 0, SCREEN_LIGHT_MAX);
    },

    setMarqueeLight(intensity: number) {
      targetMarquee = Math.max(0, intensity);
    },
  };
}
