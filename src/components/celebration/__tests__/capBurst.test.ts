const burst = require("../../../../assets/lottie/cap-burst.json");

describe("cap burst animation", () => {
  it("is a short, square Lottie file", () => {
    expect(burst.w).toBe(burst.h);
    expect(burst.op / burst.fr).toBeLessThanOrEqual(1.2);
  });

  it("is made of bottle tops and leaves, not sparkles", () => {
    const kinds = new Set(burst.layers.map((l: { nm: string }) => l.nm.split("-")[0]));
    expect([...kinds].sort()).toEqual(["gold", "leaf", "purple", "teal"]);
  });

  it("starts every piece at the centre and ends it fully faded", () => {
    for (const layer of burst.layers) {
      expect(layer.ks.p.k[0].s.slice(0, 2)).toEqual([burst.w / 2, burst.h / 2]);
      expect(layer.ks.o.k.at(-1).s).toBe(0);
    }
  });
});
