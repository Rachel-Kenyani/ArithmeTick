import { narration } from "@/services/voice/narration";

type StatusListener = (status: { isLoaded?: boolean; didJustFinish?: boolean }) => void;
type FakePlayer = { play: jest.Mock; pause: jest.Mock; remove: jest.Mock; duration: number; currentTime: number; finish: () => void; load: () => void };

const players: FakePlayer[] = [];

// Jest moves this above the import, so narration gets stand-in players it can chain.
jest.mock("expo-audio", () => ({
  createAudioPlayer: jest.fn(() => {
    let listener: StatusListener = () => {};
    const player = {
      play: jest.fn(),
      pause: jest.fn(),
      remove: jest.fn(),
      duration: 0.8,
      currentTime: 0,
      addListener: (_event: string, fn: StatusListener) => {
        listener = fn;
      },
      finish: () => listener({ isLoaded: true, didJustFinish: true }),
      load: () => listener({ isLoaded: true }),
    };
    players.push(player);
    return player;
  }),
}));
// The recordings are gitignored, so CI has none; this stand-in list lets the test run anywhere.
jest.mock("@/services/voice/voiceClips", () => ({
  VOICE_CLIPS: { "num-50": 50, "num-49": 49, "num-48": 48 },
  VOICE_WORDS: {},
  GREETING: "opener-2",
  levelClip: (grade: number, level: number, part: string) => `g${grade}-l${String(level).padStart(2, "0")}-${part}`,
}));
jest.mock("expo-speech", () => ({ speak: jest.fn(), stop: jest.fn(() => Promise.resolve()) }));

describe("narration.count", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    players.length = 0;
  });

  it("starts each number only after the one before has finished, so no number is cut short", () => {
    narration.count([50, 49, 48]);
    expect(players).toHaveLength(3);
    players[0].load();
    expect(players[0].play).toHaveBeenCalled();
    expect(players[1].play).not.toHaveBeenCalled();

    players[1].load();
    expect(players[1].play).not.toHaveBeenCalled();

    players[0].finish();
    jest.runOnlyPendingTimers();
    players[1].load();
    expect(players[1].play).toHaveBeenCalled();
    expect(players[0].pause).not.toHaveBeenCalled();
  });
});
