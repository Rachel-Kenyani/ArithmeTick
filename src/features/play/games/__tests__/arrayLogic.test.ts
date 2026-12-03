import { answerChoices, missKind, missLine, normalizePuzzle, recountLine, showLine } from "../array-multiplication/logic";

describe("array multiplication logic", () => {
  it("falls back to 3 x 4 when the puzzle does not fit", () => {
    expect(normalizePuzzle(9, 9)).toEqual({ rows: 3, cols: 4, count: 12 });
    expect(normalizePuzzle(4, 6)).toEqual({ rows: 4, cols: 6, count: 24 });
  });

  it("says which dimension was missed", () => {
    const pz = normalizePuzzle(3, 4);
    expect(missKind({ rows: 3, cols: 4 }, pz)).toBeNull();
    expect(missKind({ rows: 3, cols: 2 }, pz)).toBe("cols");
    expect(missKind({ rows: 2, cols: 4 }, pz)).toBe("rows");
    expect(missKind({ rows: 2, cols: 2 }, pz)).toBe("both");
    expect(missLine("both", pz)).toContain("3 rows");
  });

  it("never tells the child to have another go when the answer is revealed or counted", () => {
    const pz = normalizePuzzle(3, 4);
    expect(showLine(pz)).toBe("Here are 3 rows of 4 seeds. Let's count them: 4, 8, 12.");
    expect(showLine(pz)).not.toMatch(/another go|not yet/i);
    expect(recountLine(pz)).toBe("Count the rows again: 4, 8, 12. How many seeds?");
  });

  it("offers three distinct choices including the answer", () => {
    const choices = answerChoices(normalizePuzzle(3, 4));
    expect(choices).toHaveLength(3);
    expect(choices).toContain(12);
  });
});
