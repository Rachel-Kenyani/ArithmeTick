import { StyleSheet, View } from "react-native";

import { StarIcon } from "@/components/ui/icons";

/**
 * A finished level's stars, shown under its name: all three drawn, earned ones gold and missing ones grey, so there's
 * a reason to come back. Under the name, not above the coin, so they never run into the next level's labels.
 */
export default function DoneStars({ big, earned = 3 }: Readonly<{ big: boolean; earned?: number }>) {
  const size = big ? 20 : 18;
  return (
    <View style={styles.row} accessible accessibilityLabel={`${earned} of 3 stars`}>
      {[0, 1, 2].map((i) => (
        <StarIcon
          key={`star-${i}`}
          size={size}
          fill={i < earned ? "#ffd54a" : "#d6dedc"}
          stroke={i < earned ? "#1b1b1b" : "#93a6a2"}
          strokeWidth={1.7}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", justifyContent: "center", gap: 3, marginTop: 4 },
});
