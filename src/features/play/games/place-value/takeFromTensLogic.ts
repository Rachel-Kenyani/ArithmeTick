import type { CounterItem } from "@/features/play/components/CounterFace";

import { plural } from "./packTensLogic";

export type Step = "giveCrates" | "open" | "giveOnes" | "tens" | "ones" | "solved";

/** Crates come first when there are any to give; otherwise straight to the ones, opening a crate only if they fall short. */
export function firstStep(a: number, b: number): Step {
  if (Math.floor(b / 10) > 0) return "giveCrates";
  return a % 10 < b % 10 ? "open" : "giveOnes";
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

export interface PromptFacts {
  item: CounterItem;
  cratesToGive: number;
  onesToGive: number;
  full: number;
  loose: number;
  answer: number;
}

export function promptFor(step: Step, f: PromptFacts): string {
  const many = plural(f.item);
  const cratesWord = f.cratesToGive === 1 ? "full crate" : "full crates";
  // Once the crate is open there are ten more loose, but the line keeps the count from before, so it isn't read again.
  const shortBy = f.loose >= f.onesToGive ? f.loose - 10 : f.loose;
  return {
    giveCrates: `Give Brijo ${f.cratesToGive} ${cratesWord}. Tap a full crate.`,
    open: `Brijo needs ${f.onesToGive} ${many}. There ${shortBy === 1 ? "is" : "are"} only ${shortBy} left over, so Brijo opens a full crate.`,
    giveOnes: `Tap ${f.onesToGive} ${plural(f.item, f.onesToGive)} to give to Brijo.`,
    tens: "How many full crates are left?",
    ones: `How many ${many} are left over?`,
    solved: `${answerSummary(f.full, f.loose, f.item)} make ${f.answer}!`,
  }[step];
}

/** Voice clip for each step; `id` is the level's clip prefix, e.g. "g2-l03". */
export function clipFor(step: Step, id: string): string {
  return {
    giveCrates: `${id}-crates`,
    open: `${id}-open`,
    giveOnes: `${id}-give`,
    tens: "pv-crates-left",
    ones: `${id}-leftover`,
    solved: "",
  }[step];
}

/** Size of one loose item so five fit across and three rows fit above the fixed chrome, never below a tap target (minus padding). */
export function looseCellFor(size: { w: number; h: number } | null, target: number): number {
  if (!size) return 44;
  return Math.floor(Math.max(target - 4, Math.min(52, (size.w - 40) / 5 - 6, (size.h - 380) / 3)));
}

/** The answer box: "?" at first, the tens digit once the full crates are counted ("2?"), then the whole answer. */
export function answerShown(answer: number, solved: boolean, tensKnown: boolean): number | string {
  if (solved) return answer;
  return tensKnown ? `${Math.floor(answer / 10)}?` : "?";
}
