import { CLOCK_STEPS, clockExplanation, clockMinuteTarget, clockStepPrompt } from "../clockLogic";

describe("clock step order", () => {
  it("moves the long hand before the short hand", () => {
    expect(CLOCK_STEPS).toEqual(["minute", "hour"]);
  });

  it("targets 12 for o'clock and 6 for half past", () => {
    expect(clockMinuteTarget(false)).toBe(12);
    expect(clockMinuteTarget(true)).toBe(6);
  });

  it("asks for the long hand first, in o'clock and half past levels", () => {
    expect(clockStepPrompt(3, false, "minute")).toBe("Make it 3 o'clock. First, tap a number to move the long hand.");
    expect(clockStepPrompt(4, true, "minute")).toBe("Make it half past 4. First, tap a number to move the long hand.");
  });

  it("asks for the short hand second", () => {
    expect(clockStepPrompt(3, false, "hour")).toBe("Now tap the hour to move the short hand.");
    expect(clockStepPrompt(4, true, "hour")).toBe("Now tap the hour to move the short hand.");
  });

  it("explains the long hand before the short hand", () => {
    for (const half of [false, true]) {
      const text = clockExplanation(4, half);
      expect(text.indexOf("long hand")).toBeLessThan(text.indexOf("short hand"));
    }
  });
});
