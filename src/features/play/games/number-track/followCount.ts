import type { SpokenRange } from "@/services/voice/narration";

type Subscribe = (fn: (range: SpokenRange | null) => void) => () => void;

/**
 * Follows Brijo as she counts `run` aloud: `light(i)` runs for each number as she reaches it (catching up if a word
 * report was skipped), and `done()` runs once when she finishes or starts saying something else. Returns a stop
 * function that ends the following without calling `done`.
 */
export function followCount(
  run: number[],
  subscribe: Subscribe,
  light: (index: number) => void,
  done: () => void,
): { stop: () => void; hasBegun: () => boolean; finish: () => void } {
  const text = run.join(" ");
  let lit = -1;
  let begun = false;
  let ended = false;
  const finish = () => {
    if (ended) return;
    ended = true;
    unsubscribe();
    done();
  };
  const unsubscribe = subscribe((range) => {
    if (ended) return;
    if (range?.text === text) {
      begun = true;
      for (let i = lit + 1; i <= range.from; i++) light(i);
      lit = Math.max(lit, range.from);
      return;
    }
    if (begun) finish();
  });
  return {
    stop: () => {
      ended = true;
      unsubscribe();
    },
    hasBegun: () => begun,
    finish,
  };
}
