import { useCallback, useEffect, useState } from "react";
import { ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import { useIsFocused } from "expo-router";
import { StatusBar } from "expo-status-bar";

import GradeCompleteCard from "@/features/home/components/GradeCompleteCard";
import AppTopBar from "@/components/top-bar/AppTopBar";
import InfoBanner from "@/components/top-bar/InfoBanner";
import LevelMap from "@/features/home/components/level-map/LevelMap";
import BottomNav from "@/features/home/components/BottomNav";
import { useMapAutoScroll } from "@/features/home/hooks/useMapAutoScroll";
import { useMapUnlock } from "@/features/home/hooks/useMapUnlock";
import { useNavigateOnce } from "@/features/home/hooks/useNavigateOnce";
import SplashBackdrop, { HOME_BACKGROUND } from "@/components/backdrops/SplashBackdrop";
import { levelCount, levelsForGrade, type LevelDef } from "@/data/levels";
import { gradeStars } from "@/data/stars";
import type { ChildProfile } from "@/types/models";
import { ROUTES } from "@/constants/routes";
import { actions, useActiveProfile, useScreenTimeRemaining } from "@/state/store";
import { GRADE_META } from "@/types/domain";
import { useGuard } from "@/hooks/useGuard";

const celebratedGrades = new Set<string>();

const SHORT_SCREEN_MAX_HEIGHT = 520;

export default function HomePage() {
  const ready = useGuard("profile");
  const profile = useActiveProfile();

  useEffect(() => {
    actions.ensureToday();
  }, []);

  if (!ready || !profile) return <SplashBackdrop source={HOME_BACKGROUND} />;
  return <HomeScreen profile={profile} />;
}

function HomeScreen({ profile }: Readonly<{ profile: ChildProfile }>) {
  const secondsLeft = useScreenTimeRemaining();
  const { height } = useWindowDimensions();
  const shortScreen = height <= SHORT_SCREEN_MAX_HEIGHT;
  const focused = useIsFocused();

  const grade = profile.grade;
  const levels = levelsForGrade(grade);
  const completed = Math.min(profile.progress[grade] ?? 0, levelCount(grade));
  const allDone = completed >= levelCount(grade);

  const { unlockLevel, mapEpoch } = useMapUnlock(grade, completed, focused);

  const stars = gradeStars(levels, profile.levelStars);
  const celebrateKey = `${profile.id}:${grade}:${stars.next ? "done" : "full"}`;
  const [closedKey, setClosedKey] = useState<string | null>(null);
  const showComplete = allDone && closedKey !== celebrateKey && !celebratedGrades.has(celebrateKey);
  const closeComplete = useCallback(() => {
    celebratedGrades.add(celebrateKey);
    setClosedKey(celebrateKey);
  }, [celebrateKey]);

  const go = useNavigateOnce();
  const handlePlay = useCallback((level: LevelDef) => go(ROUTES.play(level.number)), [go]);
  const replayLevel = useCallback((level: LevelDef) => {
    closeComplete();
    handlePlay(level);
  }, [closeComplete, handlePlay]);
  const handleUnlockDone = useCallback(() => actions.clearJustUnlocked(), []);

  const { scrollRef, regionHeight, handleRegionLayout, handleMapLayout, handleContentSizeChange, handleFocusY, handleUserScroll, handleScroll } =
    useMapAutoScroll(allDone);

  const meta = GRADE_META[grade];
  const banner = (
    <InfoBanner
      tag={meta.shortLabel}
      title={meta.mechanic}
      spoken={`${meta.shortLabel}, ${meta.mechanic}. ${completed} of ${levels.length} levels done`}
      progress={{ completed, total: levels.length }}
    />
  );

  return (
    <SplashBackdrop source={HOME_BACKGROUND}>
      {focused ? <StatusBar style="light" /> : null}
      <View style={styles.shell}>
        <View style={styles.header}>
          <AppTopBar
            backLabel="Choose another explorer"
            stars={profile.stars}
            secondsLeft={secondsLeft}
            onBack={() => go(ROUTES.profiles)}
            onStarsPress={() => go(ROUTES.badges)}
          />
          {shortScreen ? null : banner}
        </View>

        <ScrollView
          ref={scrollRef}
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          onLayout={handleRegionLayout}
          onContentSizeChange={handleContentSizeChange}
          onScrollBeginDrag={handleUserScroll}
          onScroll={handleScroll}
          scrollEventThrottle={16}
          overScrollMode="never"
          bounces={false}
          showsVerticalScrollIndicator={false}
        >
          <View accessibilityLabel="Level map" style={styles.section}>
            {shortScreen ? banner : null}
            <View onLayout={handleMapLayout}>
              <LevelMap
                key={`${profile.id}-${grade}-${mapEpoch}`}
                levels={levels}
                completed={completed}
                regionHeight={regionHeight}
                onFocusY={handleFocusY}
                unlockLevel={unlockLevel}
                onUnlockDone={handleUnlockDone}
                onPlay={handlePlay}
                levelStars={profile.levelStars}
              />
            </View>
          </View>
        </ScrollView>

        <BottomNav active="map" onNavigate={go} />
        {allDone ? (
          <GradeCompleteCard
            gradeLabel={GRADE_META[grade].shortLabel}
            childName={profile.name}
            levelTotal={levelCount(grade)}
            stars={stars}
            visible={showComplete && focused}
            onClose={closeComplete}
            onReplay={replayLevel}
          />
        ) : null}
      </View>
    </SplashBackdrop>
  );
}

const styles = StyleSheet.create({
  shell: { flex: 1, minHeight: 0 },
  header: { zIndex: 20, flexShrink: 0 },
  scroll: { flex: 1, minHeight: 0 },
  // Room under the first stop, so its label never sits half hidden behind the tab bar.
  scrollContent: { flexGrow: 1, paddingBottom: 28 },
  section: { flexGrow: 1, width: "100%", maxWidth: 512, alignSelf: "center", justifyContent: "flex-end" },
});
