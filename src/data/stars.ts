/** The most stars one level can give. */
export const MAX_LEVEL_STARS = 3;

/**
 * Stars for one finished play of a level. Finishing always earns at least one, so a child is never stopped:
 * 3: no wrong answers and no help from Brijo.
 * 2: one or two wrong answers, without help.
 * 1: finished with Brijo's help, or with more wrong answers.
 * Move & Play levels are confirmed by a grown-up and always give 3. With no record of how it went, it gives 3.
 */
export function starsFor(outcome: { misses: number; helped: boolean } | undefined, isQuest: boolean): number {
  if (isQuest || !outcome) return MAX_LEVEL_STARS;
  if (outcome.helped) return 1;
  if (outcome.misses === 0) return 3;
  return outcome.misses <= 2 ? 2 : 1;
}

/** How a finished level's stars read out, and the nudge to come back for the rest. */
export function missingStarsNote(best: number): string | null {
  const missing = MAX_LEVEL_STARS - best;
  if (missing <= 0) return null;
  return missing === 1 ? "Play again to win the last star!" : `Play again to win ${missing} more stars!`;
}

export interface GradeStars<L> {
  won: number;
  total: number;
  next: { level: L; missing: number } | null;
}

export function gradeStars<L extends { grade: number; number: number }>(
  levels: readonly L[],
  levelStars: Record<string, number> | undefined,
): GradeStars<L> {
  let won = 0;
  let next: GradeStars<L>["next"] = null;
  for (const level of levels) {
    const best = levelStars?.[`g${level.grade}-l${level.number}`] ?? MAX_LEVEL_STARS;
    const missing = Math.max(0, MAX_LEVEL_STARS - best);
    won += MAX_LEVEL_STARS - missing;
    if (missing > (next?.missing ?? 0)) next = { level, missing };
  }
  return { won, total: levels.length * MAX_LEVEL_STARS, next };
}

export function replayNote(title: string, missing: number): string {
  return missing === 1 ? `Play “${title}” again to win its last star!` : `Play “${title}” again to win ${missing} more stars!`;
}
