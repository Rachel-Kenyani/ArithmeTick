export function clockExplanation(hour: number, half: boolean): string {
  if (half) return `The long hand is on 6, so it's half past. The short hand has just passed ${hour}. It's half past ${hour}!`;
  return `The long hand is on 12, so it's o'clock. The short hand is on ${hour}. It's ${hour} o'clock!`;
}

export type ClockStage = "minute" | "hour";

/** Steps always run long hand (minute) first, then short hand (hour). */
export const CLOCK_STEPS: readonly ClockStage[] = ["minute", "hour"];

export function clockMinuteTarget(half: boolean): number {
  return half ? 6 : 12;
}

export function clockStepPrompt(hour: number, half: boolean, stage: ClockStage): string {
  if (stage === "minute") {
    return `Make it ${half ? `half past ${hour}` : `${hour} o'clock`}. First, tap ${clockMinuteTarget(half)} to move the long hand.`;
  }
  return "Now tap the hour to move the short hand.";
}
