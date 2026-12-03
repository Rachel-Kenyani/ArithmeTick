import { answerSummary, claimGive, needsOpening } from "../place-value/packTensLogic";

jest.mock("../place-value/PlaceValueChart", () => ({ CHART_HEIGHT: 600 }));

describe("claimGive", () => {
  it("lets each give through once and refuses double taps past the limit", () => {
    const given = { current: 0 };
    expect(claimGive(given, 1)).toBe(true);
    expect(claimGive(given, 1)).toBe(false);
    expect(given.current).toBe(1);
  });

  it("allows exactly the number asked for", () => {
    const given = { current: 0 };
    const results = Array.from({ length: 10 }, () => claimGive(given, 8));
    expect(results.filter(Boolean)).toHaveLength(8);
  });
});

describe("needsOpening", () => {
  it("opens a crate only when there are too few loose items", () => {
    expect(needsOpening(5, 8)).toBe(true);
    expect(needsOpening(8, 8)).toBe(false);
    expect(needsOpening(2, 7)).toBe(true);
  });
});

describe("answerSummary", () => {
  it("shows 27 as 2 full crates and 7 loose flowers", () => {
    expect(answerSummary(2, 7, "flower")).toBe("2 full crates and 7 loose flowers");
  });
  it("uses singular forms", () => {
    expect(answerSummary(1, 1, "flower")).toBe("1 full crate and 1 loose flower");
  });
});
