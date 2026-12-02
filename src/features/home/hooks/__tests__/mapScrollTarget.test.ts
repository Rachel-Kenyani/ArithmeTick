import { mapScrollTarget } from "@/features/home/hooks/mapScrollTarget";

const base = { focusY: 1400, mapTop: 0, regionHeight: 600, contentHeight: 2000, allDone: false };

describe("mapScrollTarget", () => {
  it("waits until the focus, the map and the visible region are all measured", () => {
    expect(mapScrollTarget({ ...base, focusY: null })).toBeNull();
    expect(mapScrollTarget({ ...base, mapTop: null })).toBeNull();
    expect(mapScrollTarget({ ...base, regionHeight: 0 })).toBeNull();
  });

  it("centres the focused level once the map is full height", () => {
    expect(mapScrollTarget(base)).toEqual({ y: 1122, reachable: true });
  });

  it("keeps trying while the map is still growing, so level 1 isn't left below the screen", () => {
    expect(mapScrollTarget({ ...base, contentHeight: 900 })).toEqual({ y: 300, reachable: false });
  });

  it("shows the bottom of the map when the first level sits near the end", () => {
    expect(mapScrollTarget({ ...base, focusY: 1950 })).toEqual({ y: 1400, reachable: true });
  });

  it("goes to the top when every level is done", () => {
    expect(mapScrollTarget({ ...base, allDone: true })).toEqual({ y: 0, reachable: true });
  });
});
