import { drawArt, makeCanvas } from "./palette";

const PW = 14;
export const PH = 22;
export type Dir = "down" | "up" | "left" | "right";
export const DIR_ROW: Record<Dir, number> = { down: 0, up: 1, left: 2, right: 3 };

const MAP: Record<string, string> = {
  k: "#15162A",
  h: "#2B2440",
  H: "#4A3F6E",
  s: "#F0C8A0",
  S: "#C8906C",
  e: "#15162A",
  c: "#12D3F4",
  p: "#F25C9A",
  P: "#B23A72",
  w: "#F0F0FF",
  j: "#2E3470",
  f: "#D8D8F0",
};

const HEAD_DOWN = [
  "....kkkkkk....",
  "...kHHhhhhk...",
  "..kHhhhhhhhk..",
  "..khhhhhhhhk..",
  ".kchsshhhsshck",
  ".kcsssssssssck",
  ".kcssesssessck",
  "..ksssssssssk.",
  "..kSsssssssSk.",
  "...kSSsssSSk..",
  "....kkkkkk....",
];
const HEAD_UP = [
  "....kkkkkk....",
  "...kHHhhhhk...",
  "..kHhhhhhhhk..",
  "..khhhhhhhhk..",
  ".kchhhhhhhhck.",
  ".kchhhhhhhhck.",
  ".kchhhhhhhhck.",
  "..khhhhhhhhk..",
  "..khhhhhhhhk..",
  "...khhhhhhk...",
  "....kssssk....",
];
const HEAD_SIDE = [
  "....kkkkkk....",
  "...kHHhhhhk...",
  "..kHhhhhhhhk..",
  "..khhhhhhhhhk.",
  "..khhhhhhsshk.",
  "..khkcckssssk.",
  "..khkcckssesk.",
  "..khhkksssssk.",
  "...khhhsssSk..",
  "...kkhhSSSk...",
  ".....kssk.....",
];
const BODY_DOWN = [
  "...kPppppPk...",
  "..kppwppwppk..",
  ".kpppwppwpppk.",
  ".kpkppppppkpk.",
  ".kpkppppppkpk.",
  ".kskPPPPPPksk.",
  "...kjjjjjjk...",
];
const BODY_UP = [
  "...kPPPPPPk...",
  "..kpPPPPPPpk..",
  ".kpppPPPPpppk.",
  ".kpkppppppkpk.",
  ".kpkppppppkpk.",
  ".kskPPPPPPksk.",
  "...kjjjjjjk...",
];
const BODY_SIDE = [
  "....kPpppk....",
  "...kpppppwk...",
  "...kppppppk...",
  "...kpPPpppk...",
  "...kpPPpppk...",
  "...kPksPPPk...",
  "....kjjjjk....",
];
const LEGS_STAND = ["...kjjkkjjk...", "...kjjkkjjk...", "..kfffkkfffk..", "..kkkkkkkkkk.."];
const LEGS_STEP = ["...kjjkkjjk...", "..kfffkkjjk...", "..kkkkkkfffk..", ".......kkkkk.."];
const LEGS_SIDE_STAND = ["....kjjjjk....", "....kjjjjk....", "....kffffffk..", "....kkkkkkkk.."];
const LEGS_SIDE_STRIDE = ["...kjjkjjjk...", "..kjjk.kjjjk..", ".kfffk..kfffk.", ".kkkk...kkkkk."];

function frame(head: string[], body: string[], legs: string[]): string[] {
  return [...head, ...body, ...legs];
}

function mirrorRows(rows: string[]): string[] {
  return rows.map((r) => [...r].reverse().join(""));
}

export function buildPlayerSheet(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(PW * 3, PH * 4);
  const down = [
    frame(HEAD_DOWN, BODY_DOWN, LEGS_STAND),
    frame(HEAD_DOWN, BODY_DOWN, LEGS_STEP),
    frame(HEAD_DOWN, BODY_DOWN, mirrorRows(LEGS_STEP)),
  ];
  const up = [
    frame(HEAD_UP, BODY_UP, LEGS_STAND),
    frame(HEAD_UP, BODY_UP, mirrorRows(LEGS_STEP)),
    frame(HEAD_UP, BODY_UP, LEGS_STEP),
  ];
  const right = [
    frame(HEAD_SIDE, BODY_SIDE, LEGS_SIDE_STAND),
    frame(HEAD_SIDE, BODY_SIDE, LEGS_SIDE_STRIDE),
    frame(HEAD_SIDE, BODY_SIDE, LEGS_SIDE_STAND),
  ];
  const rows: [string[][], boolean][] = [
    [down, false],
    [up, false],
    [right, true],
    [right, false],
  ];
  rows.forEach(([frames, mirror], r) => {
    frames.forEach((art, f) => drawArt(ctx, art, MAP, f * PW, r * PH, mirror));
  });
  return c;
}
