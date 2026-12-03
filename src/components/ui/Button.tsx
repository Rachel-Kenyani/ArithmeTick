import * as Haptics from "expo-haptics";
import type { ReactNode } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";

import { ArrowRightIcon, ChevronRightIcon } from "@/components/ui/icons";
import { sfx } from "@/services/audio";
import { colors, edges, fonts } from "@/theme";

export type ButtonVariant = "teal" | "purple" | "white" | "sun";

export interface ButtonProps {
  variant?: ButtonVariant;
  size?: "md" | "lg";
  icon?: ReactNode;
  trailing?: "chevron" | "arrow" | null;
  fullWidth?: boolean;
  loading?: boolean;
  disabled?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}

/** Disabled buttons: a pale, flat face with muted text that still reads clearly (4.5:1 on the face). */
const DISABLED_FACE = "#dfe9e7";
const DISABLED_TEXT = "#4f6461";

const FACE: Record<ButtonVariant, { bg: string; pressed: string; text: string; edge: string }> = {
  teal: { bg: colors.jgTeal, pressed: "#00a395", text: colors.white, edge: edges.teal },
  purple: { bg: colors.jgPurple, pressed: "#8a5dd6", text: colors.white, edge: edges.purple },
  white: { bg: colors.white, pressed: "#f6fbfa", text: colors.black, edge: edges.white },
  sun: { bg: colors.jgSun, pressed: colors.jgSunPressed, text: colors.jgOutline, edge: edges.sun },
};

const SIZES = {
  lg: { height: 64, radius: 20, font: 20, icon: 24, padX: 24, gap: 16 },
  md: { height: 52, radius: 18, font: 18, icon: 22, padX: 20, gap: 12 },
} as const;

const EDGE = 6;
const EDGE_PRESSED = 2;

export default function Button({
  variant = "teal",
  size = "lg",
  icon,
  trailing,
  fullWidth = true,
  loading = false,
  disabled = false,
  onPress,
  accessibilityLabel,
  style,
  children,
}: Readonly<ButtonProps>) {
  const face = FACE[variant];
  const dim = SIZES[size];
  const inert = disabled || loading;

  const handlePress = () => {
    if (inert) return;
    sfx.click();
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    onPress?.();
  };

  return (
    <Pressable
      onPress={handlePress}
      disabled={inert}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: inert, busy: loading }}
      style={[fullWidth ? styles.full : styles.auto, { paddingBottom: EDGE }, style]}
    >
      {({ pressed }) => {
        const down = pressed && !inert;
        // A disabled button is flat and solid. Fading the whole button let its darker edge show through the face.
        const off = disabled && !loading;
        return (
          <>
            {off ? null : <View style={[StyleSheet.absoluteFill, { top: EDGE, backgroundColor: face.edge, borderRadius: dim.radius }]} />}
            <View
              style={[
                styles.face,
                {
                  minHeight: dim.height,
                  borderRadius: dim.radius,
                  paddingHorizontal: dim.padX,
                  gap: dim.gap,
                  backgroundColor: off ? DISABLED_FACE : down ? face.pressed : face.bg,
                  transform: [{ translateY: off ? EDGE : down ? EDGE - EDGE_PRESSED : 0 }],
                },
              ]}
            >
              {loading ? <ActivityIndicator color={face.text} /> : icon}
              <Text
                style={[styles.label, { color: off ? DISABLED_TEXT : face.text, fontSize: dim.font }]}
                numberOfLines={2}
                adjustsFontSizeToFit
                minimumFontScale={0.05}
              >
                {children}
              </Text>
              {trailing === "chevron" && (
                <ChevronRightIcon size={dim.icon} strokeWidth={2.2} color={face.text} />
              )}
              {trailing === "arrow" && (
                <ArrowRightIcon size={dim.icon} strokeWidth={2.2} color={face.text} />
              )}
            </View>
          </>
        );
      }}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  full: { alignSelf: "stretch", minWidth: 128 },
  auto: { alignSelf: "flex-start" },
  face: { flexDirection: "row", alignItems: "center", justifyContent: "center", paddingVertical: 8 },
  label: { fontFamily: fonts.textBold, textAlign: "center", flexShrink: 1, letterSpacing: 0.2 },
});
