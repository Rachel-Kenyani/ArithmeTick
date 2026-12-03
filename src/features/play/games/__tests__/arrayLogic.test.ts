import { answerChoices, boardLine, buildPitch, missKind, missLine, normalizePuzzle, recountLine, resumeArray, showLine } from "../array-multiplication/logic";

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

describe("board helpers", () => {
  const pz = normalizePuzzle(3, 4);

  it("speaks only when building or asking", () => {
    expect(boardLine("build", pz, "g3-l01")).toEqual({ text: "Build 3 rows of 4. Drag the corner, then tap Done.", clip: "g3-l01-build" });
    expect(boardLine("answer", pz, "g3-l01")?.clip).toBe("g3-l01-how");
    expect(boardLine("show", pz, "g3-l01")).toBeNull();
    expect(boardLine("locked", pz, "g3-l01")).toBeNull();
    expect(boardLine("solved", pz, "g3-l01")).toBeNull();
  });

  it("resumes to the answer step or the saved dimensions, clamped", () => {
    expect(resumeArray(undefined)).toEqual({ answering: false, dims: { rows: 1, cols: 1 } });
    expect(resumeArray({ misses: 0, regrouping: true })).toEqual({ answering: true, dims: { rows: 1, cols: 1 } });
    expect(resumeArray({ misses: 1, rows: 9, cols: 0 })).toEqual({ answering: false, dims: { rows: 5, cols: 1 } });
  });

  it("keeps the seed pitch between 26 and 72", () => {
    expect(buildPitch(0, 0, 40)).toBe(26);
    expect(buildPitch(2000, 2000, 40)).toBe(72);
    expect(buildPitch(340, 1000, 40)).toBe(50);
  });
});
