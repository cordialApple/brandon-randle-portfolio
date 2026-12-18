import * as THREE from "three";

export const DISC = 13;
export const TWIST = 2.3;
export const DISC_RANGE = 1.6;
export const REFLECTION_RANGE = 8;

// what PMREMGenerator produces: a 256px cube with mips down to 8px, each blurred for a rougher surface
export const CUBE_SIZE = 256;
export const CUBE_LEVELS = 6;

async function fetchBitmap(name: string): Promise<ImageBitmap> {
  const response = await fetch(`/arcade/${name}`);
  if (!response.ok) throw new Error(`${name}: ${response.status}`);
  return createImageBitmap(await response.blob(), { colorSpaceConversion: "none", premultiplyAlpha: "none" });
}

// stored as an sRGB image over a fixed range, bottom row first once decoded; three expects linear half floats
async function loadReflections(): Promise<THREE.Texture> {
  const bitmap = await fetchBitmap("reflections.webp");
  const { width, height } = bitmap;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();
  const pixels = ctx.getImageData(0, 0, width, height).data;
  const linear = Uint16Array.from({ length: 256 }, (_, v) => THREE.DataUtils.toHalfFloat(new THREE.Color().setRGB(v / 255, 0, 0, THREE.SRGBColorSpace).r * REFLECTION_RANGE));
  const one = THREE.DataUtils.toHalfFloat(1);

  const square = (face: number, size: number, row: number, step: number) => {
    const half = new Uint16Array(size * size * 4);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const from = ((height - 1 - row - y * step) * width + face * size * step + x * step) * 4;
        const to = (y * size + x) * 4;
        for (let c = 0; c < 3; c++) half[to + c] = linear[pixels[from + c]];
        half[to + 3] = one;
      }
    }
    return new THREE.DataTexture(half, size, size, THREE.RGBAFormat, THREE.HalfFloatType);
  };
  const faces = (size: number, row: number, step = 1) => Array.from({ length: 6 }, (_, face) => square(face, size, row, step));

  const levels: THREE.DataTexture[][] = [];
  let row = 0;
  for (let lod = 0; lod < CUBE_LEVELS; lod++) {
    const size = CUBE_SIZE >> lod;
    levels.push(faces(size, row));
    row += size;
  }
  // three derives the roughest mip from mipmaps.length - 1, which counts the base level for its own cubes
  // but not for uploaded ones; a spare last mip makes the two agree
  levels.push(faces(CUBE_SIZE >> CUBE_LEVELS, row - (CUBE_SIZE >> (CUBE_LEVELS - 1)), 2));

  const cube = new THREE.CubeTexture(levels[0]);
  cube.mipmaps = levels.slice(1).map((image) => ({ image })) as unknown as typeof cube.mipmaps;
  cube.format = THREE.RGBAFormat;
  cube.type = THREE.HalfFloatType;
  cube.colorSpace = THREE.LinearSRGBColorSpace;
  cube.minFilter = THREE.LinearMipmapLinearFilter;
  cube.magFilter = THREE.LinearFilter;
  cube.generateMipmaps = false;
  cube.needsUpdate = true;
  return Object.assign(cube, { isPMREMTexture: true });
}

async function loadGalaxy(): Promise<THREE.Texture> {
  const texture = await new THREE.TextureLoader().loadAsync("/arcade/galaxy.webp");
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export interface Baked {
  reflections: THREE.Texture | null;
  galaxy: THREE.Texture | null;
}

export async function loadBaked(): Promise<Baked> {
  const [reflections, galaxy] = await Promise.all([loadReflections().catch(() => null), loadGalaxy().catch(() => null)]);
  return { reflections, galaxy };
}
