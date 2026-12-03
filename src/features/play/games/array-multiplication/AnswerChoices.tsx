import { Pressable, StyleSheet, Text } from "react-native";
import Animated, { FadeIn, ReduceMotion } from "react-native-reanimated";

import { partStyles } from "../place-value/parts";
import { answerChoices, type Puzzle } from "./logic";

const FADE = FadeIn.duration(260).reduceMotion(ReduceMotion.System);

export function AnswerChoices({ pz, onPick }: Readonly<{ pz: Puzzle; onPick: (n: number) => void }>) {
  return (
    <Animated.View entering={FADE} style={partStyles.choices}>
      {answerChoices(pz).map((n) => (
        <Pressable
          key={n}
          onPress={() => onPick(n)}
          accessibilityRole="button"
          accessibilityLabel={`${n} seeds`}
          style={({ pressed }) => [partStyles.choice, pressed ? styles.pressed : null]}
        >
          <Text style={partStyles.choiceText}>{n}</Text>
        </Pressable>
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  pressed: { transform: [{ scale: 0.96 }] },
});
