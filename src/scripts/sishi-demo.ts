type Match = [char: string, pinyin: string, meaning: string];
type Clue = { glyph: string; side: string };
interface Packed {
  glyphs: string; f: string; v: string; fs: number; vs: number; c: Match[];
  w: { directions: string[]; direction: number[][]; w1: number[][]; b1: number[]; w2: number[][]; b2: number[] };
}

const FEATURES = 64;
const EMBEDDING = 32;
const SHOWN = 8;

const unpack = (text: string) => new Int16Array(Uint8Array.from(atob(text), (c) => c.charCodeAt(0)).buffer);

const layer = (weights: number[][], bias: number[], input: number[]) =>
  weights.map((row, i) => row.reduce((sum, w, j) => sum + w * input[j]!, bias[i]!));

async function loadModel() {
  const response = await fetch("/assets/sishi-model.json");
  if (!response.ok) throw new Error(`model: ${response.status}`);
  const m = (await response.json()) as Packed;
  const features = unpack(m.f);
  const vectors = unpack(m.v);
  const index = new Map(Array.from(m.glyphs, (glyph, i) => [glyph, i]));

  const search = (clues: Clue[]): Match[] => {
    const query = new Array<number>(EMBEDDING).fill(0);
    for (const { glyph, side } of clues) {
      const at = index.get(glyph)! * FEATURES;
      const input = [...Array.from(features.subarray(at, at + FEATURES), (x) => x * m.fs), ...m.w.direction[m.w.directions.indexOf(side)]!];
      const hidden = layer(m.w.w1, m.w.b1, input).map((x) => Math.max(0, x));
      layer(m.w.w2, m.w.b2, hidden).forEach((x, i) => (query[i]! += x));
    }
    return m.c
      .map((match, row) => ({ match, score: query.reduce((sum, q, i) => sum + q * vectors[row * EMBEDDING + i]!, 0) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, SHOWN)
      .map(({ match }) => match);
  };
  return { knows: (glyph: string) => index.has(glyph), search };
}

class SishiDemo extends HTMLElement {
  private model?: ReturnType<typeof loadModel>;

  connectedCallback() {
    this.addEventListener("click", (event) => {
      const button = (event.target as Element).closest("button");
      if (!button) return;
      if (button.dataset.example) this.fill(button.dataset.example.split(" "));
      else this.press(button);
      void this.update();
    });
    this.addEventListener("input", (event) => {
      if (!(event as InputEvent).isComposing) void this.update();
    });
    this.addEventListener("compositionend", () => void this.update());
  }

  private get rows() {
    return [...this.querySelectorAll<HTMLElement>("[data-clue]")];
  }

  private press(button: HTMLButtonElement) {
    button.closest("[data-clue]")!.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
  }

  private fill(parts: string[]) {
    this.rows.forEach((row, i) => {
      row.querySelector("input")!.value = parts[i * 2]!;
      this.press(row.querySelector<HTMLButtonElement>(`[data-side="${parts[i * 2 + 1]}"]`)!);
    });
  }

  private async update() {
    const status = this.querySelector("[data-status]")!;
    const clues = this.rows
      .map((row) => ({
        glyph: Array.from(row.querySelector("input")!.value.trim()).pop() ?? "",
        side: row.querySelector<HTMLElement>('[aria-pressed="true"]')!.dataset.side!,
      }))
      .filter((clue) => clue.glyph);
    if (!clues.length) return this.show([], "Type a Chinese character to search.");
    if (!this.model) status.textContent = "Loading the model…";
    try {
      const model = await (this.model ??= loadModel());
      const unknown = clues.find((clue) => !model.knows(clue.glyph));
      if (unknown) return this.show([], `${unknown.glyph} is not in this demo. Try another character, or open the full app.`);
      this.show(model.search(clues), "Closest matches, best first");
    } catch {
      this.model = undefined;
      this.show([], "The search did not load. Try again, or open the full app.");
    }
  }

  private show(matches: Match[], message: string) {
    this.querySelector("[data-status]")!.textContent = message;
    this.querySelector("[data-results]")!.replaceChildren(
      ...matches.map(([char, pinyin, meaning]) => {
        const item = document.createElement("li");
        const glyph = Object.assign(document.createElement("span"), { textContent: char, lang: "zh" });
        item.append(glyph, Object.assign(document.createElement("b"), { textContent: pinyin }), Object.assign(document.createElement("small"), { textContent: meaning }));
        return item;
      }),
    );
  }
}

customElements.define("sishi-demo", SishiDemo);
