import { PAL, px } from "./palette";
import { drawText, wrapText, LINE_H } from "./font";

const BOX = { x: 14, w: 292, h: 70 };
const CPS = 34;

let audio: AudioContext | null = null;
function blip(): void {
  try {
    audio ??= new AudioContext();
    const o = audio.createOscillator();
    const g = audio.createGain();
    o.type = "square";
    o.frequency.value = 330 + Math.random() * 40;
    g.gain.setValueAtTime(0.025, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.04);
    o.connect(g).connect(audio.destination);
    o.start();
    o.stop(audio.currentTime + 0.05);
  } catch {
    audio = null;
  }
}

export class Dialogue {
  active = false;
  private pages: string[] = [];
  private page = 0;
  private shown = 0;
  private choice: [string, string] | undefined;
  private pick = 0;
  private onDone: ((choice: number) => void) | undefined;
  private top = false;

  constructor(private ctx: CanvasRenderingContext2D) {}

  open(pages: string[], top: boolean, choice?: [string, string], onDone?: (choice: number) => void): void {
    this.pages = pages;
    this.page = 0;
    this.shown = 0;
    this.choice = choice;
    this.pick = 0;
    this.onDone = onDone;
    this.top = top;
    this.active = true;
  }

  private get text(): string {
    return this.pages[this.page];
  }

  private get typing(): boolean {
    return this.shown < this.text.length;
  }

  private get onChoice(): boolean {
    return !!this.choice && this.page === this.pages.length - 1;
  }

  confirm(): void {
    if (!this.active) return;
    if (this.typing) {
      this.shown = this.text.length;
      return;
    }
    if (this.page < this.pages.length - 1) {
      this.page++;
      this.shown = 0;
      return;
    }
    this.active = false;
    this.onDone?.(this.onChoice ? this.pick : -1);
  }

  get waiting(): boolean {
    return this.active && !this.typing;
  }

  get choosing(): boolean {
    return this.waiting && this.onChoice;
  }

  get pageLength(): number {
    return this.text.length;
  }

  private get boxY(): number {
    return this.top ? 8 : 240 - BOX.h - 8;
  }

  clickAt(nx: number, ny: number): void {
    if (!this.active) return;
    if (this.choosing) {
      if (ny < this.boxY || ny > this.boxY + BOX.h) return;
      this.pick = nx < BOX.x + 150 ? 0 : 1;
    }
    this.confirm();
  }

  close(): void {
    this.active = false;
    this.onDone = undefined;
  }

  skip(): void {
    if (this.active && this.typing) this.shown = this.text.length;
  }

  move(dir: -1 | 1): void {
    if (this.onChoice && !this.typing) this.pick = dir < 0 ? 0 : 1;
  }

  update(dt: number): void {
    if (!this.active || !this.typing) return;
    const before = Math.floor(this.shown);
    this.shown = Math.min(this.text.length, this.shown + dt * CPS);
    const ch = this.text[before];
    if (Math.floor(this.shown) !== before && ch && ch !== " " && before % 2 === 0) blip();
  }

  draw(t: number): void {
    if (!this.active) return;
    const ctx = this.ctx;
    const y = this.boxY;
    px(ctx, PAL.white, BOX.x, y, BOX.w, BOX.h);
    px(ctx, "#000000", BOX.x + 3, y + 3, BOX.w - 6, BOX.h - 6);
    px(ctx, PAL.hi, BOX.x + 5, y + 5, BOX.w - 10, 1);
    px(ctx, PAL.hi, BOX.x + 5, y + BOX.h - 6, BOX.w - 10, 1);
    px(ctx, PAL.cyan, BOX.x + 3, y + 3, 2, 2);
    px(ctx, PAL.cyan, BOX.x + BOX.w - 5, y + BOX.h - 5, 2, 2);

    const lines = wrapText(this.text, BOX.w - 28);
    let budget = Math.floor(this.shown);
    lines.forEach((line, i) => {
      const part = line.slice(0, Math.max(0, budget));
      budget -= line.length + 1;
      drawText(ctx, part, BOX.x + 12, y + 12 + i * LINE_H, PAL.white);
    });

    if (!this.typing) {
      if (this.onChoice && this.choice) {
        const cy = y + BOX.h - 20;
        const xs = [BOX.x + 60, BOX.x + 170];
        this.choice.forEach((label, i) => {
          const on = i === this.pick;
          drawText(ctx, label, xs[i], cy, on ? PAL.goldLight : PAL.white);
          if (on) drawText(ctx, ">", xs[i] - 9 - (Math.floor(t * 3) % 2), cy, PAL.cyan);
        });
      } else if (Math.floor(t * 2.5) % 2 === 0) {
        const ax = BOX.x + BOX.w - 16;
        const ay = y + BOX.h - 14;
        px(ctx, PAL.cyan, ax, ay, 5, 1);
        px(ctx, PAL.cyan, ax + 1, ay + 1, 3, 1);
        px(ctx, PAL.cyan, ax + 2, ay + 2, 1, 1);
      }
    }
  }
}
