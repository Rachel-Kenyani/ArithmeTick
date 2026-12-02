import { VOICE_CLIPS } from "@/services/voice/voiceClips";

/** Every number Brijo says aloud in a level, so none falls back to the phone's own voice. */
const SPOKEN = [
  ...Array.from({ length: 14 }, (_, i) => i + 1), // counting objects, up to 6 + 7 ones in grade 3 level 4
  14, 16, 18, 20, // counting seeds in twos
  ...Array.from({ length: 10 }, (_, i) => 41 + i), // grade 2 counting back from 50
  ...Array.from({ length: 10 }, (_, i) => 130 + i * 10), // grade 3 counting on in tens
];

// The recordings are gitignored, so this only runs where they are, such as the machine that builds the app.
const hasRecordings = Object.keys(VOICE_CLIPS).length > 0;

(hasRecordings ? describe : describe.skip)("number clips", () => {
  it.each(SPOKEN)("has a recording for %i", (n) => {
    expect(VOICE_CLIPS[`num-${n}`]).toBeDefined();
  });
});
