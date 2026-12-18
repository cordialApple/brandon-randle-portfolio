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
import { FOG_COLOR, FOG_DENSITY, TOUCH, type Cabinet, type Environment } from "./contracts";
import { mulberry32 } from "./random";
import { lightCabinet } from "./studio";

const EXPOSURE = 0.7;
const HEMI_INTENSITY = 0.02;
const SCREEN_LIGHT_MAX = 12;
const SCREEN_LIGHT_GAIN = 10;
const LIGHT_RESPONSE = 8;
const COIN_INTENSITY = 0.03;
const DUST_COUNT = 300;
const DUST_LENGTH = 1.8;
const MAX_PIXEL_RATIO = TOUCH ? 1.5 : 2;
const FLOOR_SIZE = 24;

// frame time follows the number of pixels shaded, so cap the total instead of only the ratio
const PIXEL_BUDGET = 2.6e6;
const SLOW_FRAME_MS = 21;
const FRAMES_PER_CHECK = 40;
const QUALITY_STEP = 0.84;
const MIN_QUALITY = 0.58;

function targetPixelRatio(quality: number): number {
  const budget = Math.sqrt(PIXEL_BUDGET / (window.innerWidth * window.innerHeight));
  return Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO, Math.max(budget, 1)) * quality;
}
const msaaSamples = (pixelRatio: number) => (pixelRatio >= 1.75 ? 0 : TOUCH || pixelRatio > 1.2 ? 2 : 4);

function makeContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2d canvas unavailable");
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
  vAlpha = uIntensity * wrapFade * falloff * edge * twinkle * fog * smoothstep(0.15, 0.6, depth);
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
  reflections: THREE.Texture | null,
): Environment {
  RectAreaLightUniformsLib.init();

  renderer.toneMapping = THREE.NoToneMapping;
  renderer.toneMappingExposure = EXPOSURE;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  let quality = 1;
  renderer.setPixelRatio(targetPixelRatio(quality));

  const fogColor = new THREE.Color(FOG_COLOR);
  scene.fog = new THREE.FogExp2(fogColor, FOG_DENSITY);
  scene.background = fogColor;

  scene.add(new THREE.HemisphereLight("#2B2F6E", "#050508", HEMI_INTENSITY));

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(FLOOR_SIZE, FLOOR_SIZE),
    new THREE.MeshStandardMaterial({ color: 0x151026, roughness: 0.55, metalness: 0 }),
  );
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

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

  const studio = lightCabinet(renderer, scene, cabinet, reflections);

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
    levels: TOUCH ? 6 : 8,
  });
  const vignette = new VignetteEffect({ offset: 0.32, darkness: 0.28 });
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

  let onScale: (drawingHeight: number) => void = () => {};
  function applySize(w: number, h: number) {
    const pr = targetPixelRatio(quality);
    if (renderer.getPixelRatio() !== pr) renderer.setPixelRatio(pr);
    const samples = msaaSamples(pr);
    if (composer.multisampling !== samples) composer.multisampling = samples;
    composer.setSize(w, h);
    const drawingHeight = renderer.domElement.height;
    dust.uniforms.uScale.value = drawingHeight * 0.5;
    onScale(drawingHeight);
  }

  const frames: number[] = [];
  let lastFrame = 0;
  let before = Infinity;
  let governed = true;
  // step the resolution down while frames stay slow, and undo the step if it did not help
  function govern(moving: boolean) {
    const now = performance.now();
    const gap = now - lastFrame;
    lastFrame = now;
    // changing resolution mid-move shows as a stutter, so wait until the camera rests
    if (moving) {
      frames.length = 0;
      return;
    }
    if (!governed || gap > 250) return;
    frames.push(gap);
    if (frames.length < FRAMES_PER_CHECK) return;
    const median = frames.sort((a, b) => a - b)[FRAMES_PER_CHECK >> 1];
    frames.length = 0;
    if (median > before * 0.93) {
      quality /= QUALITY_STEP;
      governed = false;
    } else if (median <= SLOW_FRAME_MS || quality * QUALITY_STEP < MIN_QUALITY) {
      before = Infinity;
      return;
    } else {
      before = median;
      quality *= QUALITY_STEP;
    }
    applySize(window.innerWidth, window.innerHeight);
  }

  return {
    async prepare(scaled) {
      onScale = scaled;
      studio.unifyMaterials();
      renderer.debug.checkShaderErrors = import.meta.env.DEV;
      // programs are keyed by output format: the scene renders into the composer's linear buffer
      renderer.setRenderTarget(composer.inputBuffer);
      const compiled = renderer.compileAsync(scene, camera);
      renderer.setRenderTarget(null);
      await compiled;
    },
    render(dt: number, moving: boolean) {
      govern(moving);
      studio.update();
      time += dt;
      const k = 1 - Math.exp(-dt * LIGHT_RESPONSE);
      screenLight.color.lerp(targetColor, k);
      screenIntensity += (targetScreen - screenIntensity) * k;
      marqueeIntensity += (targetMarquee - marqueeIntensity) * k;
      screenLight.intensity = screenIntensity * SCREEN_LIGHT_GAIN;
      marqueeLight.intensity = marqueeIntensity;
      studio.setLevel(marqueeIntensity / 4);
      coinLight.intensity = COIN_INTENSITY * (0.88 + 0.12 * Math.sin(time * 2.1));

      dustColor.copy(screenLight.color);
      dust.uniforms.uIntensity.value = Math.min(1.2, screenIntensity / 6);
      dust.uniforms.uTime.value = time;

      composer.render(dt);
    },

    resize(w: number, h: number) {
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      applySize(w, h);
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
