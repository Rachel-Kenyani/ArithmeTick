import { router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

import { SPLASH_BACKGROUND } from "@/components/backdrops/SplashBackdrop";
import { GROWN_UP } from "@/components/ui/GrownUpNote";
import HoldToConfirm from "@/components/ui/HoldToConfirm";
import Panel from "@/components/ui/Panel";
import ScreenHeading from "@/components/ui/ScreenHeading";
import ScreenShell from "@/components/ui/ScreenShell";
import { CloseIcon, TrashIcon } from "@/components/ui/icons";
import { ROUTES } from "@/constants/routes";
import { useGuard } from "@/hooks/useGuard";
import { auth } from "@/services/auth";
import { signOutOfGoogle } from "@/services/googleAuth";
import { actions, useAppState } from "@/state/store";
import { colors, fonts } from "@/theme";

/** One short line per thing that goes, so a parent can check the list at a glance. */
function whatIsLost(identifier: string, names: readonly string[]): string[] {
  return [`Account ${identifier}`, ...names.map((name) => `${name}'s stars and progress`), "Weekly report data"];
}

function LostItem({ text }: Readonly<{ text: string }>) {
  return (
    <View style={styles.item}>
      <View style={styles.cross}>
        <CloseIcon size={12} strokeWidth={3} color={colors.danger} />
      </View>
      <Text style={styles.body}>{text}</Text>
    </View>
  );
}

/** The last step before deleting the account: says exactly what is lost, then a 2-second hold on the red button. */
export default function DeleteAccountScreen() {
  const ready = useGuard("account");
  const { account, profiles } = useAppState();
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!ready || !account) return null;

  const remove = () => {
    if (deleting) return;
    setDeleting(true);
    setError(null);
    void auth.deleteAccount().then((result) => {
      if (!result.ok) {
        setError(result.message);
        setDeleting(false);
        return;
      }
      void signOutOfGoogle();
      actions.deleteAccount();
      router.replace(ROUTES.welcome as never);
    });
  };

  return (
    <ScreenShell backgroundImage={SPLASH_BACKGROUND} back={ROUTES.account}>
      <Panel style={styles.panel}>
        <ScreenHeading title="Delete Account?" />
        <View style={styles.list} accessibilityRole="list" accessibilityLabel="Will be deleted">
          {whatIsLost(account.identifier, profiles.map((p) => p.name)).map((text) => (
            <LostItem key={text} text={text} />
          ))}
        </View>
        <Text style={styles.warning}>This can’t be undone.</Text>
        {error ? (
          <Text style={styles.warning} accessibilityRole="alert">
            {error}
          </Text>
        ) : null}
        {deleting ? (
          <ActivityIndicator color={GROWN_UP.ink} accessibilityLabel="Deleting the account" />
        ) : (
          <HoldToConfirm
            tone="danger"
            label="Hold to delete"
            icon={<TrashIcon size={20} strokeWidth={2.4} color={colors.white} />}
            onConfirm={remove}
          />
        )}
      </Panel>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  panel: { gap: 12 },
  list: { gap: 10, marginVertical: 4 },
  item: { flexDirection: "row", alignItems: "center", gap: 10 },
  cross: { width: 22, height: 22, borderRadius: 6, backgroundColor: "#fbe1e1", alignItems: "center", justifyContent: "center" },
  body: { flex: 1, fontFamily: fonts.textBold, fontSize: 16, lineHeight: 22, color: GROWN_UP.ink },
  warning: { fontFamily: fonts.textBold, fontSize: 16, lineHeight: 22, color: colors.danger },
});
