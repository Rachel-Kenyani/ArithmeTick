import { missingStarsNote, starsFor } from "@/data/stars";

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
