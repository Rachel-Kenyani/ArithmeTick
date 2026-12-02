import { sfx } from "@/services/audio";

const created: { remove: jest.Mock; play: jest.Mock; seekTo: jest.Mock }[] = [];

// Jest moves this above the import, so the audio service gets the stand-in players.
jest.mock("expo-audio", () => ({
  setAudioModeAsync: jest.fn(() => Promise.resolve()),
  createAudioPlayer: jest.fn(() => {
    const player = { remove: jest.fn(), play: jest.fn(), seekTo: jest.fn(() => Promise.resolve()) };
    created.push(player);
    return player;
  }),
}));

describe("sound effects", () => {
  beforeEach(() => {
    created.length = 0;
  });

  it("reuses the player for a sound it has just played", () => {
    sfx.click();
    sfx.click();
    expect(created).toHaveLength(1);
    expect(created[0].play).toHaveBeenCalledTimes(2);
  });

  it("keeps at most six players open, so Brijo's voice always has room", () => {
    for (let i = 0; i < 10; i++) sfx.snap(i);
    sfx.boing();
    sfx.nudge();
    const open = created.filter((p) => p.remove.mock.calls.length === 0);
    expect(open.length).toBeLessThanOrEqual(6);
    expect(created.length - open.length).toBeGreaterThan(0);
  });
});
