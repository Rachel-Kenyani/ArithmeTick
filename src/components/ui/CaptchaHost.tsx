import { useEffect, useRef, useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { WebView, type WebViewMessageEvent } from "react-native-webview";

import {
  CaptchaError,
  TURNSTILE_SITE_KEY,
  captchaPageUrl,
  parseCaptchaMessage,
  registerCaptchaHost,
  type CaptchaRequest,
} from "@/services/captcha";
import { colors, fonts } from "@/theme";

/**
 * Runs Cloudflare Turnstile in a hidden web view whenever the app asks for a CAPTCHA token. Usually nobody sees it.
 * When Cloudflare wants a person to tick a box, it appears in a small card over the screen. Mounted once, at the root.
 */
export default function CaptchaHost() {
  const [request, setRequest] = useState<CaptchaRequest | null>(null);
  const [visible, setVisible] = useState(false);
  const current = useRef<CaptchaRequest | null>(null);

  useEffect(
    () =>
      registerCaptchaHost((next) => {
        current.current = next;
        setRequest(next);
        setVisible(false);
      }),
    [],
  );

  if (Platform.OS === "web" || !TURNSTILE_SITE_KEY || !request) return null;

  const onMessage = (event: WebViewMessageEvent) => {
    const pending = current.current;
    if (pending?.id !== request.id) return;
    const message = parseCaptchaMessage(event.nativeEvent.data);
    if (message.type === "show") {
      setVisible(true);
      pending.interacting(true);
    } else if (message.type === "hide") {
      setVisible(false);
      pending.interacting(false);
    }
    else if (message.type === "token") pending.resolve(message.token);
    else pending.reject(new CaptchaError(message.code));
  };

  return (
    <View style={visible ? styles.scrim : styles.hidden} pointerEvents={visible ? "auto" : "none"}>
      <View style={visible ? styles.card : null} accessibilityViewIsModal={visible}>
        {visible ? <Text style={styles.title}>Quick check that you’re a person</Text> : null}
        <WebView
          key={request.id}
          source={{ uri: captchaPageUrl(TURNSTILE_SITE_KEY) }}
          // Turnstile builds its challenge frame from about:blank and about:srcdoc. On iOS the allow-list applies to every
          // frame, so without these the check hangs and never answers (Cloudflare lists both as required for WebViews).
          originWhitelist={["https://*", "about:blank", "about:srcdoc"]}
          onMessage={onMessage}
          onError={() => current.current?.reject(new CaptchaError("webview_error"))}
          javaScriptEnabled
          domStorageEnabled
          thirdPartyCookiesEnabled
          // The web view's wrapper starts as `flex: 1`, which sizes it from 0 and ignores its height inside a card that
          // has no height of its own. `flex: 0` makes it use the 80px below, or the checkbox collapses to nothing.
          containerStyle={styles.webBox}
          style={styles.web}
        />
        {visible ? (
          <Pressable
            onPress={() => current.current?.reject(new CaptchaError("cancelled"))}
            accessibilityRole="button"
            style={({ pressed }) => [styles.cancel, pressed && styles.cancelPressed]}
          >
            <Text style={styles.cancelText}>Cancel</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // While the check runs unseen, the web view stays on screen at almost no opacity. iOS pauses web views that are off
  // screen or fully transparent, and Turnstile then never finishes. Touches pass through (pointerEvents "none").
  hidden: { position: "absolute", left: 0, bottom: 0, width: 320, height: 80, opacity: 0.01 },
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(0,30,28,0.55)", alignItems: "center", justifyContent: "center", padding: 16, zIndex: 1000 },
  card: { width: "100%", maxWidth: 360, borderRadius: 24, backgroundColor: colors.white, padding: 16, gap: 10 },
  title: { fontFamily: fonts.textBold, fontSize: 17, color: colors.atInk, textAlign: "center" },
  webBox: { flex: 0, width: "100%", height: 80 },
  web: { width: "100%", height: 80, backgroundColor: "transparent" },
  cancel: { alignSelf: "center", minHeight: 44, paddingHorizontal: 20, justifyContent: "center", borderRadius: 999 },
  cancelPressed: { backgroundColor: "rgba(0,79,74,0.08)" },
  cancelText: { fontFamily: fonts.textBold, fontSize: 16, color: colors.atInk },
});
