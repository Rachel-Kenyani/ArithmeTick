import { useEffect, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { SPLASH_BACKGROUND } from "@/components/backdrops/SplashBackdrop";
import Panel from "@/components/ui/Panel";
import ScreenHeading from "@/components/ui/ScreenHeading";
import ScreenShell from "@/components/ui/ScreenShell";
import TextField from "@/components/ui/TextField";
import { GROWN_UP, InfoIcon } from "@/components/ui/GrownUpNote";
import HoldToConfirm from "@/components/ui/HoldToConfirm";
import { CalmIcon, SmileIcon, SpeechIcon } from "@/components/ui/icons";
import BottomNav, { navigateToTab } from "@/features/home/components/BottomNav";
import MapTopBar from "@/features/home/components/MapTopBar";
import AvatarPicker from "@/features/settings/components/AvatarPicker";
import { useGuard } from "@/hooks/useGuard";
import { useSound } from "@/hooks/useSoundSettings";
import { actions, getAppState, useActiveProfile } from "@/state/store";
import type { AvatarKind } from "@/types/models";
import { colors, fonts } from "@/theme";

/** Saves a typed name the child left without pressing done, when it differs from what's stored. */
function saveNameOnLeave(profileId: string, typed: string) {
  const stored = getAppState().profiles.find((p) => p.id === profileId);
  if (stored && typed.trim() && typed.trim() !== stored.name) {
    actions.updateProfileAppearance(profileId, { name: typed, avatar: stored.avatar });
  }
}

export default function SettingsScreen() {
  const ready = useGuard("profile");
  const profile = useActiveProfile();
  const [name, setName] = useState(profile?.name ?? "");
  const { voice } = useSound();

  // Changes save as they happen, so leaving by a tab never loses them. The name saves when typing stops or the screen
  // closes; an empty name is never saved, and the last good one stays.
  const latestName = useRef(name);
  useEffect(() => {
    latestName.current = name;
  }, [name]);
  const profileId = profile?.id;
  useEffect(
    () => () => {
      if (profileId) saveNameOnLeave(profileId, latestName.current);
    },
    [profileId],
  );

  if (!ready || !profile) return null;

  const saveName = () => saveNameOnLeave(profile.id, name);
  const pickAnimal = (avatar: AvatarKind) => {
    const keep = name.trim() ? name : profile.name;
    actions.updateProfileAppearance(profile.id, { name: keep, avatar });
  };

  return (
    <ScreenShell
      align="top"
      grass={false}
      backgroundImage={SPLASH_BACKGROUND}
      header={<MapTopBar />}
      footer={<BottomNav active="settings" onNavigate={navigateToTab} />}
    >
      <Panel style={styles.card}>
        <ScreenHeading title="My Settings" />
        <View style={styles.section}>
          <Text style={styles.label}>Your name</Text>
          <TextField label="Explorer name" value={name} onChangeText={setName} onBlur={saveName} onSubmitEditing={saveName} returnKeyType="done" maxLength={24} autoCapitalize="words" icon={<SmileIcon size={24} strokeWidth={2.2} color={colors.atPurple} />} />
        </View>
        <View style={styles.section}>
          <Text style={styles.label}>Choose your animal</Text>
          <AvatarPicker value={profile.avatar} onChange={pickAnimal} />
        </View>
      </Panel>
      <Panel style={styles.grownUp}>
        <View style={styles.grownUpHead}>
          <InfoIcon size={18} />
          <Text style={styles.grownUpTitle}>For grown-ups</Text>
        </View>
        <HoldToConfirm
          surface="card"
          label="Brijo reads aloud"
          switchOn={voice}
          hint={voice ? "Hold for 2 seconds to turn off" : "Hold for 2 seconds to turn on"}
          icon={<SpeechIcon size={20} strokeWidth={2.2} color={GROWN_UP.ink} />}
          onConfirm={() => actions.setSound(profile.id, { voice: !voice })}
        />
        <HoldToConfirm
          surface="card"
          label="Larger Brijo captions"
          switchOn={profile.largeText === true}
          hint={profile.largeText ? "Hold for 2 seconds to turn off" : "Hold for 2 seconds to turn on"}
          icon={<Text style={styles.aa}>Aa</Text>}
          onConfirm={() => actions.setLargeText(profile.id, !profile.largeText)}
        />
        <HoldToConfirm
          surface="card"
          label="Calm mode"
          switchOn={profile.calm === true}
          hint={profile.calm ? "Hold for 2 seconds to turn off" : "Hold for 2 seconds to turn on"}
          icon={<CalmIcon size={20} strokeWidth={2.2} color={GROWN_UP.ink} />}
          onConfirm={() => actions.setCalm(profile.id, !profile.calm)}
        />
        <Text style={styles.note}>
          {voice
            ? `Turn Brijo off if ${profile.name} reads well or needs quiet.`
            : `${profile.name} can still tap Hear it on an instruction.`}{" "}
          Larger Brijo captions makes the words Brijo says bigger on screen. Calm mode turns off sparkles, bouncing and cheering sounds, for a child who finds them too much. Sound effects have their own button in the top bar.
        </Text>
      </Panel>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  card: { gap: 20 },
  section: { gap: 8 },
  grownUp: { gap: 10 },
  grownUpHead: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 6 },
  grownUpTitle: { fontFamily: fonts.textBold, fontSize: 13, letterSpacing: 1, textTransform: "uppercase", color: GROWN_UP.ink },
  aa: { fontFamily: fonts.textBold, fontSize: 18, color: GROWN_UP.ink },
  note: { fontFamily: fonts.textSemiBold, fontSize: 14, lineHeight: 19, color: colors.muted, paddingHorizontal: 6 },
  label: { fontFamily: fonts.textBold, fontSize: 18, color: colors.atTeal },
});
