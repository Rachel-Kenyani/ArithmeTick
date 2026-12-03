import {
  choicesFor,
  clampTakeAway,
  itemName,
  paletteFor,
  withFx,
} from "../take-away/takeAwayLogic";

describe("clampTakeAway", () => {
  it("keeps start in 2..10 and away leaving at least one", () => {
    expect(clampTakeAway(20, 20)).toEqual({ start: 10, away: 9, left: 1 });
    expect(clampTakeAway(0, 0)).toEqual({ start: 2, away: 1, left: 1 });
    expect(clampTakeAway(7.4, 2.6)).toEqual({ start: 7, away: 3, left: 4 });
  });
});

describe("choicesFor", () => {
  it("includes the answer, sorted, at most three, never above start", () => {
    expect(choicesFor(4, 7)).toEqual([3, 4, 5]);
    expect(choicesFor(1, 5)).toEqual([0, 1, 2]);
    const c = choicesFor(6, 7);
    expect(c).toContain(6);
    expect(c.length).toBeLessThanOrEqual(3);
    expect(Math.max(...c)).toBeLessThanOrEqual(7);
  });
});

describe("withFx", () => {
  it("bumps n per id and does not mutate the previous map", () => {
    const first = withFx({}, [2, 3], "count", (i) => i * 10, (i) => i + 1);
    expect(first[3]).toEqual({ kind: "count", n: 1, delayMs: 10, label: 2 });
    const second = withFx(first, [3], "count", () => 0);
    expect(second[3]?.n).toBe(2);
    expect(second[3]?.label).toBeUndefined();
    expect(first[3]?.n).toBe(1);
    expect(second[2]).toBe(first[2]);
  });
});

describe("naming", () => {
  it("names caps as bottle tops and capitalises other items", () => {
    expect(itemName("cap")).toBe("Bottle top");
  });

  it("repeats purple every third counter", () => {
    expect([0, 1, 2, 3, 5].map(paletteFor)).toEqual([
      "teal",
      "teal",
      "purple",
      "teal",
      "purple",
    ]);
  });
});
