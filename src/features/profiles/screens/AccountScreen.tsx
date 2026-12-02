import { router } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

import { SPLASH_BACKGROUND } from "@/components/backdrops/SplashBackdrop";
import Avatar from "@/components/ui/Avatar";
import { GROWN_UP } from "@/components/ui/GrownUpNote";
import Panel from "@/components/ui/Panel";
import ScreenShell from "@/components/ui/ScreenShell";
import { SettingsGroup, SettingsRow } from "@/components/ui/SettingsList";
import { confirm } from "@/components/ui/confirm";
import { LogoutIcon, MailIcon, PhoneIcon, PlusIcon, SpeechIcon, TrashIcon } from "@/components/ui/icons";
import { ROUTES } from "@/constants/routes";
import { canChangeEmail } from "@/features/auth/utils/validate";
import DailyLimitGroup from "@/features/profiles/components/DailyLimitGroup";
import ReportsGroup from "@/features/profiles/components/ReportsGroup";
import { initialOf } from "@/features/profiles/utils/initialOf";
import { useGuard } from "@/hooks/useGuard";
import { auth } from "@/services/auth";
import { signOutOfGoogle } from "@/services/googleAuth";
import { actions, useAppState } from "@/state/store";
import { colors, fonts } from "@/theme";
import { MAX_PROFILES, type Account } from "@/types/models";

function AccountHeader({ account }: Readonly<{ account: Account }>) {
  const shown = account.name ?? account.identifier;
  const initial = initialOf(shown);
  return (
    <View style={styles.header} accessible accessibilityLabel={`Signed in as ${shown}`}>
      <View style={styles.avatar}>
        {initial ? <Text style={styles.initial}>{initial}</Text> : <PhoneIcon size={24} strokeWidth={2.4} color={colors.white} />}
      </View>
      <View style={styles.headerText}>
        <Text style={styles.name} numberOfLines={1} ellipsizeMode="middle">
          {shown}
        </Text>
        {account.name ? (
          <Text style={styles.email} numberOfLines={1} ellipsizeMode="middle">
            {account.identifier}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

/**
 * The grown-ups' settings, reached by holding the gear on the family screen. That hold is the parent check, so the
 * rows here are ordinary taps. Each section is one heading and one box; a box has at most one note under it, and only
 * where a parent needs it to decide. Logging out asks first, and deleting the account has its own screen.
 */
export default function AccountScreen() {
  const ready = useGuard("account");
  const { account, profiles } = useAppState();

  if (!ready || !account) return null;

  const logOut = () => {
    void confirm("Log out?", "Your family's progress is saved with your account.", "Log out").then((yes) => {
      if (!yes) return;
      void signOutOfGoogle().then(() => auth.signOut());
      actions.logout();
      router.replace(ROUTES.welcome as never);
    });
  };

  return (
    <ScreenShell backgroundImage={SPLASH_BACKGROUND} back={ROUTES.profiles}>
      <Panel style={styles.panel}>
        <AccountHeader account={account} />

        <SettingsGroup title={`Family · ${profiles.length} of ${MAX_PROFILES}`}>
          {profiles.map((child) => (
            <SettingsRow
              key={child.id}
              label={child.name}
              icon={<Avatar kind={child.avatar} size={32} />}
              value={`Grade ${child.grade}`}
              opens
              onPress={() => router.push(ROUTES.removeChild(child.id) as never)}
            />
          ))}
          {profiles.length < MAX_PROFILES ? (
            <SettingsRow
              key="add"
              label="Add a child"
              icon={<PlusIcon size={22} strokeWidth={2.4} color={GROWN_UP.ink} />}
              opens
              onPress={() => router.push(ROUTES.addExplorer as never)}
            />
          ) : null}
        </SettingsGroup>

        <DailyLimitGroup />

        <ReportsGroup account={account} family={profiles} />

        <SettingsGroup title="Account">
          {canChangeEmail(account) ? (
            <SettingsRow
              key="email"
              label="Change email"
              icon={<MailIcon size={22} strokeWidth={2.2} color={GROWN_UP.ink} />}
              opens
              onPress={() => router.push(ROUTES.changeEmail as never)}
            />
          ) : null}
          <SettingsRow
            key="logout"
            label="Log out"
            icon={<LogoutIcon size={22} strokeWidth={2.2} color={GROWN_UP.ink} />}
            onPress={logOut}
          />
          <SettingsRow
            key="delete"
            tone="danger"
            label="Delete account"
            icon={<TrashIcon size={22} strokeWidth={2.2} color={colors.danger} />}
            opens
            onPress={() => router.push(ROUTES.deleteAccount as never)}
          />
        </SettingsGroup>

        <SettingsGroup>
          <SettingsRow
            label="Submit feedback"
            icon={<SpeechIcon size={22} strokeWidth={2.2} color={GROWN_UP.ink} />}
            opens
            onPress={() => router.push(ROUTES.reportProblem as never)}
          />
        </SettingsGroup>
      </Panel>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  panel: { gap: 22 },
  header: { flexDirection: "row", alignItems: "center", gap: 14 },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: GROWN_UP.ink,
    borderWidth: 3,
    borderColor: colors.white,
  },
  initial: { fontFamily: fonts.displayBold, fontSize: 26, lineHeight: 30, color: colors.white },
  headerText: { flex: 1, gap: 2 },
  name: { fontFamily: fonts.textBold, fontSize: 19, color: GROWN_UP.ink },
  email: { fontFamily: fonts.textSemiBold, fontSize: 14, color: colors.muted },
});
