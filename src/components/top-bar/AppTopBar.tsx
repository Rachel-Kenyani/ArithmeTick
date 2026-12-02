import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import BackButton from "@/components/ui/BackButton";
import Scaled from "@/components/ui/Scaled";
import { useLayoutWindow } from "@/hooks/useUiScale";
import SoundToggle from "@/components/top-bar/SoundToggle";
import StarsPill from "@/components/top-bar/StarsPill";
import TimePill from "@/components/top-bar/TimePill";

import { TOP_BAR_SHIELD } from "./constants";

export interface AppTopBarProps {
  backLabel: string;
  onBack: () => void;
  stars: number;
  secondsLeft: number;
  onStarsPress?: () => void;
  timePaused?: boolean;
}

export default function AppTopBar({
  backLabel,
  onBack,
  stars,
  secondsLeft,
  onStarsPress,
  timePaused = false,
}: Readonly<AppTopBarProps>) {
  const insets = useSafeAreaInsets();
  const { width, scale } = useLayoutWindow();
  const roomy = width >= 380;

  return (
    <View style={[styles.topBar, { paddingTop: insets.top + 12, paddingHorizontal: roomy ? 16 : 12 }]}>
      <Scaled style={[styles.column, { maxWidth: 512 * scale }]} innerStyle={styles.controls}>
        <BackButton label={backLabel} onPress={onBack} />
        <View style={[styles.actions, { gap: roomy ? 8 : 6 }]}>
          <SoundToggle />
          <StarsPill stars={stars} onPress={onStarsPress} />
          {/* No timer when the grown-up turned the daily limit off. */}
          {Number.isFinite(secondsLeft) ? <TimePill secondsLeft={secondsLeft} paused={timePaused} /> : null}
        </View>
      </Scaled>
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: {
    zIndex: 20,
    paddingBottom: 10,
    width: "100%",
    backgroundColor: TOP_BAR_SHIELD,
  },
  column: { width: "100%", alignSelf: "center" },
  controls: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 6 },
  actions: { flexShrink: 1, flexDirection: "row", alignItems: "center" },
});
