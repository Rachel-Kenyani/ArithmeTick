import { useEffect } from "react";
import {
  Modal,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";

import Button from "@/components/ui/Button";
import Panel from "@/components/ui/Panel";
import TrophyArt from "@/components/illustrations/TrophyArt";
import { StarIcon } from "@/components/ui/icons";
import type { LevelDef } from "@/data/levels";
import { replayNote, type GradeStars } from "@/data/stars";
import { colors, fonts } from "@/theme";
import { useCalmMotion } from "@/hooks/useCalm";

interface GradeCompleteCardProps {
  gradeLabel: string;
  childName: string;
  levelTotal: number;
  stars: GradeStars<LevelDef>;
  visible: boolean;
  onClose: () => void;
  onReplay: (level: LevelDef) => void;
}

export default function GradeCompleteCard({
  gradeLabel,
  levelTotal,
  stars,
  visible,
  onClose,
  onReplay,
}: Readonly<GradeCompleteCardProps>) {
  const reduceMotion = useCalmMotion();
  const next = stars.next;
  const sm = useWindowDimensions().width >= 640;

  const opacity = useSharedValue(reduceMotion ? 1 : 0);
  const scale = useSharedValue(reduceMotion ? 1 : 0.9);
  const y = useSharedValue(reduceMotion ? 0 : 12);
  const rot = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) return;
    const spring = { stiffness: 320, damping: 24 };
    opacity.set(withDelay(150, withSpring(1, spring)));
    scale.set(withDelay(150, withSpring(1, spring)));
    y.set(withDelay(150, withSpring(0, spring)));

    const seg = 1100 / 4;
    rot.set(
      withDelay(
        600,
        withRepeat(
          withSequence(
            withTiming(-8, { duration: seg }),
            withTiming(8, { duration: seg }),
            withTiming(-4, { duration: seg }),
            withTiming(0, { duration: seg }),
            withDelay(3500, withTiming(0, { duration: 0 })),
          ),
          -1,
        ),
      ),
    );
    return () => cancelAnimation(rot);
  }, [reduceMotion, opacity, scale, y, rot]);

  const cardStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, opacity.value),
    transform: [{ translateY: y.value }, { scale: scale.value }],
  }));
  const trophyStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rot.value}deg` }],
  }));

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <Animated.View
          style={[
            { paddingHorizontal: sm ? 24 : 16, width: "100%", maxWidth: 520 },
            cardStyle,
          ]}
        >
          <View>
            <Panel style={styles.panel}>
              <Animated.View
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                style={[styles.trophy, trophyStyle]}
              >
                <View style={styles.trophyEdge} />
                <View style={styles.trophyFace}>
                  <TrophyArt size={50} />
                </View>
              </Animated.View>
              <View accessible accessibilityLiveRegion="polite" accessibilityRole="summary" style={styles.text}>
                <Text
                  accessibilityRole="header"
                  style={[styles.title, { fontSize: sm ? 30 : 28 }]}
                >
                  You did them all!
                </Text>
                <Text style={[styles.body, { fontSize: sm ? 20 : 18 }]}>
                  All {levelTotal} {gradeLabel} levels are done.
                </Text>
                <View style={styles.countRow}>
                  <StarIcon size={22} fill="#ffd54a" stroke="#1b1b1b" strokeWidth={1.7} />
                  <Text style={styles.count}>
                    You have {stars.won} of {stars.total} stars
                  </Text>
                </View>
                {next ? (
                  <Text style={styles.note}>{replayNote(next.level.title, next.missing)}</Text>
                ) : (
                  <>
                    <Text style={styles.note}>You won every star!</Text>
                    <View
                      style={styles.stars}
                      accessibilityElementsHidden
                      importantForAccessibility="no-hide-descendants"
                    >
                      {[0, 1, 2].map((i) => (
                        <StarIcon key={i} size={40} fill="#ffd54a" stroke="#1b1b1b" strokeWidth={1.7} />
                      ))}
                    </View>
                  </>
                )}
              </View>
              {next ? (
                <View style={styles.actions}>
                  <Button onPress={() => onReplay(next.level)}>Play level {next.level.number}</Button>
                  <Button variant="white" size="md" onPress={onClose}>
                    Back to map
                  </Button>
                </View>
              ) : (
                <Button onPress={onClose} style={styles.close}>
                  Play any level again!
                </Button>
              )}
            </Panel>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const TROPHY = 72;

const styles = StyleSheet.create({
  panel: {
    flexDirection: "column",
    alignItems: "center",
    gap: 16,
    paddingTop: 20,
    paddingBottom: 20,
  },
  trophy: { width: TROPHY + 8, height: TROPHY + 8 + 5, flexShrink: 0 },
  trophyEdge: {
    position: "absolute",
    top: 5,
    left: 0,
    width: TROPHY + 8,
    height: TROPHY + 8,
    borderRadius: 999,
    backgroundColor: "#c99a1c",
  },
  trophyFace: {
    width: TROPHY + 8,
    height: TROPHY + 8,
    borderRadius: 999,
    borderWidth: 4,
    borderColor: colors.white,
    backgroundColor: colors.jgSun,
    alignItems: "center",
    justifyContent: "center",
  },
  text: { flexShrink: 1, minWidth: 0 },
  title: {
    fontFamily: fonts.textBold,
    color: colors.atTeal,
    textAlign: "center",
  },
  body: {
    marginTop: 4,
    fontFamily: fonts.textSemiBold,
    color: colors.jgOutline,
    lineHeight: 21,
    textAlign: "center",
  },
  stars: {
    marginTop: 6,
    flexDirection: "row",
    gap: 2,
    justifyContent: "center",
  },
  countRow: {
    marginTop: 6,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  note: {
    marginTop: 8,
    fontFamily: fonts.textSemiBold,
    fontSize: 18,
    color: colors.atTeal,
    textAlign: "center",
  },
  actions: { alignSelf: "stretch", marginTop: 14, gap: 10 },
  count: {
    fontFamily: fonts.textBold,
    fontSize: 16,
    color: colors.atPurple,
  },
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,40,37,0.55)",
    alignItems: "center",
    justifyContent: "center",
  },
  close: { marginTop: 14 },
});
