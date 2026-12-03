import { choicesFor, shownBefore, stoneLabel, trackIntro, trackNumbers, trackPrompt } from "../number-track/trackLogic";

describe("number track logic", () => {
  it("lays ten stones counting back or on", () => {
    expect(trackNumbers(10, -1)).toEqual([10, 9, 8, 7, 6, 5, 4, 3, 2, 1]);
    expect(trackNumbers(30, 10)).toEqual([30, 40, 50, 60, 70, 80, 90, 100, 110, 120]);
  });

  it("offers the answer between two near numbers", () => {
    expect(choicesFor(7, -1)).toEqual([9, 7, 6]);
    expect(choicesFor(50, 10)).toEqual([60, 50, 51]);
  });

  it("words the prompt for each stage", () => {
    expect(trackPrompt(10, -1, true, true)).toBe("You counted back from 10!");
    expect(trackPrompt(10, 10, true, true)).toBe("You counted in tens!");
    expect(trackPrompt(10, -1, false, true)).toBe("What number comes next?");
    expect(trackPrompt(10, -1, false, false)).toBe("Count back from 10. Which number is missing?");
    expect(trackPrompt(10, 10, false, false)).toBe("Count on in tens. Which number is missing?");
  });

  it("introduces the track", () => {
    expect(trackIntro(10, -1)).toBe("Counting back from 10");
    expect(trackIntro(30, 10)).toBe("Counting in 10s from 30");
  });

  it("names the stone before only when it is showing", () => {
    const numbers = [10, 9, 8, 7];
    expect(shownBefore(numbers, 0, [9], [])).toBeUndefined();
    expect(shownBefore(numbers, 1, [9], [])).toBe(10);
    expect(shownBefore(numbers, 2, [9], [])).toBeUndefined();
    expect(shownBefore(numbers, 2, [9], [9])).toBe(9);
  });

  it("labels stones for a screen reader", () => {
    expect(stoneLabel({ n: 9, place: 2, gap: false, active: false })).toBe("9");
    expect(stoneLabel({ n: 9, place: 2, before: 10, gap: true, active: false })).toBe("Missing number after 10");
    expect(stoneLabel({ n: 9, place: 1, gap: true, active: true })).toBe("Missing number stone 1. Fill this one");
    expect(stoneLabel({ n: 10, place: 1, intro: "Counting back from 10", gap: false, active: false })).toBe("Counting back from 10. 10");
  });
});
