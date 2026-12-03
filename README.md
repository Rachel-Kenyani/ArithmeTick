# ArithmeTick 🦉

A playful maths adventure for kids aged 5–8. Explorers follow **Brijo the owl** along a jungle trail,
unlocking levels by solving hands-on number puzzles: ten-frames, balance scales and arrays.

Built with **Expo SDK 58**, **React Native 0.88**, **TypeScript** and **Reanimated 4**.
A mobile port of the ArithmeTick web app.

<!-- markdownlint-disable MD033 -->
<p align="center">
  <img src="assets/splash-icon.png" width="320" alt="ArithmeTick logo" />
</p>
<!-- markdownlint-enable MD033 -->

## Features

- **Animated splash**: a 14-frame intro with sound, haptics and a reduced-motion version
- **Family accounts**: sign up / log in, email or phone verification, password reset
- **Up to 4 explorers per family**, each with an avatar, grade and progress
- **Level map**: a winding jungle trail with unlock animations, stars and screen-time limits
- **Grade 1 ten-frame game**: drag-and-drop bottle caps with gestures and haptics
- **Accessibility first**: screen-reader labels, WCAG AA contrast, Dynamic Type, Reduce Motion support

## Getting started

Requires Node 20+ and Yarn.

    yarn install
    npx expo start          # press i (iOS simulator) or a (Android), or scan with Expo Go

Native changes (icons, splash, native modules) need a development build:

    npx expo run:ios        # or run:android
    # or: npx eas-cli build --profile development

## Scripts

| Command | What it does |
| --- | --- |
| `npx expo start` | Start the dev server |
| `npm run lint` | Lint (warnings fail) |
| `npm run typecheck` | Type-check |
| `npm test` / `npm run test:watch` | Run tests |
| `npm run check` | Type-check, lint and test |
| `npm run sfx` | Re-render sound effects to `assets/sfx/` |
| `npm run lottie` | Rebuild the celebration Lottie |
| `npm run voice-clips` | Rebuild voice clip timings. Needs ffmpeg and whisper-cli on PATH (or set `FFMPEG` / `WHISPER_CLI`) and a ggml model at `~/.cache/whisper/ggml-base.en.bin` (or set `WHISPER_MODEL`). `-- --relabel` fixes words without transcribing |

## Project structure

Feature-based, with small focused files (~150 lines).

    src/
      app/          expo-router routes (thin re-exports of feature screens)
      features/     splash · auth · profiles · home · play (each with screens/components/hooks/utils)
      components/   shared UI kit, Brijo mascot, backdrops
      state/        persisted app store (AsyncStorage)
      services/     audio, screen hand-offs
      data/ types/ utils/ constants/ theme/

Import with the `@/` alias, e.g. `import Button from "@/components/ui/Button"`.

## Tech stack

Expo Router · React Native Reanimated & Worklets · Gesture Handler · react-native-svg ·
expo-audio · expo-haptics · AsyncStorage

## Roadmap

- [x] Grade 3 (Array Multiplication) board
- [ ] Grade 2 boards: place value done; number track, groups, halves and clock still to build
- [ ] Level celebration, physical quests, badge medallion
- [ ] Badges and Leaderboard tabs
- [ ] Native Google Sign-In and Sign in with Apple

### Voice recordings

Brijo's voice recordings (`assets/voice/`) are **© Rachel Kenyani. All rights reserved.** They are not included in this repository, and may not be copied, redistributed, modified or used in other projects without written permission. Forks and clones of this repository fall back to the phone's text-to-speech.

## License

Copyright (c) 2026 Rachel Kenyani. All rights reserved.

This repository is shared for portfolio and viewing purposes only. Unauthorized copying, modification, distribution, or commercial use of this software, via any medium, is strictly prohibited.
