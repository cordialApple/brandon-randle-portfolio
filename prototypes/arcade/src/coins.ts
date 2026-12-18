import * as THREE from "three";

const MAX = 160;
const R = 0.013;
const T = 0.0032;
const GRAVITY = 9.8;

type Coin = { p: THREE.Vector3; v: THREE.Vector3; rot: THREE.Euler; spin: THREE.Vector3; rest: boolean };

export function createCoinShower(scene: THREE.Scene) {
  const geo = new THREE.CylinderGeometry(R, R, T, 20);
  const mat = new THREE.MeshStandardMaterial({ color: 0xf8c030, emissive: 0xc88a10, emissiveIntensity: 0.55, metalness: 0.3, roughness: 0.3 });
  const mesh = new THREE.InstancedMesh(geo, mat, MAX);
  mesh.count = 0;
  mesh.frustumCulled = false;
  scene.add(mesh);

  const coins: Coin[] = [];
  const queue: THREE.Vector3[] = [];
  let emitT = 0;
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const one = new THREE.Vector3(1, 1, 1);

  function spawn(at: THREE.Vector3, up: number, out: number) {
    if (coins.length >= MAX) coins.shift();
    coins.push({
      p: at.clone(),
      v: new THREE.Vector3((Math.random() - 0.5) * 0.5, up * (0.8 + Math.random() * 0.4), out * (0.6 + Math.random() * 0.8)),
      rot: new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6),
      spin: new THREE.Vector3((Math.random() - 0.5) * 30, (Math.random() - 0.5) * 20, (Math.random() - 0.5) * 30),
      rest: false,
    });
  }

  return {
    drop(at: THREE.Vector3) {
      spawn(at, 1.7, 0.8);
    },
    jackpot(exits: THREE.Vector3[], count: number) {
      for (let i = 0; i < count; i++) queue.push(exits[i % exits.length]);
    },
    clear() {
      coins.length = 0;
      queue.length = 0;
    },
    update(dt: number) {
      emitT -= dt;
      while (queue.length && emitT <= 0) {
        spawn(queue.shift()!, 0.5, 1.4);
        emitT += 0.035;
      }
      if (!queue.length) emitT = Math.max(emitT, 0);
      for (const c of coins) {
        if (c.rest) continue;
        c.v.y -= GRAVITY * dt;
        c.p.addScaledVector(c.v, dt);
        c.rot.x += c.spin.x * dt;
        c.rot.y += c.spin.y * dt;
        c.rot.z += c.spin.z * dt;
        if (c.p.y < T / 2) {
          c.p.y = T / 2;
          c.v.y *= -0.35;
          c.v.x *= 0.6;
          c.v.z *= 0.6;
          c.spin.multiplyScalar(0.5);
          if (Math.abs(c.v.y) < 0.15) {
            c.rest = true;
            c.rot.set(0, c.rot.y, 0);
          }
        }
      }
      coins.forEach((c, i) => mesh.setMatrixAt(i, m.compose(c.p, q.setFromEuler(c.rot), one)));
      mesh.count = coins.length;
      mesh.visible = coins.length > 0;
      if (mesh.visible) mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
