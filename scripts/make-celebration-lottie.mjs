// Builds assets/lottie/cap-burst.json: the celebration burst, made of the game's own bottle tops and leaves instead of
// generic sparkles. The caps use the same colours as CapFace. Run with `node scripts/make-celebration-lottie.mjs`.
import { mkdirSync, writeFileSync } from "node:fs";

const FPS = 60;
const END = 66; // 1.1 seconds
const SIZE = 300;
const C = SIZE / 2;

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).concat(1);
const CAPS = {
  teal: { base: "#0B867D", disc: "#2AAA9F", stroke: "#003B37" },
  purple: { base: "#7A4EB5", disc: "#9D73D3", stroke: "#2E1850" },
  gold: { base: "#FFC107", disc: "#FFE27F", stroke: "#8A6100" },
};
const LEAF = { fill: "#79AE2D", stroke: "#3F6212" };

const still = (k) => ({ a: 0, k });
const ease = { o: { x: [0.2], y: [0.9] }, i: { x: [0.4], y: [1] } };
const keys = (frames) => ({
  a: 1,
  k: frames.map(([t, s], n) => (n === frames.length - 1 ? { t, s } : { t, s, ...ease })),
});
const transform = () => ({ ty: "tr", p: still([0, 0]), a: still([0, 0]), s: still([100, 100]), r: still(0), o: still(100) });
const fill = (c) => ({ ty: "fl", c: still(hex(c)), o: still(100), r: 1 });
const stroke = (c, w) => ({ ty: "st", c: still(hex(c)), o: still(100), w: still(w), lc: 2, lj: 2 });
const path = (v) => ({ ty: "sh", ks: still({ c: true, v, i: v.map(() => [0, 0]), o: v.map(() => [0, 0]) }) });

/** A bottle top: a crimped rim with a lighter disc inside, like the ones children drag onto the board. */
function cap(colors, r) {
  const teeth = 14;
  const rim = Array.from({ length: teeth * 2 }, (_, i) => {
    const a = (i / (teeth * 2)) * Math.PI * 2;
    const rr = i % 2 === 0 ? r : r * 0.86;
    return [rr * Math.cos(a), rr * Math.sin(a)];
  });
  return [
    { ty: "gr", it: [{ ty: "el", p: still([0, 0]), s: still([r * 1.2, r * 1.2]) }, fill(colors.disc), transform()] },
    { ty: "gr", it: [path(rim), stroke(colors.stroke, 2), fill(colors.base), transform()] },
  ];
}

/** A leaf from the map's bushes: two curves meeting at the tips, with a vein. */
function leaf(len) {
  const h = len / 2;
  const w = len * 0.28;
  const outline = {
    ty: "sh",
    ks: still({ c: true, v: [[0, -h], [0, h]], i: [[-w, h * 0.6], [w, -h * 0.6]], o: [[w, h * 0.6], [-w, -h * 0.6]] }),
  };
  return [
    { ty: "gr", it: [path([[0, -h * 0.7], [0, h * 0.8]]), stroke(LEAF.stroke, 1.6), transform()] },
    { ty: "gr", it: [outline, stroke(LEAF.stroke, 2), fill(LEAF.fill), transform()] },
  ];
}

const PIECES = [
  ["teal", 15], ["leaf", 26], ["purple", 13], ["gold", 12], ["teal", 12], ["leaf", 22],
  ["purple", 15], ["teal", 14], ["gold", 13], ["leaf", 24], ["purple", 12], ["teal", 13],
];

const layers = PIECES.map(([kind, size], i) => {
  const angle = (i / PIECES.length) * Math.PI * 2 - Math.PI / 2 + (i % 2 ? 0.18 : -0.12);
  const dist = 78 + (i % 3) * 18;
  const out = [C + Math.cos(angle) * dist, C + Math.sin(angle) * dist];
  const fall = [out[0] + Math.cos(angle) * 10, out[1] + 46 + (i % 4) * 6];
  const delay = (i % 3) * 3;
  const spin = (i % 2 ? 1 : -1) * (140 + (i % 4) * 40);
  return {
    ddd: 0, ind: i + 1, ty: 4, nm: `${kind}-${i}`, sr: 1, ao: 0, ip: 0, op: END, st: 0, bm: 0,
    ks: {
      o: keys([[0, 100], [44, 100], [END, 0]]),
      r: keys([[delay, 0], [END, spin]]),
      p: keys([[delay, [C, C, 0]], [delay + 24, [...out, 0]], [END, [...fall, 0]]]),
      a: still([0, 0, 0]),
      s: keys([[delay, [0, 0, 100]], [delay + 10, [115, 115, 100]], [delay + 24, [100, 100, 100]], [END, [70, 70, 100]]]),
    },
    shapes: kind === "leaf" ? leaf(size) : cap(CAPS[kind], size),
  };
});

const animation = { v: "5.7.4", nm: "cap-burst", fr: FPS, ip: 0, op: END, w: SIZE, h: SIZE, ddd: 0, assets: [], layers };
mkdirSync("assets/lottie", { recursive: true });
writeFileSync("assets/lottie/cap-burst.json", JSON.stringify(animation));
console.log(`assets/lottie/cap-burst.json: ${layers.length} pieces, ${END} frames`);
