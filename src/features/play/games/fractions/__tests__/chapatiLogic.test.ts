import { QUARTERS, chapatiPieces, chapatiPrompt, cutLabel, edges, fractionChoices, pieceGap, strokeCut, wedge } from "../chapatiLogic";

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

describe("chapati helpers", () => {
  it("labels the board by how many cuts were made", () => {
    expect(cutLabel(0)).toBe("not cut yet");
    expect(cutLabel(1)).toBe("cut into 2 equal pieces");
    expect(cutLabel(2)).toBe("cut into 4 equal pieces");
  });

  it("offers the answer with two other denominators, smallest first", () => {
    expect(fractionChoices(4).map((f) => f.bottom)).toEqual([2, 3, 4]);
    expect(fractionChoices(8).map((f) => f.bottom)).toEqual([2, 3, 8]);
    expect(fractionChoices(2).map((f) => f.bottom)).toEqual([2, 3, 4]);
    expect(fractionChoices(4).every((f) => f.top === 1)).toBe(true);
  });

  it("words the prompt for each step", () => {
    expect(chapatiPrompt("solved", 4)).toBe("1 out of 4 equal pieces is 1 quarter!");
    expect(chapatiPrompt("name", 4)).toContain("What fraction");
    expect(chapatiPrompt("cut", 4)).toContain("dashed line");
  });

  it("reads a long, straight stroke through the middle as a cut", () => {
    expect(strokeCut({ x1: 0, y1: -90, x2: 5, y2: 90 }, 100)).toBe("down");
    expect(strokeCut({ x1: -90, y1: 2, x2: 90, y2: -3 }, 100)).toBe("across");
  });

  it("ignores short, slanted or off-centre strokes", () => {
    expect(strokeCut({ x1: 0, y1: -20, x2: 0, y2: 20 }, 100)).toBeNull();
    expect(strokeCut({ x1: -90, y1: -90, x2: 90, y2: 90 }, 100)).toBeNull();
    expect(strokeCut({ x1: 80, y1: -90, x2: 80, y2: 90 }, 100)).toBeNull();
  });

  it("draws a wedge and its edges from the centre", () => {
    expect(wedge(10, 0, 90)).toMatch(/^M0 0L10 0A10 10 0 0 1 /);
    expect(edges(10, 0, 90)).toMatch(/^M10 0L0 0L/);
  });
});
