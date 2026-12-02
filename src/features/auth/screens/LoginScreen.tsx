import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown, ReduceMotion } from "react-native-reanimated";

import Button from "@/components/ui/Button";
import Panel from "@/components/ui/Panel";
import ScreenHeading from "@/components/ui/ScreenHeading";
import ScreenShell from "@/components/ui/ScreenShell";
import { SPLASH_BACKGROUND } from "@/components/backdrops/SplashBackdrop";
import { ROUTES } from "@/constants/routes";
import { auth } from "@/services/auth";
import { restoreFamily } from "@/services/familySync";
import { actions } from "@/state/store";
import { colors, fonts } from "@/theme";

import CredentialFields from "../components/CredentialFields";
// GOOGLE: import GoogleSignIn from "../components/GoogleSignIn";
import PasswordUpdatedNote from "../components/PasswordUpdatedNote";
import { useCredentialsForm } from "../hooks/useCredentialsForm";
// GOOGLE: import { googleContinue } from "../utils/googleFlow";
import { usePasswordUpdatedNote } from "../hooks/usePasswordUpdatedNote";

const ENTER = FadeInDown.springify()
  .stiffness(260)
  .damping(24)
  .reduceMotion(ReduceMotion.System);

export default function LoginScreen() {
  const passwordUpdated = usePasswordUpdatedNote();
  const form = useCredentialsForm({
    submit: async (normalizedIdentifier, password) => {
      const result = await auth.logIn(normalizedIdentifier, password);
      if (!result.ok) return { password: result.message };
      actions.login(normalizedIdentifier);
      await restoreFamily();
      router.push(ROUTES.profiles);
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
            title="Log In To Account"
            subtitle={"Hello Parent! Happy to have you back!"}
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
            passwordContentType="password"
            passwordAutoComplete="current-password"
          />

          <Pressable
            onPress={() => router.push(ROUTES.forgotPassword)}
            accessibilityRole="link"
            hitSlop={4}
            style={styles.forgot}
          >
            {({ pressed }) => (
              <Text
                style={[
                  styles.link,
                  styles.forgotText,
                  pressed && styles.linkPressed,
                ]}
              >
                Forgot Your Password?
              </Text>
            )}
          </Pressable>

          <Button
            trailing="arrow"
            loading={busy === "form"}
            disabled={busy === "google"}
            onPress={onSubmit}
            style={styles.submit}
          >
            Log In
          </Button>

          <View style={styles.footer}>
            <Text style={styles.footerText}>Don’t Have An Account? </Text>
            <Pressable
              onPress={() => router.push(ROUTES.signup)}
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
                  Register Now
                </Text>
              )}
            </Pressable>
          </View>
        </Panel>
      </Animated.View>

      {passwordUpdated ? <PasswordUpdatedNote /> : null}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  enter: { marginTop: 8 },
  forgot: {
    marginTop: 4,
    minHeight: 48,
    justifyContent: "center",
    alignSelf: "flex-start",
    paddingHorizontal: 2,
  },
  forgotText: { fontSize: 16, fontFamily: fonts.textBold },
  link: { color: colors.jgPurple, fontFamily: fonts.textBold },
  linkPressed: { color: "#6a3db8", textDecorationLine: "underline" },
  submit: { marginTop: 16 },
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
