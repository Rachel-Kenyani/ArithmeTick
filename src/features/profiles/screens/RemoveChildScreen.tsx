import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, StyleSheet, Text } from "react-native";

import { SPLASH_BACKGROUND } from "@/components/backdrops/SplashBackdrop";
import Avatar from "@/components/ui/Avatar";
import { GROWN_UP } from "@/components/ui/GrownUpNote";
import HoldToConfirm from "@/components/ui/HoldToConfirm";
import Panel from "@/components/ui/Panel";
import ScreenHeading from "@/components/ui/ScreenHeading";
import ScreenShell from "@/components/ui/ScreenShell";
import { TrashIcon } from "@/components/ui/icons";
import { ROUTES } from "@/constants/routes";
import { useGuard } from "@/hooks/useGuard";
import { progressSync } from "@/services/progressSync";
import { actions, useAppState } from "@/state/store";
import { colors, fonts } from "@/theme";

/**
 * Removes one child from the family: says what is lost, then a 2-second hold. Their saved copy is deleted from the
 * account first, so they don't come back on another phone; the rest of the family is untouched.
 */
export default function RemoveChildScreen() {
  const ready = useGuard("account");
  const { id } = useLocalSearchParams<{ id: string }>();
  const { profiles } = useAppState();
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const child = profiles.find((p) => p.id === id);

  if (!ready) return null;
  if (!child) return <Redirect href={ROUTES.account as never} />;

  const remove = () => {
    if (removing) return;
    setRemoving(true);
    setError(null);
    void progressSync.remove(child.id).then((ok) => {
      if (!ok) {
        setError("We couldn’t remove them right now. Check your connection and try again.");
        setRemoving(false);
        return;
      }
      actions.removeProfile(child.id);
      router.replace(ROUTES.account as never);
    });
  };

  return (
    <ScreenShell backgroundImage={SPLASH_BACKGROUND} back={ROUTES.account}>
      <Panel style={styles.panel}>
        <Avatar kind={child.avatar} size={64} />
        <ScreenHeading title={`Remove ${child.name}?`} subtitle={`Their stars, badges and progress in every grade will be deleted. This can’t be undone.`} />
        {error ? (
          <Text style={styles.error} accessibilityRole="alert">
            {error}
          </Text>
        ) : null}
        {removing ? (
          <ActivityIndicator color={GROWN_UP.ink} accessibilityLabel={`Removing ${child.name}`} />
        ) : (
          <HoldToConfirm
            tone="danger"
            label={`Remove ${child.name}`}
            hint="Hold for 2 seconds."
            icon={<TrashIcon size={20} strokeWidth={2.4} color={colors.white} />}
            onConfirm={remove}
          />
        )}
      </Panel>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  panel: { gap: 16, alignItems: "center" },
  error: { fontFamily: fonts.textBold, fontSize: 16, lineHeight: 22, color: colors.danger, textAlign: "center" },
});
