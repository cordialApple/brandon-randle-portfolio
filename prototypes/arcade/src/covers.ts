import { NES_W } from "./contracts";
import {
  COVER_H,
  COVER_W,
  COVER_X,
  COVER_Y,
  GAME_TITLE,
  HEADER_INK,
  PACKED,
  blit,
  centerX,
  drawChessCover,
  drawRacingCover,
  drawStars,
  drawText,
  drawTitle,
  fillRect,
  makeSurface,
  strokeRect,
  textWidth,
} from "./screen";
import type { Surface } from "./screen";
import { TFT_LABEL, TFT_VARIANTS } from "./covers-tft";
import type { TftVariant } from "./covers-tft";

const VARIANTS = Object.keys(TFT_VARIANTS) as TftVariant[];
const BIG = 4;
const MOCK_SCALE = 2;
const MOCK_Y0 = 8;
const MOCK_Y1 = 172;
const MARGIN = 16;
const BIG_GAP = 32;
const MOCK_GAP = 16;
const MOCK_COLS = 3;
const MOCK_W = NES_W * MOCK_SCALE;
const MOCK_H = (MOCK_Y1 - MOCK_Y0) * MOCK_SCALE;
const COVERS_Y = 40;
const SECTION_Y = COVERS_Y + COVER_H * BIG + 20;
const MOCK_ROW_Y = [SECTION_Y + 60, SECTION_Y + 60 + MOCK_H + 40];

export const SHEET_W = MARGIN * 2 + VARIANTS.length * COVER_W * BIG + (VARIANTS.length - 1) * BIG_GAP;
export const SHEET_H = MOCK_ROW_Y[1] + MOCK_H + MARGIN;

const sheet = makeSurface(SHEET_W, SHEET_H, 0x0f);
const cover = makeSurface(COVER_W, COVER_H);
const side = makeSurface(COVER_W, COVER_H);
const screen = makeSurface(NES_W, 240, 0x0f);
const mock = makeSurface(NES_W, MOCK_Y1 - MOCK_Y0);

function drawMockScreen(v: TftVariant, f: number): Surface {
  screen.px.fill(0x0f);
  drawStars(screen, f, 1);
  drawTitle(screen, "SELECT GAME", 16, HEADER_INK, 2, 0, 0x03, null);
  drawRacingCover(side, 0);
  blit(screen, side, COVER_X[0], COVER_Y);
  TFT_VARIANTS[v](cover, f);
  blit(screen, cover, COVER_X[1], COVER_Y);
  drawChessCover(side, 0);
  blit(screen, side, COVER_X[2], COVER_Y);
  strokeRect(screen, COVER_X[1] - 3, COVER_Y - 3, COVER_W + 6, COVER_H + 6, (f >> 3) & 1 ? 0x30 : 0x28, 2);
  const title = GAME_TITLE.autobattler;
  const tx = centerX(screen, title);
  drawText(screen, title, tx, 158, 0x28);
  drawText(screen, "<", tx - 16, 158, 0x23);
  drawText(screen, ">", tx + textWidth(title) + 9, 158, 0x23);
  mock.px.set(screen.px.subarray(MOCK_Y0 * NES_W, MOCK_Y1 * NES_W));
  return mock;
}

function drawLabel(v: TftVariant, x: number, y: number): void {
  drawText(sheet, TFT_LABEL[v], x, y, v === "orig" ? 0x10 : 0x28, 2);
}

export function drawSheet(f: number): Surface {
  sheet.px.fill(0x0f);
  VARIANTS.forEach((v, i) => {
    const x = MARGIN + i * (COVER_W * BIG + BIG_GAP);
    drawLabel(v, x, 16);
    TFT_VARIANTS[v](cover, f);
    blit(sheet, cover, x, COVERS_Y, BIG);
  });
  drawText(sheet, "IN CONTEXT - SELECT SCREEN 1X SHOWN AT 2X", MARGIN, SECTION_Y + 8, 0x10, 2);
  VARIANTS.forEach((v, i) => {
    const x = MARGIN + (i % MOCK_COLS) * (MOCK_W + MOCK_GAP);
    const y = MOCK_ROW_Y[Math.floor(i / MOCK_COLS)];
    drawLabel(v, x, y - 18);
    blit(sheet, drawMockScreen(v, f), x, y, MOCK_SCALE);
    strokeRect(sheet, x - 2, y - 2, MOCK_W + 4, MOCK_H + 4, 0x2d);
  });
  return sheet;
}

export function sheetRgba(f: number, out: Uint32Array): void {
  const px = drawSheet(f).px;
  for (let i = 0; i < px.length; i++) out[i] = PACKED[px[i]];
}

if (typeof document !== "undefined") {
  const canvas = document.createElement("canvas");
  canvas.width = SHEET_W;
  canvas.height = SHEET_H;
  document.body.append(canvas);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("covers: 2d context unavailable");
  const image = ctx.createImageData(SHEET_W, SHEET_H);
  const out = new Uint32Array(image.data.buffer);
  const paused = new URLSearchParams(location.search).get("frame");
  let f = paused === null ? 1 : Number(paused);
  let last = performance.now();
  let acc = 0;
  const render = () => {
    sheetRgba(f, out);
    ctx.putImageData(image, 0, 0);
  };
  const frame = (now: number) => {
    acc = Math.min(acc + (now - last) / 1000, 0.1);
    last = now;
    let stepped = false;
    while (acc >= 1 / 60) {
      acc -= 1 / 60;
      if (paused === null) f++;
      stepped = true;
    }
    if (stepped) render();
    requestAnimationFrame(frame);
  };
  render();
  requestAnimationFrame(frame);
}
