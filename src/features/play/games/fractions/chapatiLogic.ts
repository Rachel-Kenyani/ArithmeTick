export type Cut = "down" | "across";

interface ChapatiPiece {
  id: string;
  /** Start and end angle in degrees, clockwise from the right-hand edge. */
  from: number;
  to: number;
  /** Which way the piece slides apart: -1, 0 or 1 on each axis. */
  dx: number;
  dy: number;
}

export const QUARTERS: readonly ChapatiPiece[] = [
  { id: "top-right", dx: 1, dy: -1, from: -90, to: 0 },
  { id: "bottom-right", dx: 1, dy: 1, from: 0, to: 90 },
  { id: "bottom-left", dx: -1, dy: 1, from: 90, to: 180 },
  { id: "top-left", dx: -1, dy: -1, from: 180, to: 270 },
];

const HALVES: Record<Cut, readonly ChapatiPiece[]> = {
  down: [
    { id: "right", dx: 1, dy: 0, from: -90, to: 90 },
    { id: "left", dx: -1, dy: 0, from: 90, to: 270 },
  ],
  across: [
    { id: "top", dx: 0, dy: -1, from: 180, to: 360 },
    { id: "bottom", dx: 0, dy: 1, from: 0, to: 180 },
  ],
};

/** The pieces on show after the given cuts: none (whole), two halves, or four quarters. */
export function chapatiPieces(cuts: readonly Cut[]): readonly ChapatiPiece[] {
  if (cuts.length >= 2) {
    return QUARTERS;
  }
  if (cuts.length === 1) {
    return HALVES[cuts[0]];
  }
  return [];
}

/** How far each piece slides from the middle, as a share of the board: halves part a little, quarters part further. */
export function pieceGap(cuts: readonly Cut[]): number {
  if (cuts.length >= 2) {
    return 0.045;
  }
  return cuts.length === 1 ? 0.025 : 0;
}

export type ChapatiStep = "cut" | "name" | "solved";

export const CUTS: readonly Cut[] = ["down", "across"];

export function cutLabel(count: number): string {
  if (count >= CUTS.length) return "cut into 4 equal pieces";
  return count === 1 ? "cut into 2 equal pieces" : "not cut yet";
}

export function fractionChoices(parts: number): { top: number; bottom: number }[] {
  const near = [2, 3, 4, 8].filter((b) => b !== parts).slice(0, 2);
  return [parts, ...near].sort((x, y) => x - y).map((bottom) => ({ top: 1, bottom }));
}

export function chapatiPrompt(step: ChapatiStep, parts: number): string {
  return {
    cut: "Cut the chapati into 4 equal pieces. Slide your finger along each dashed line.",
    name: "Brijo has 1 of 4 equal pieces. What fraction of the chapati is that?",
    solved: `1 out of ${parts} equal pieces is 1 quarter!`,
  }[step];
}

export interface Stroke {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

/** Which dashed line a finger stroke cut along (coordinates from the chapati's centre, radius `r`), or null if it missed both. */
export function strokeCut({ x1, y1, x2, y2 }: Stroke, r: number): Cut | null {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const near = r * 0.45;
  if (Math.abs(dy) >= r * 0.9 && Math.abs(dx) <= Math.abs(dy) * 0.6 && Math.abs((x1 + x2) / 2) <= near) return "down";
  if (Math.abs(dx) >= r * 0.9 && Math.abs(dy) <= Math.abs(dx) * 0.6 && Math.abs((y1 + y2) / 2) <= near) return "across";
  return null;
}

const rad = (d: number) => (d * Math.PI) / 180;

/** SVG path along a piece's two straight edges, meeting at the centre. */
export function edges(r: number, from: number, to: number): string {
  return `M${r * Math.cos(rad(from))} ${r * Math.sin(rad(from))}L0 0L${r * Math.cos(rad(to))} ${r * Math.sin(rad(to))}`;
}

/** SVG path of a whole wedge: both edges and the curved crust. */
export function wedge(r: number, from: number, to: number): string {
  const x1 = r * Math.cos(rad(from));
  const y1 = r * Math.sin(rad(from));
  const x2 = r * Math.cos(rad(to));
  const y2 = r * Math.sin(rad(to));
  return `M0 0L${x1} ${y1}A${r} ${r} 0 0 1 ${x2} ${y2}Z`;
}
