import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, { ZoomIn } from "react-native-reanimated";

import { StarIcon } from "@/components/ui/icons";
import { missingStarsNote } from "@/data/stars";
import { sfx } from "@/services/audio";
import { colors, fonts } from "@/theme";

const FIRST_MS = 350;
const STEP_MS = 320;
const STAR_IDS = ["s1", "s2", "s3"] as const;

export default function RewardStars({ earned, best, reduced }: Readonly<{ earned: number; best: number; reduced: boolean }>) {
  const count = Math.min(earned, STAR_IDS.length);
  const note = missingStarsNote(best);
  const [shown, setShown] = useState(reduced ? count : 0);

  useEffect(() => {
    if (reduced) return;
    const timers = STAR_IDS.slice(0, count).map((_, i) =>
      setTimeout(() => {
        setShown(i + 1);
        sfx.snap(i + 2);
      }, FIRST_MS + i * STEP_MS),
    );
    return () => timers.forEach(clearTimeout);
  }, [count, reduced]);

  // Only this play's stars, with empty spaces for the rest: the counter in the top bar keeps the running total.
  const spoken = `You won ${earned} ${earned === 1 ? "star" : "stars"}.${note ? ` ${note}` : ""}`;
  return (
    <View style={styles.wrap} accessible accessibilityLabel={spoken}>
      <View style={styles.row}>
        {STAR_IDS.map((id, i) => (
          <View key={id} style={styles.slot}>
            {i < shown ? (
              <Animated.View entering={reduced ? undefined : ZoomIn.springify().stiffness(420).damping(12)}>
                <StarIcon size={52} fill="#ffd54a" stroke="#1b1b1b" strokeWidth={1.4} />
              </Animated.View>
            ) : (
              <StarIcon size={52} fill="rgba(0,79,74,0.08)" stroke="rgba(0,79,74,0.2)" strokeWidth={1.4} />
            )}
          </View>
        ))}
      </View>
      {note ? <Text style={styles.note}>{note}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: "center", gap: 10 },
  row: { flexDirection: "row", gap: 8 },
  slot: { width: 56, height: 56, alignItems: "center", justifyContent: "center" },
  note: { fontFamily: fonts.textSemiBold, fontSize: 18, color: colors.atTeal, textAlign: "center" },
});
