import { QUARTERS, chapatiPieces, pieceGap } from "../chapatiLogic";

describe("chapatiPieces", () => {
  it("is whole before any cut", () => {
    expect(chapatiPieces([])).toEqual([]);
    expect(pieceGap([])).toBe(0);
  });

  it("splits into two halves that part sideways after a down cut", () => {
    const halves = chapatiPieces(["down"]);
    expect(halves.map((p) => [p.dx, p.dy])).toEqual([[1, 0], [-1, 0]]);
    expect(halves.map((p) => p.to - p.from)).toEqual([180, 180]);
  });

  it("splits into top and bottom halves after an across cut", () => {
    expect(chapatiPieces(["across"]).map((p) => [p.dx, p.dy])).toEqual([[0, -1], [0, 1]]);
  });

  it("splits into four quarters after both cuts, in either order", () => {
    expect(chapatiPieces(["down", "across"])).toBe(QUARTERS);
    expect(chapatiPieces(["across", "down"])).toBe(QUARTERS);
    expect(QUARTERS.map((p) => p.to - p.from)).toEqual([90, 90, 90, 90]);
  });

  it("parts further for quarters than for halves", () => {
    expect(pieceGap(["down"])).toBeGreaterThan(0);
    expect(pieceGap(["down", "across"])).toBeGreaterThan(pieceGap(["down"]));
  });
});
