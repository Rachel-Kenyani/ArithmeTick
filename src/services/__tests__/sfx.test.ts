import { sfx } from "@/services/audio";

const created: { remove: jest.Mock; play: jest.Mock; seekTo: jest.Mock; replace: jest.Mock }[] = [];

// Jest moves this above the import, so the audio service gets the stand-in players.
jest.mock("expo-audio", () => ({
  setAudioModeAsync: jest.fn(() => Promise.resolve()),
  createAudioPlayer: jest.fn(() => {
    const player = { remove: jest.fn(), play: jest.fn(), seekTo: jest.fn(() => Promise.resolve()), replace: jest.fn() };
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

  it("never makes more than six players, reusing the oldest for a new sound, so Brijo's voice always has room", () => {
    for (let round = 0; round < 3; round++) {
      for (let i = 0; i < 10; i++) sfx.snap(i);
      sfx.boing();
      sfx.nudge();
    }
    expect(created.length).toBeLessThanOrEqual(6);
    expect(created.some((p) => p.replace.mock.calls.length > 0)).toBe(true);
    expect(created.every((p) => p.remove.mock.calls.length === 0)).toBe(true);
  });
});
