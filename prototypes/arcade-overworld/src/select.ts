import * as THREE from "three";
import { PAL, drawArt, makeCanvas, px } from "./palette";
import { drawText, textWidth } from "./font";
import { pixelTexture } from "./world";

export const SEL_W = 256;
export const SEL_H = 192;

export interface Game {
  id: "racing" | "autobattler" | "chess";
  title: string;
  blurb: string;
}

export const GAMES: Game[] = [
  { id: "racing", title: "GRAND PRIX 68", blurb: "Formula SAE telemetry, raced." },
  { id: "autobattler", title: "FULL STACK TACTICS", blurb: "Draft, position, auto-battle." },
  { id: "chess", title: "CHECKMATE", blurb: "Gray and violet. Your move." },
];

const NES = {
  sky: "#3CBCFC",
  grass: "#58D854",
  road: "#7C7C7C",
  roadLite: "#BCBCBC",
  edge: "#4428BC",
  white: "#FCFCFC",
  gold: "#F8B800",
  black: "#000000",
  ridge: "#008888",
};

type Ctx = CanvasRenderingContext2D;

function coverRacing(ctx: Ctx, x: number, y: number, s: number): void {
  const w = 72;
  px(ctx, NES.sky, x, y, w, 30);
  px(ctx, NES.white, x + 8, y + 6, 10, 2);
  px(ctx, NES.white, x + 10, y + 5, 5, 1);
  px(ctx, NES.white, x + 48, y + 10, 12, 2);
  for (let i = 0; i < w; i++) {
    const hgt = 3 + Math.round(3 * Math.abs(Math.sin(i * 0.17)) + 2 * Math.abs(Math.sin(i * 0.05)));
    px(ctx, NES.ridge, x + i, y + 30 - hgt, 1, hgt);
  }
  px(ctx, NES.grass, x, y + 30, w, 42);
  const roadX = x + 36;
  for (let r = 0; r < 42; r++) {
    const half = 3 + Math.round(r * 0.78);
    px(ctx, NES.edge, roadX - half - 2, y + 30 + r, half * 2 + 4, 1);
    px(ctx, NES.road, roadX - half, y + 30 + r, half * 2, 1);
    if (Math.floor((r + s * 8) / 3) % 2 === 0) px(ctx, NES.white, roadX, y + 30 + r, 1, 1);
  }
  const cx = x + 28;
  const cy = y + 54;
  const car = [
    "..kkk......kkk..",
    "..kkkbbbbbbkkk..",
    "...bbwwwwwwbb...",
    "kk.bwbbggbbwb.kk",
    "kkbbbbggggbbbbkk",
    "kkbwwwwwwwwwwbkk",
    "kkbbbbbbbbbbbbkk",
    "kk..gggggggg..kk",
  ];
  drawArt(ctx, car, { k: NES.black, b: NES.edge, w: NES.white, g: NES.gold }, cx, cy);
  drawText(ctx, "68", cx + 3, cy - 9, NES.white, 1, NES.black);
}

function hexOutline(ctx: Ctx, cx: number, cy: number, color: string): void {
  const spans = [
    [-1, 1],
    [-3, -2, 2, 3],
    [-4, 4],
    [-4, 4],
    [-3, -2, 2, 3],
    [-1, 1],
  ];
  spans.forEach((xs, i) => xs.forEach((dx) => px(ctx, color, cx + dx, cy - 3 + i)));
  px(ctx, color, cx - 1, cy - 4, 3, 1);
  px(ctx, color, cx - 1, cy + 3, 3, 1);
}

function coverTactics(ctx: Ctx, x: number, y: number, s: number): void {
  px(ctx, PAL.sh3, x, y, 72, 72);
  px(ctx, PAL.floor, x, y + 18, 72, 54);
  for (let i = 0; i < 72; i += 2) px(ctx, PAL.mid3, x + i, y + 18, 1, 1);
  px(ctx, PAL.pillar, x + 2, y + 2, 6, 18);
  px(ctx, PAL.pillar, x + 64, y + 2, 6, 18);
  px(ctx, PAL.red, x + 3, y, 4, 2);
  px(ctx, PAL.red, x + 65, y, 4, 2);
  px(ctx, PAL.redHot, x + 4, y - 1 + (s % 2), 2, 1);
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 7; c++) {
      const hx = x + 8 + c * 9 + (r % 2 ? 4 : 0);
      const hy = y + 28 + r * 9;
      if (hx > x + 66) continue;
      hexOutline(ctx, hx, hy, r === 2 && c === 3 ? PAL.white : PAL.cyanDeep);
    }
  }
  const unit = (ux: number, uy: number, body: string) => {
    px(ctx, PAL.sh3, ux - 2, uy - 6, 5, 7);
    px(ctx, body, ux - 1, uy - 5, 3, 5);
    px(ctx, "#21C425", ux - 2, uy - 9, 5, 1);
  };
  unit(x + 35, y + 47, PAL.lav);
  unit(x + 21, y + 38, PAL.hi);
  unit(x + 49, y + 38, PAL.hi);
  px(ctx, PAL.cyan, x + 4, y + 22, 2, 6);
  px(ctx, PAL.cyan, x + 7, y + 24, 2, 4);
  px(ctx, PAL.violet2, x + 64, y + 20, 3, 8);
  px(ctx, PAL.violet, x + 67, y + 23, 2, 5);
}

function coverChess(ctx: Ctx, x: number, y: number, s: number): void {
  px(ctx, PAL.sh3, x, y, 72, 72);
  for (let r = 0; r < 8; r++)
    for (let c = 0; c < 8; c++) px(ctx, (r + c) % 2 ? "#8A7EC8" : "#A4A4A4", x + 4 + c * 8, y + 4 + r * 8, 8, 8);
  px(ctx, "#B8C77E", x + 4 + 4 * 8, y + 4 + 3 * 8, 8, 8);
  px(ctx, "#B8C77E", x + 4 + 4 * 8, y + 4 + 5 * 8, 8, 8);
  const king = [
    "....kk....",
    "...kwwk...",
    "....kk....",
    "..kkwwkk..",
    ".kwwwwwwk.",
    ".kwwwwwwk.",
    "..kwwwwk..",
    "...kwwk...",
    "...kwwk...",
    "..kwwwwk..",
    ".kwwwwwwk.",
    ".kkkkkkkk.",
  ];
  drawArt(ctx, king, { k: "#2E2B3A", w: "#F4F0E8" }, x + 31, y + 30 + (s % 2));
  px(ctx, "#8BC35C", x + 40, y + 26, 5, 5);
  px(ctx, "#FCFCFC", x + 42, y + 27, 1, 3);
}

export function drawCover(ctx: Ctx, id: Game["id"], x: number, y: number, s: number): void {
  if (id === "racing") coverRacing(ctx, x, y, s);
  else if (id === "autobattler") coverTactics(ctx, x, y, s);
  else coverChess(ctx, x, y, s);
}

const BG = "#05061A";

export function drawBackdrop(ctx: Ctx): void {
  px(ctx, BG, 0, 0, SEL_W, SEL_H);
  for (let y = 0; y < SEL_H; y += 2) px(ctx, "#0A0C26", 0, y, SEL_W, 1);
}

export function drawCentered(ctx: Ctx, text: string, y: number, color: string, scale = 1, shadow?: string): void {
  drawText(ctx, text, (SEL_W - textWidth(text, scale)) / 2, y, color, scale, shadow);
}

function titleLines(title: string): string[] {
  if (textWidth(title) <= TILE.w + 4) return [title];
  const spaces = [...title.matchAll(/ /g)].map((m) => m.index!);
  const cut = spaces.reduce((best, i) => (Math.abs(i - title.length / 2) < Math.abs(best - title.length / 2) ? i : best));
  return [title.slice(0, cut), title.slice(cut + 1)];
}

const TILE = { y: 30, w: 76, h: 76, xs: [6, 90, 174] };

export interface SelectScreen {
  canvas: HTMLCanvasElement;
  texture: THREE.CanvasTexture;
  selected: number;
  move(dir: -1 | 1): void;
  setSelected(i: number): void;
  hit(u: number, v: number): number;
  update(t: number, launching: boolean): void;
}

export function createSelect(): SelectScreen {
  const [canvas, ctx] = makeCanvas(SEL_W, SEL_H);
  const texture = pixelTexture(canvas);
  let drawnKey = "";
  const api: SelectScreen = {
    canvas,
    texture,
    selected: 0,
    move(dir) {
      api.selected = (api.selected + dir + GAMES.length) % GAMES.length;
    },
    setSelected(i) {
      api.selected = i;
    },
    hit(u, v) {
      const x = u * SEL_W;
      const y = (1 - v) * SEL_H;
      return TILE.xs.findIndex((tx) => x >= tx && x < tx + TILE.w && y >= TILE.y && y < TILE.y + TILE.h + 20);
    },
    update(t, launching) {
      const s = Math.floor(t * 4);
      const key = `${s}|${api.selected}|${launching}`;
      if (key === drawnKey) return;
      drawnKey = key;
      drawBackdrop(ctx);
      drawCentered(ctx, "SELECT  GAME", 8, PAL.white, 2, PAL.violet2);
      GAMES.forEach((g, i) => {
        const x = TILE.xs[i];
        const sel = i === api.selected;
        let frameColor: string = PAL.mid3;
        if (sel) frameColor = launching && s % 2 !== 0 ? PAL.white : PAL.cyan;
        px(ctx, frameColor, x - 2, TILE.y - 2, TILE.w + 4, TILE.h + 4);
        px(ctx, PAL.sh3, x, TILE.y, TILE.w, TILE.h);
        drawCover(ctx, g.id, x + 2, TILE.y + 2, sel ? s : 0);
        if (!sel) {
          for (let yy = TILE.y; yy < TILE.y + TILE.h; yy++)
            for (let xx = x + (yy % 2); xx < x + TILE.w; xx += 2) px(ctx, BG, xx, yy);
        }
        titleLines(g.title).forEach((line, li) => {
          const tw = textWidth(line);
          const ty = TILE.y + TILE.h + 8 + li * 10;
          drawText(ctx, line, x + (TILE.w - tw) / 2, ty, sel ? PAL.white : PAL.hi);
          if (sel && li === 0) drawText(ctx, ">", x + (TILE.w - tw) / 2 - 7 - (s % 2), ty, PAL.cyan);
        });
      });
      const g = GAMES[api.selected];
      drawCentered(ctx, g.blurb, 140, PAL.lav);
      if (!launching) drawCentered(ctx, "< >  SELECT      Z  START", 166, PAL.hi);
      else if (s % 2 === 0) drawCentered(ctx, "GET READY!", 166, PAL.goldLight);
      drawText(ctx, "CREDIT 01", SEL_W - textWidth("CREDIT 01") - 6, SEL_H - 11, PAL.mid3);
      texture.needsUpdate = true;
    },
  };
  api.update(0, false);
  return api;
}
