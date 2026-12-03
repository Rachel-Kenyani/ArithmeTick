import { CHART_HEIGHT } from "./PlaceValueChart";
import type { CounterItem } from "@/features/play/components/CounterFace";

export type Step = "pack" | "tens" | "ones" | "solved";

export const around = (n: number) => [
  ...new Set([n - 1, n, n + 1].filter((x) => x >= 0)),
];

const DROP_GIVE = 24;

export function inside(
  x: number,
  y: number,
  fx: number,
  fy: number,
  fw: number,
  fh: number,
): boolean {
  return (
    x >= fx - DROP_GIVE &&
    x <= fx + fw + DROP_GIVE &&
    y >= fy - DROP_GIVE &&
    y <= fy + fh + DROP_GIVE
  );
}

export function promptFor(
  step: Step,
  handFilled: boolean,
  tens: number,
  ones: number,
  a: number,
): string {
  if (step === "pack") {
    return handFilled
      ? "A full crate holds 10. Tap the empty crate to fill it!"
      : "Tap or drag a tomato to put it on the crate";
  }
  return {
    tens: "How many full ten crates are there?",
    ones: "How many tomatoes are left over?",
    solved: `${tens} full crates and ${ones} left over make ${a}!`,
  }[step];
}

export function clipFor(step: Step, handFilled: boolean): string {
  if (step === "pack") return handFilled ? "pv-fill" : "pv-pack";
  return step === "tens" ? "pv-crates" : "pv-leftover";
}

export function gridFor(
  size: { w: number; h: number } | null,
  a: number,
  crateCell: number,
): { cols: number; pitch: number } {
  if (!size) return { cols: 7, pitch: 44 };
  const avail = size.h - CHART_HEIGHT - 44 - 46 - (crateCell * 2 + 24) - 40 - 40;
  let best = { cols: 7, pitch: 0 };
  for (let cols = 5; cols <= 8; cols++) {
    const pitch = Math.min(
      56,
      (size.w - 24) / cols,
      avail / Math.ceil(a / cols),
    );
    if (pitch > best.pitch) best = { cols, pitch };
  }
  return { cols: best.cols, pitch: Math.floor(best.pitch) };
}


export function plural(item: CounterItem, n = 2): string {
  if (item === "cap") return n === 1 ? "bottle top" : "bottle tops";
  if (n === 1) return item;
  return item === "tomato" || item === "mango" ? `${item}es` : `${item}s`;
}

export const itemWord = (item: CounterItem) => (item === "cap" ? "bottle top" : item);

export const sameSize = (
  prev: { w: number; h: number } | null,
  w: number,
  h: number,
) => prev !== null && Math.abs(prev.w - w) < 1 && Math.abs(prev.h - h) < 1;

/** Marks a loose item as packed. False when it's already in a crate, so a double tap can't count one item twice. */
export function claimSlot(packed: Set<number>, slot: number): boolean {
  if (packed.has(slot)) {
    return false;
  }
  packed.add(slot);
  return true;
}

/**
 * Claims the next give-away (a crate or a loose item) against a running count held in a ref.
 * The count is bumped synchronously, so a fast double tap in the same render can't give twice
 * or take more than was asked for. False once the limit is reached.
 */
export function claimGive(given: { current: number }, limit: number): boolean {
  if (given.current >= limit) {
    return false;
  }
  given.current += 1;
  return true;
}

/** True when there aren't enough loose items to take away, so a full crate must be opened first. */
export function needsOpening(loose: number, toGive: number): boolean {
  return loose < toGive;
}

/** Spoken and written answer shape, e.g. "2 full crates and 7 loose flowers". */
export function answerSummary(full: number, loose: number, item: CounterItem): string {
  const crates = `${full} ${full === 1 ? "full crate" : "full crates"}`;
  return `${crates} and ${loose} loose ${plural(item, loose)}`;
}

/**
 * The item slots on the table. While packing only the next ten are out, so each is big enough to tap; a packed one
 * leaves a gap rather than letting the others slide. The next ten come out once the crate closes. The ones left over
 * come out only when the question is about them, after the crates have been counted.
 */
export function slotsOnTable(total: number, step: Step, cratesClosed: number): number[] {
  if (step === "pack") {
    const start = cratesClosed * 10;
    if (total - start < 10) return [];
    return Array.from({ length: 10 }, (_, i) => start + i);
  }
  if (step === "tens") return [];
  const start = Math.floor(total / 10) * 10;
  return Array.from({ length: total - start }, (_, i) => start + i);
}
