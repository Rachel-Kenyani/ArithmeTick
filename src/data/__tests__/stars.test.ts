import { levelsForGrade } from "@/data/levels";
import { gradeStars, missingStarsNote, replayNote, starsFor } from "@/data/stars";

describe("starsFor", () => {
  it("gives 3 for a clean play, 2 for a couple of mistakes, 1 with help or many mistakes", () => {
    expect(starsFor({ misses: 0, helped: false }, false)).toBe(3);
    expect(starsFor({ misses: 2, helped: false }, false)).toBe(2);
    expect(starsFor({ misses: 3, helped: false }, false)).toBe(1);
    expect(starsFor({ misses: 0, helped: true }, false)).toBe(1);
  });

  it("gives 3 for Move & Play levels and when there's no record", () => {
    expect(starsFor({ misses: 5, helped: true }, true)).toBe(3);
    expect(starsFor(undefined, false)).toBe(3);
  });
});

describe("missingStarsNote", () => {
  it("invites the child back for the stars still to win", () => {
    expect(missingStarsNote(3)).toBeNull();
    expect(missingStarsNote(2)).toBe("Play again to win the last star!");
    expect(missingStarsNote(1)).toBe("Play again to win 2 more stars!");
  });
});

describe("gradeStars", () => {
  const levels = levelsForGrade(1);

  it("counts the best stars and points to the first level with the most left to win", () => {
    const stars = gradeStars(levels, { "g1-l2": 2, "g1-l4": 1, "g1-l7": 1 });
    expect(stars.won).toBe(22);
    expect(stars.total).toBe(27);
    expect(stars.next?.level.number).toBe(4);
    expect(stars.next?.missing).toBe(2);
  });

  it("has no next level when every star is won", () => {
    const all = Object.fromEntries(levels.map((l) => [`g1-l${l.number}`, 3]));
    expect(gradeStars(levels, all)).toEqual({ won: 27, total: 27, next: null });
  });

  it("counts a level finished before stars were recorded as 3, and ignores other grades", () => {
    expect(gradeStars(levels, undefined).next).toBeNull();
    expect(gradeStars(levels, { "g2-l1": 1 }).won).toBe(27);
  });
});

describe("replayNote", () => {
  it("names the level and the stars left", () => {
    expect(replayNote("Take away 2", 1)).toBe("Play “Take away 2” again to win its last star!");
    expect(replayNote("Take away 2", 2)).toBe("Play “Take away 2” again to win 2 more stars!");
  });
});
