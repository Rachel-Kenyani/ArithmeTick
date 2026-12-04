import { useState, useSyncExternalStore } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import HeroPop from "@/features/play/components/HeroPop";
import LevelCelebrationModal from "@/features/play/components/LevelCelebrationModal";
import LevelContent from "@/features/play/components/LevelContent";
import { PlayLockProvider } from "@/features/play/games/shared/playLock";
import StoryIntro from "@/features/play/components/StoryIntro";
import { sceneFor, storyFor, treasureCount } from "@/data/stories";
import ScreenTimeSheet from "@/features/play/components/ScreenTimeSheet";
import TryAgainPill from "@/features/play/components/TryAgainPill";
import { usePlaySession } from "@/features/play/hooks/usePlaySession";
import { gutterFor } from "@/features/play/utils/playFormat";
import SplashBackdrop from "@/components/backdrops/SplashBackdrop";
import { ScaledFill } from "@/components/ui/Scaled";
import AppTopBar from "@/components/top-bar/AppTopBar";
import InfoBanner from "@/components/top-bar/InfoBanner";
import { levelCount, type LevelDef } from "@/data/levels";
import type { ChildProfile } from "@/types/models";
import { GRADE_META } from "@/types/domain";
import { colors } from "@/theme";
import { useCalmMotion } from "@/hooks/useCalm";
import { narration } from "@/services/voice/narration";

export default function PlaySession({ profile, level }: Readonly<{ profile: ChildProfile; level: LevelDef }>) {
  const reduced = useCalmMotion();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const {
    secondsLeft,
    isQuest,
    levelNumber,
    palActive,
    engagePal,
    handleAttempt,
    draft,
    handleDraft,
    completion,
    celebrating,
    timeUp,
    missedAt,
    handleComplete,
    heroPop,
    handleHighFive,
    goHome,
  } = usePlaySession(profile, level);

  const meta = GRADE_META[profile.grade];
  const story = storyFor(level.grade, level.number);
  const [storyOpen, setStoryOpen] = useState(!isQuest && story !== null);
  const inert = celebrating || timeUp;
  const instructing = useSyncExternalStore(narration.subscribeInstructing, narration.isInstructing);
  const sm = width >= 640;
  const gutter = gutterFor(width);

  return (
    <SplashBackdrop>
      <View
        style={styles.shell}
        pointerEvents={inert ? "none" : "auto"}
        accessibilityElementsHidden={inert}
        importantForAccessibility={inert ? "no-hide-descendants" : "auto"}
      >
        <AppTopBar backLabel="Back to map" onBack={goHome} stars={profile.stars} secondsLeft={secondsLeft} timePaused={isQuest} />
        <InfoBanner tag={`Level ${levelNumber}`} title={level.title} spoken={`Level ${levelNumber}: ${level.title}`} onReplay={story && !isQuest ? () => setStoryOpen(true) : undefined} />

        <View
          style={[
            styles.main,
            {
              paddingTop: sm ? 16 : 12,
              paddingLeft: Math.max(gutter, insets.left),
              paddingRight: Math.max(gutter, insets.right),
              paddingBottom: insets.bottom + (sm ? 20 : 14),
            },
          ]}
        >
          <Animated.View
            accessibilityLabel={isQuest ? `Level ${levelNumber}: ${level.title}` : `Level ${levelNumber}: ${meta.mechanic} play area`}
            testID={`play-mat-g${profile.grade}-l${levelNumber}-pal-${palActive ? "on" : "off"}`}
            style={styles.mat}
            entering={reduced ? undefined : FadeIn.duration(300)}
            pointerEvents={instructing ? "none" : "auto"}
          >
            <ScaledFill>
              <PlayLockProvider locked={instructing}>
                <LevelContent level={level} palActive={palActive} waiting={storyOpen} onStruggle={engagePal} onAttempt={handleAttempt} onDone={handleComplete} draft={draft} onDraft={handleDraft} />
              </PlayLockProvider>
            </ScaledFill>
          </Animated.View>
          {missedAt !== null && !celebrating ? <TryAgainPill key={missedAt} reduced={reduced} /> : null}
        </View>
      </View>

      {storyOpen && story ? <StoryIntro story={story} grade={level.grade} level={level.number} scene={sceneFor(story, level)} onStart={() => setStoryOpen(false)} onBack={goHome} /> : null}

      <LevelCelebrationModal
        treasure={story}
        treasureCount={treasureCount(level)}
        questTask={level.kind === "quest" ? level.task : undefined}
        open={celebrating}
        grade={profile.grade}
        levelNumber={levelNumber}
        levelTitle={level.title}
        isQuest={isQuest}
        badge={completion?.newBadges[0] ?? null}
        starsEarned={completion?.starsEarned ?? 0}
        bestStars={completion?.bestStars ?? 0}
        nextLabel={levelNumber >= levelCount(level.grade) ? "Back to map" : "Next level"}
        reduced={reduced}
        onHighFive={handleHighFive}
        onClaim={goHome}
      />

      <HeroPop badge={celebrating ? heroPop : null} reduced={reduced} top={insets.top + 10} />

      {timeUp ? <ScreenTimeSheet onBack={goHome} reduced={reduced} /> : null}
    </SplashBackdrop>
  );
}

const styles = StyleSheet.create({
  shell: { flex: 1, minHeight: 0 },
  main: { flex: 1, minHeight: 0, width: "100%", maxWidth: 1152, alignSelf: "center" },
  mat: {
    flex: 1,
    minHeight: 0,
    overflow: "hidden",
    borderRadius: 24,
    borderWidth: 4,
    borderColor: "rgba(0,79,74,0.2)",
    backgroundColor: colors.atMint,
  },
});
