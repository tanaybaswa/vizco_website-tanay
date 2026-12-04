/**
 * A company's brand colour, read from its own site, and made safe to use on a Vizco page: a mark
 * colour that stands out on our paper, and a text colour that reads on it.
 */
export type Rgb = [number, number, number];

const NAMED: Record<string, string> = { black: "#000000", white: "#ffffff", red: "#ff0000", blue: "#0000ff", green: "#008000" };

/** "#abc", "#aabbcc", "#aabbccdd", "rgb(1, 2, 3)", "rgb(1 2 3 / 50%)" → [r, g, b], or null */
export function parseColor(raw: string): Rgb | null {
  const s = (NAMED[raw.trim().toLowerCase()] ?? raw).trim().toLowerCase();
  let m = s.match(/^#([0-9a-f]{3,4})$/);
  if (m) return [0, 1, 2].map((i) => parseInt(m![1][i] + m![1][i], 16)) as Rgb;
  m = s.match(/^#([0-9a-f]{6})(?:[0-9a-f]{2})?$/);
  if (m) return [0, 2, 4].map((i) => parseInt(m![1].slice(i, i + 2), 16)) as Rgb;
  m = s.match(/^rgba?\(\s*(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})/);
  if (m) {
    const c = [m[1], m[2], m[3]].map(Number);
    return c.every((x) => x <= 255) ? (c as Rgb) : null;
  }
  return null;
}

export const hex = ([r, g, b]: Rgb) => `#${[r, g, b].map((x) => Math.round(x).toString(16).padStart(2, "0")).join("")}`;

function toHsl([r, g, b]: Rgb): [number, number, number] {
  const [R, G, B] = [r / 255, g / 255, b / 255];
  const max = Math.max(R, G, B);
  const min = Math.min(R, G, B);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === R ? (G - B) / d + (G < B ? 6 : 0) : max === G ? (B - R) / d + 2 : (R - G) / d + 4;
  return [h * 60, s, l];
}

function fromHsl([h, s, l]: [number, number, number]): Rgb {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return [(r + m) * 255, (g + m) * 255, (b + m) * 255];
}

function luminance([r, g, b]: Rgb): number {
  const f = (c: number) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

export function contrast(a: Rgb, b: Rgb): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

/** A colour with some character: not white, black or grey. */
export function isBrandish(c: Rgb): boolean {
  const [, s, l] = toHsl(c);
  return s >= 0.28 && l >= 0.12 && l <= 0.9;
}

/**
 * The likeliest brand colour among candidates from a page: the first "declared" one that has
 * character (theme-color, tile colour), else the most frequent colourful one in its CSS, with
 * colours named like the brand counted extra.
 */
export function pickBrandColor(declared: string[], cssColors: { color: string; weight: number }[]): string | null {
  for (const d of declared) {
    const c = parseColor(d);
    if (c && isBrandish(c)) return hex(c);
  }
  const tally = new Map<string, number>();
  for (const { color, weight } of cssColors) {
    const c = parseColor(color);
    if (!c || !isBrandish(c)) continue;
    const k = hex(c);
    tally.set(k, (tally.get(k) ?? 0) + weight);
  }
  let best: string | null = null;
  let n = 0;
  for (const [k, v] of tally) {
    if (v > n) [best, n] = [k, v];
  }
  return n >= 2 ? best : null;
}

const PAPER: Rgb = [250, 250, 248];
const INK: Rgb = [10, 10, 10];

/**
 * The page's colours for this brand: `mark` stands out on our paper (3:1 at least), `on` is the
 * text colour to set on a `mark` background. Without a brand colour, Vizco's own signal orange.
 */
export function brandPalette(color: string | null): { mark: string; on: string; soft: string } {
  let c = (color && parseColor(color)) || ([255, 90, 31] as Rgb);
  const [h, s, start] = toHsl(c);
  let l = start;
  for (let i = 0; i < 40 && contrast(c, PAPER) < 3; i++) {
    l = Math.max(0, l - 0.02);
    c = fromHsl([h, s, l]);
  }
  const on = contrast(c, INK) >= contrast(c, [255, 255, 255]) ? hex(INK) : "#ffffff";
  const soft = hex(fromHsl([h, Math.min(s, 0.6), 0.95]));
  return { mark: hex(c), on, soft };
}
