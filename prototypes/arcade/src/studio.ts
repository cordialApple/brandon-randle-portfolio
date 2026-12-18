import * as THREE from "three";
import { TOUCH, type Cabinet } from "./contracts";

export interface Studio {
  setLevel(level: number): void;
  update(): void;
  unifyMaterials(): void;
}

const litMaterials = (o: THREE.Object3D): THREE.MeshStandardMaterial[] =>
  o instanceof THREE.Mesh ? [o.material].flat().filter((m) => m instanceof THREE.MeshStandardMaterial) : [];

export function lightCabinet(renderer: THREE.WebGLRenderer, scene: THREE.Scene, cabinet: Cabinet, envMap: THREE.Texture | null): Studio {
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const shiny = new Set<THREE.Material>();
  cabinet.group.traverse((o) => {
    const lit = litMaterials(o);
    if (!lit.length) return;
    lit.forEach((m) => shiny.add(m));
    o.castShadow = o.receiveShadow = true;
  });

  const lamp = new THREE.SpotLight("#E4DBFF", 0, 4.5, 0.3, 0.7, 1.6);
  lamp.position.set(-1.5, 2.6, 1.1);
  lamp.target.position.set(0, 1.0, 0.25);
  lamp.castShadow = true;
  lamp.shadow.mapSize.setScalar(TOUCH ? 1024 : 2048);
  lamp.shadow.camera.near = 0.8;
  lamp.shadow.camera.far = 3.6;
  lamp.shadow.bias = -0.0006;
  lamp.shadow.normalBias = 0.004;
  lamp.shadow.radius = 3;

  const rim = new THREE.SpotLight("#B592FF", 0, 5, 0.55, 0.9, 1.4);
  rim.position.set(2.6, 1.9, 1.3);
  rim.target.position.set(0.33, 0.95, -0.05);
  scene.add(lamp, lamp.target, rim, rim.target);

  // the shadow only changes when the stick or a button does
  lamp.shadow.autoUpdate = false;
  lamp.shadow.needsUpdate = true;
  let pose = NaN;

  return {
    setLevel(level) {
      lamp.intensity = 24 * level;
      rim.intensity = 20 * level;
    },
    update() {
      const now = cabinet.buttons.reduce((sum, b, i) => sum + b.position.y * (i + 2), cabinet.joystick.rotation.z);
      if (Math.abs(now - pose) < 1e-5) return;
      pose = now;
      lamp.shadow.needsUpdate = true;
    },
    // three compiles one large program per combination of maps, so give every lit material the same set
    unifyMaterials() {
      const white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
      white.needsUpdate = true;
      scene.traverse((o) => {
        for (const m of litMaterials(o)) {
          m.map ??= white;
          m.roughnessMap ??= white;
          m.emissiveMap ??= white;
          m.envMap = envMap;
          m.envMapIntensity = shiny.has(m) ? 1 : 0;
        }
      });
    },
  };
}
