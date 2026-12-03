import type { CounterItem } from "@/features/play/components/CounterFace";

export type Step = "watch" | "count" | "solved";
export type FxKind = "count";

/** A bounce (and optional count bubble) to play on one counter. */
export interface Fx {
  kind: FxKind;
  /** Bumped on every fire so the bubble remounts and replays. */
  n: number;
  delayMs: number;
  label?: number;
}

export type FxMap = Partial<Record<number, Fx>>;

export const DRAFT_VERSION = 3;
export const SLOTS = Array.from({ length: 10 }, (_, i) => i);
export const TAKE_STEP_MS = 700;
export const TAKE_START_MS = 500;

export const paletteFor = (i: number) => (i % 3 === 2 ? "purple" : "teal");

export const itemName = (item: CounterItem) =>
  item === "cap" ? "Bottle top" : item[0].toUpperCase() + item.slice(1);

/** Keeps the sum inside the ten frame and guarantees something is taken and something is left. */
export function clampTakeAway(
  startProp: number,
  awayProp: number,
): { start: number; away: number; left: number } {
  const start = Math.min(10, Math.max(2, Math.round(startProp)));
  const away = Math.min(start - 1, Math.max(1, Math.round(awayProp)));
  return { start, away, left: start - away };
}

/** The correct answer plus up to two near misses, in ascending order. */
export function choicesFor(left: number, start: number): number[] {
  const set = new Set([
    left,
    Math.max(0, left - 1),
    Math.min(start, left + 1),
    Math.min(start, left + 2),
  ]);
  return [...set].slice(0, 3).sort((a, b) => a - b);
}

/** Returns a new map with a fresh bounce queued for each id. */
export function withFx(
  prev: FxMap,
  ids: readonly number[],
  kind: FxKind,
  delayFor: (i: number) => number,
  labelFor?: (i: number) => number,
): FxMap {
  const next = { ...prev };
  ids.forEach((id, i) => {
    next[id] = {
      kind,
      n: (prev[id]?.n ?? 0) + 1,
      delayMs: delayFor(i),
      label: labelFor?.(i),
    };
  });
  return next;
}
