import { choicesFor, columnTerms, columnTotals, digitsOf, nextStep } from "../place-value/columnsLogic";
import { cratesOnTable, onesShown, splitHundreds, nextAsk } from "../place-value/hundredsLogic";
import { around, claimSlot, inside, plural, promptFor, slotsOnTable } from "../place-value/packTensLogic";
import { sameSize } from "@/features/play/games/shared/hooks/useMeasuredSize";

// Jest moves this above the imports when it runs, so the logic modules see the stand-in chart height.
jest.mock("../place-value/PlaceValueChart", () => ({ CHART_HEIGHT: 600 }));

describe("column addition logic", () => {
  it("splits numbers and totals each place with carries", () => {
    expect(digitsOf(258)).toEqual({ hundreds: 2, tens: 5, ones: 8 });
    expect(columnTotals(187, 95)).toEqual({ hundreds: 2, tens: 18, ones: 12 });
  });

  it("includes carried ones and omits a missing hundreds digit", () => {
    expect(columnTerms("tens", 187, 95)).toEqual([1, 8, 9]);
    expect(columnTerms("hundreds", 187, 95)).toEqual([1, 1]);
  });

  it("walks carry and solved steps in order", () => {
    expect(nextStep("ones", 187, 95)).toBe("carryTens");
    expect(nextStep("carryTens", 187, 95)).toBe("tens");
    expect(nextStep("tens", 187, 95)).toBe("carryHundreds");
    expect(nextStep("carryHundreds", 187, 95)).toBe("hundreds");
    expect(nextStep("hundreds", 187, 95)).toBe("solved");
  });

  it("returns safe, sorted distractors", () => {
    expect(choicesFor(12)).toEqual([2, 12, 13]);
  });
});

describe("hundreds and tens logic", () => {
  it("splits hundreds, tens, ones, and crates", () => {
    expect(splitHundreds(247)).toEqual({ hundreds: 2, tens: 4, ones: 7, crates: 24 });
  });

  it("asks place values and then solves", () => {
    expect(nextAsk("hundreds")).toBe("tens");
    expect(nextAsk("tens")).toBe("ones");
    expect(nextAsk("ones")).toBe("solved");
  });

  it("builds the nearest whole-number answer set", () => {
    expect(around(0)).toEqual([0, 1]);
    expect(around(4)).toEqual([3, 4, 5]);
  });

  it("checks generous drop zones and stable sizes", () => {
    expect(inside(100, 100, 80, 80, 40, 40)).toBe(true);
    expect(inside(200, 200, 80, 80, 40, 40)).toBe(false);
    expect(sameSize({ w: 100, h: 200 }, 100.5, 200.5)).toBe(true);
  });

  it("uses singular and plural counter words", () => {
    expect(plural("tomato", 1)).toBe("tomato");
    expect(plural("tomato", 2)).toBe("tomatoes");
    expect(plural("cap", 1)).toBe("bottle top");
    expect(plural("cap", 2)).toBe("bottle tops");
  });

  it("returns packing and solved prompts", () => {
    expect(promptFor("pack", false, 2, 3, 23)).toContain("tomato");
    expect(promptFor("pack", true, 2, 3, 23)).toContain("full crate");
    expect(promptFor("solved", false, 2, 3, 23)).toBe("2 full crates and 3 left over make 23!");
  });
});

describe("claimSlot", () => {
  it("packs each loose item once, so a double tap can't fill a crate with fewer than ten", () => {
    const packed = new Set<number>();
    expect(claimSlot(packed, 3)).toBe(true);
    expect(claimSlot(packed, 3)).toBe(false);
    expect(claimSlot(packed, 4)).toBe(true);
    expect([...packed]).toEqual([3, 4]);
  });
});

describe("cratesOnTable", () => {
  const slotsOf = (slots: { crate: number; packed: boolean }[]) => slots.map((s) => (s.packed ? "_" : s.crate));

  it("puts out the first 10 crates, and a tapped crate leaves an empty slot instead of the next one sliding in", () => {
    expect(slotsOf(cratesOnTable(24, [], "pack", 0))).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(slotsOf(cratesOnTable(24, [0, 3], "pack", 0))).toEqual(["_", 1, 2, "_", 4, 5, 6, 7, 8, 9]);
  });

  it("brings out the next 10 only once the first box has closed", () => {
    const firstTen = Array.from({ length: 10 }, (_, i) => i);
    expect(slotsOf(cratesOnTable(24, firstTen, "pack", 0))).toEqual(Array(10).fill("_"));
    expect(slotsOf(cratesOnTable(24, firstTen, "pack", 1))).toEqual([10, 11, 12, 13, 14, 15, 16, 17, 18, 19]);
  });

  it("keeps the leftover crates away until the question about them", () => {
    const twenty = Array.from({ length: 20 }, (_, i) => i);
    expect(cratesOnTable(24, twenty, "pack", 2)).toEqual([]);
    expect(cratesOnTable(24, twenty, "hundreds", 2)).toEqual([]);
    expect(slotsOf(cratesOnTable(24, twenty, "tens", 2))).toEqual([20, 21, 22, 23]);
    expect(slotsOf(cratesOnTable(24, twenty, "ones", 2))).toEqual([20, 21, 22, 23]);
  });
});

describe("onesShown", () => {
  it("shows the loose ones only from the question about them", () => {
    expect(onesShown("pack")).toBe(false);
    expect(onesShown("hundreds")).toBe(false);
    expect(onesShown("tens")).toBe(false);
    expect(onesShown("ones")).toBe(true);
    expect(onesShown("solved")).toBe(true);
  });
});

describe("slotsOnTable", () => {
  it("puts out ten at a time while packing, the next ten once a crate closes", () => {
    expect(slotsOnTable(34, "pack", 0)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(slotsOnTable(34, "pack", 2)).toEqual([20, 21, 22, 23, 24, 25, 26, 27, 28, 29]);
    expect(slotsOnTable(34, "pack", 3)).toEqual([]);
  });

  it("keeps the leftovers away until the crates are counted", () => {
    expect(slotsOnTable(34, "tens", 3)).toEqual([]);
    expect(slotsOnTable(34, "ones", 3)).toEqual([30, 31, 32, 33]);
    expect(slotsOnTable(34, "solved", 3)).toEqual([30, 31, 32, 33]);
  });
});
