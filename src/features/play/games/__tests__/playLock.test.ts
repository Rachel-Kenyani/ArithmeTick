import { lockOpacity } from "../shared/lockOpacity";

describe("lockOpacity", () => {
  it("dims the pieces while Brijo is reading", () => {
    expect(lockOpacity(true)).toBe(0.4);
  });

  it("restores full opacity once the board is free", () => {
    expect(lockOpacity(false)).toBe(1);
  });
});
