import type * as THREE from "three";

export const NES_W = 256;
export const NES_H = 240;
export const SCREEN_ASPECT = (NES_W * 8) / 7 / NES_H;

export const TOUCH = matchMedia("(hover: none) and (pointer: coarse)").matches;

export type GameId = "racing" | "autobattler" | "chess";
export const GAMES: GameId[] = ["chess", "autobattler", "racing"];

export type ScreenState = "off" | "attract" | "select" | "launch";

export interface Cabinet {
  group: THREE.Group;
  screen: THREE.Mesh;
  screenSize: { w: number; h: number };
  marquee: THREE.Mesh;
  coinSlot: THREE.Object3D;
  joystick: THREE.Object3D;
  buttons: THREE.Object3D[];
  coinExits: THREE.Vector3[];
  setJoystick(dir: -1 | 0 | 1): void;
  pressButton(index: number): void;
  flashCoin(): void;
  update(dt: number): void;
}

export type ScreenPick = number | "resume" | "ok" | null;

export interface ScreenSystem {
  canvas: HTMLCanvasElement;
  texture: THREE.CanvasTexture;
  material: THREE.Material;
  state: ScreenState;
  setState(state: ScreenState): void;
  moveSelection(dir: -1 | 1): void;
  getSelected(): GameId;
  select(index: number): void;
  setResumeFocus(on: boolean): void;
  isResumeFocused(): boolean;
  pick(uv: THREE.Vector2): ScreenPick;
  setPower(p: number): void;
  setError(on: boolean): void;
  setGlitch(level: number): void;
  update(dt: number): void;
  averageColor(target: THREE.Color): THREE.Color;
}

export interface Environment {
  render(dt: number): void;
  resize(w: number, h: number): void;
  setScreenLight(color: THREE.Color, intensity: number): void;
  setMarqueeLight(intensity: number): void;
}
