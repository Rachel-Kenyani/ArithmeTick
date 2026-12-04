import { answerSummary, claimGive, clipFor, firstStep, looseCellFor, needsOpening, promptFor, answerShown } from "../place-value/takeFromTensLogic";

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

describe("firstStep", () => {
  it("gives crates first when the take-away has tens", () => {
    expect(firstStep(53, 21)).toBe("giveCrates");
  });
  it("goes straight to the ones when there are enough loose", () => {
    expect(firstStep(58, 3)).toBe("giveOnes");
  });
  it("opens a crate when the loose ones fall short", () => {
    expect(firstStep(52, 7)).toBe("open");
  });
});

describe("promptFor", () => {
  const facts = { item: "orange" as const, cratesToGive: 1, onesToGive: 7, full: 4, loose: 2, answer: 45 };
  it("words each step for the child", () => {
    expect(promptFor("giveCrates", facts)).toBe("Give Brijo 1 full crate. Tap a full crate.");
    expect(promptFor("open", facts)).toBe("Brijo needs 7 oranges. There are only 2 left over, so Brijo opens a full crate.");
    expect(promptFor("open", { ...facts, loose: 1 })).toContain("There is only 1 left over");
    expect(promptFor("giveOnes", facts)).toBe("Tap 7 oranges to give to Brijo.");
    expect(promptFor("tens", facts)).toBe("How many full crates are left?");
    expect(promptFor("ones", facts)).toBe("How many oranges are left over?");
    expect(promptFor("solved", facts)).toBe("4 full crates and 2 loose oranges make 45!");
  });
  it("pluralises crates for more than one", () => {
    expect(promptFor("giveCrates", { ...facts, cratesToGive: 3 })).toBe("Give Brijo 3 full crates. Tap a full crate.");
  });
});

describe("clipFor", () => {
  it("prefixes per-level clips and leaves solved silent", () => {
    expect(clipFor("giveCrates", "g2-l03")).toBe("g2-l03-crates");
    expect(clipFor("open", "g2-l03")).toBe("g2-l03-open");
    expect(clipFor("giveOnes", "g2-l03")).toBe("g2-l03-give");
    expect(clipFor("tens", "g2-l03")).toBe("pv-crates-left");
    expect(clipFor("ones", "g2-l03")).toBe("g2-l03-leftover");
    expect(clipFor("solved", "g2-l03")).toBe("");
  });
});

describe("looseCellFor", () => {
  it("falls back before the board is measured", () => {
    expect(looseCellFor(null, 48)).toBe(44);
  });
  it("is capped at 52 and floored just under a tap target", () => {
    expect(looseCellFor({ w: 2000, h: 2000 }, 48)).toBe(52);
    expect(looseCellFor({ w: 100, h: 100 }, 48)).toBe(44);
  });
  it("shrinks to fit the width on a narrow board", () => {
    expect(looseCellFor({ w: 300, h: 800 }, 48)).toBe(46);
  });
});

describe("answerShown", () => {
  it("fills the tens digit once the crates are counted, then the whole answer", () => {
    expect(answerShown(27, false, false)).toBe("?");
    expect(answerShown(27, false, true)).toBe("2?");
    expect(answerShown(27, true, true)).toBe(27);
  });
});

describe("open-a-crate line", () => {
  it("stays the same after the crate opens, so Brijo doesn't read it again", () => {
    const facts = { item: "flower" as const, cratesToGive: 1, onesToGive: 8, full: 3, answer: 27 };
    expect(promptFor("open", { ...facts, loose: 5 })).toBe(promptFor("open", { ...facts, loose: 15 }));
  });
});
