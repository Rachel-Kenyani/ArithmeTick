import { router } from "expo-router";
import { Linking, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown, ReduceMotion } from "react-native-reanimated";

import Button from "@/components/ui/Button";
import Panel from "@/components/ui/Panel";
import ScreenHeading from "@/components/ui/ScreenHeading";
import ScreenShell from "@/components/ui/ScreenShell";
import { SPLASH_BACKGROUND } from "@/components/backdrops/SplashBackdrop";
import { PRIVACY_URL, TERMS_URL } from "@/constants/links";
import { ROUTES } from "@/constants/routes";
import { auth } from "@/services/auth";
import { actions } from "@/state/store";
import { colors, fonts } from "@/theme";

import CredentialFields from "../components/CredentialFields";
// GOOGLE: import GoogleSignIn from "../components/GoogleSignIn";
import { useCredentialsForm } from "../hooks/useCredentialsForm";
// GOOGLE: import { googleContinue } from "../utils/googleFlow";

const ENTER = FadeInDown.springify()
  .stiffness(260)
  .damping(24)
  .reduceMotion(ReduceMotion.System);

export default function SignupScreen() {
  const form = useCredentialsForm({
    newPassword: true,
    submit: async (normalizedIdentifier, password) => {
      const result = await auth.signUp(normalizedIdentifier, password);
      if (!result.ok) return { identifier: result.message };
      actions.beginSignup(normalizedIdentifier, result.existing);
      router.push(ROUTES.verify);
      return null;
    },
    // GOOGLE: google: () => googleContinue(),
  });
  const {
    busy,
    errors,
    identifier,
    identifierRef,
    // GOOGLE: onGoogle,
    onIdentifierChange,
    onPasswordChange,
    onSubmit,
    password,
    passwordRef,
  } = form;

  return (
    <ScreenShell backgroundImage={SPLASH_BACKGROUND} back={ROUTES.welcome}>
      <Animated.View entering={ENTER} style={styles.enter}>
        <Panel>
          <ScreenHeading
            title="Create An Account"
            subtitle="Secure setup takes less than a minute!"
          />

          {/* GOOGLE: Google Sign-In is off: Google's API policy says apps directed primarily at children should not use it. */}
          {/* GOOGLE: <GoogleSignIn busy={busy} onPress={onGoogle} /> */}

          <CredentialFields
            identifierRef={identifierRef}
            passwordRef={passwordRef}
            identifier={identifier}
            password={password}
            errors={errors}
            onIdentifierChange={onIdentifierChange}
            onPasswordChange={onPasswordChange}
            onSubmit={onSubmit}
            passwordContentType="newPassword"
            passwordAutoComplete="new-password"
          />

          <Button
            trailing="arrow"
            loading={busy === "form"}
            disabled={busy === "google"}
            onPress={onSubmit}
            style={styles.submit}
          >
            Get Started
          </Button>

          <Text style={styles.legal}>
            By continuing, you confirm you’re a parent or guardian aged 18 or over, and agree to our{" "}
            <Text style={styles.legalLink} accessibilityRole="link" onPress={() => void Linking.openURL(TERMS_URL)}>
              Terms of Use
            </Text>{" "}
            and{" "}
            <Text style={styles.legalLink} accessibilityRole="link" onPress={() => void Linking.openURL(PRIVACY_URL)}>
              Privacy Policy
            </Text>
            .
          </Text>

          <View style={styles.footer}>
            <Text style={styles.footerText}>Have An Account? </Text>
            <Pressable
              onPress={() => router.push(ROUTES.login)}
              accessibilityRole="link"
              style={styles.footerLink}
            >
              {({ pressed }) => (
                <Text
                  style={[
                    styles.footerText,
                    styles.link,
                    pressed && styles.linkPressed,
                  ]}
                >
                  Login Now
                </Text>
              )}
            </Pressable>
          </View>
        </Panel>
      </Animated.View>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  enter: { marginTop: 8 },
  submit: { marginTop: 28 },
  legal: { marginTop: 14, fontFamily: fonts.textSemiBold, fontSize: 14, lineHeight: 20, color: colors.muted, textAlign: "center" },
  legalLink: { fontFamily: fonts.textBold, color: colors.jgPurple, textDecorationLine: "underline" },
  link: { color: colors.jgPurple, fontFamily: fonts.textBold },
  linkPressed: { color: "#6a3db8", textDecorationLine: "underline" },
  footer: {
    marginTop: 22,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    alignItems: "center",
  },
  // Same size as the body text; the link stands out by weight and colour, not size.
  footerText: {
    fontFamily: fonts.textSemiBold,
    fontSize: 16,
    lineHeight: 22,
    color: colors.jgOutline,
    textAlign: "center",
  },
  footerLink: { paddingVertical: 12, marginVertical: -6, paddingHorizontal: 2 },
});
