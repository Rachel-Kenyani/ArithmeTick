export type Cut = "down" | "across";

export interface ChapatiPiece {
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
