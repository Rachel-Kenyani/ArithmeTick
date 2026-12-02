import { formatLeft } from "@/components/top-bar/format";

describe("formatLeft", () => {
  it("shows whole minutes, rounded up, so it can't read as a clock time", () => {
    expect(formatLeft(15 * 60)).toBe("15 min");
    expect(formatLeft(14 * 60 + 1)).toBe("15 min");
    expect(formatLeft(60)).toBe("1 min");
  });

  it("counts seconds in the last minute and never goes below zero", () => {
    expect(formatLeft(59)).toBe("59 sec");
    expect(formatLeft(0)).toBe("0 sec");
    expect(formatLeft(-5)).toBe("0 sec");
  });
});
