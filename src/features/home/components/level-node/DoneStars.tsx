import { StyleSheet, View } from "react-native";

import { StarIcon } from "@/components/ui/icons";
import { ABOVE, starSize } from "@/features/home/components/level-node/constants";

/** A finished level's best stars above its coin; missing ones are pale, so there's a reason to come back. */
export default function DoneStars({ height, big, earned = 3 }: Readonly<{ height: number; big: boolean; earned?: number }>) {
  return (
    <View pointerEvents="none" style={[styles.stars, { left: 0, right: 0, bottom: ABOVE + height + 4 }]}>
      {[-16, 0, 16].map((tilt, i) => (
        <View
          key={tilt}
          style={
            tilt === 0 ? { marginHorizontal: -1, transform: [{ translateY: -4 }] } : { transform: [{ rotate: `${tilt}deg` }] }
          }
        >
          <StarIcon
            size={starSize(tilt, big)}
            fill={i < earned ? "#ffd54a" : "rgba(255,255,255,0.7)"}
            stroke={i < earned ? "#1b1b1b" : "rgba(0,79,74,0.35)"}
            strokeWidth={1.7}
          />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  stars: { position: "absolute", flexDirection: "row", justifyContent: "center", alignItems: "flex-end" },
});
