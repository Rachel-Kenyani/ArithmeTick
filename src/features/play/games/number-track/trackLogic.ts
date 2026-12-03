export const STONES = 10;

/** The numbers on the track, from the first stone to the last. */
export function trackNumbers(from: number, step: number): number[] {
  return Array.from({ length: STONES }, (_, i) => from + i * step);
}

export function choicesFor(answer: number, step: number): number[] {
  if (Math.abs(step) === 1) return [answer + 2, answer, answer - 1];
  return [answer + step, answer, answer + 1];
}

export function trackPrompt(from: number, step: number, solved: boolean, started: boolean): string {
  if (solved) return step === -1 ? `You counted back from ${from}!` : "You counted in tens!";
  if (started) return "What number comes next?";
  return step === -1 ? `Count back from ${from}. Which number is missing?` : "Count on in tens. Which number is missing?";
}

/** Read before the first stone, so the track says what it is counting. */
export function trackIntro(from: number, step: number): string {
  return step === -1 ? `Counting back from ${from}` : `Counting in ${step}s from ${from}`;
}

/** The number on the stone before this one, when it is showing (not a gap still to fill). */
export function shownBefore(numbers: number[], index: number, missing: number[], filled: number[]): number | undefined {
  const before = numbers[index - 1];
  return before !== undefined && !(missing.includes(before) && !filled.includes(before)) ? before : undefined;
}

/** What a screen reader says for one stone. */
export function stoneLabel({ n, place, before, intro, gap, active }: { n: number; place: number; before?: number; intro?: string; gap: boolean; active: boolean }): string {
  let label = String(n);
  if (gap) {
    const where = before === undefined ? `stone ${place}` : `after ${before}`;
    label = active ? `Missing number ${where}. Fill this one` : `Missing number ${where}`;
  }
  return intro ? `${intro}. ${label}` : label;
}
