/**
 * GOOGLE: Google Sign-In is switched off, and its library removed, because Google's API policy says apps directed
 * primarily at children should not use it. The original code is kept below, commented out with GOOGLE: markers. To bring
 * it back: install @react-native-google-signin/google-signin, add its app.json plugin, and uncomment.
 */
// GOOGLE: import { isAuthConfigured, supabase } from "@/services/auth";

// GOOGLE: const WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
// GOOGLE: const IOS_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;

export type GoogleResult =
  | { ok: true; email: string; name: string | null }
  | { ok: false; cancelled: boolean; message: string };

// GOOGLE: const isGoogleConfigured = isAuthConfigured && Boolean(WEB_CLIENT_ID);
// GOOGLE: const failed = (message: string): GoogleResult => ({ ok: false, cancelled: false, message });
// GOOGLE: const CANCELLED: GoogleResult = { ok: false, cancelled: true, message: "" };

// GOOGLE: type GoogleModule = typeof import("@react-native-google-signin/google-signin");
// GOOGLE: let googleModule: GoogleModule | null = null;
// GOOGLE: async function loadGoogle(): Promise<GoogleModule | null> {
// GOOGLE:   if (googleModule) return googleModule;
// GOOGLE:   try {
// GOOGLE:     const mod = await import("@react-native-google-signin/google-signin");
// GOOGLE:     mod.GoogleSignin.configure({ webClientId: WEB_CLIENT_ID, iosClientId: IOS_CLIENT_ID });
// GOOGLE:     googleModule = mod;
// GOOGLE:     return mod;
// GOOGLE:   } catch {
// GOOGLE:     return null;
// GOOGLE:   }
// GOOGLE: }

// GOOGLE: export async function continueWithGoogle(): Promise<GoogleResult> {
// GOOGLE:   if (!isGoogleConfigured) return failed("Google sign-in isn’t available right now. Try again later.");

// GOOGLE:   const google = await loadGoogle();
// GOOGLE:   if (!google) return failed("Google sign-in works in the full app build, not in Expo Go.");
// GOOGLE:   const { GoogleSignin, isCancelledResponse, isErrorWithCode, statusCodes } = google;

// GOOGLE:   try {
// GOOGLE:     await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
// GOOGLE:     const response = await GoogleSignin.signIn();
// GOOGLE:     if (isCancelledResponse(response)) return CANCELLED;
// GOOGLE:     const idToken = response.data.idToken;
// GOOGLE:     if (!idToken) return failed("Google didn’t send a sign-in token. Try again.");

// GOOGLE:     const { data, error } = await supabase().auth.signInWithIdToken({ provider: "google", token: idToken });
// GOOGLE:     if (error || !data.user) return failed("We couldn’t sign you in with Google. Try again.");
// GOOGLE:     const user = data.user;
// GOOGLE:     return {
// GOOGLE:       ok: true,
// GOOGLE:       email: user.email ?? response.data.user.email,
// GOOGLE:       name: response.data.user.name,
// GOOGLE:     };
// GOOGLE:   } catch (error) {
// GOOGLE:     if (isErrorWithCode(error) && error.code === statusCodes.IN_PROGRESS) return CANCELLED;
// GOOGLE:     if (isErrorWithCode(error) && error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
// GOOGLE:       return failed("This phone needs Google Play services to sign in with Google.");
// GOOGLE:     }
// GOOGLE:     return failed("We couldn’t sign you in with Google. Try again.");
// GOOGLE:   }
// GOOGLE: }

// GOOGLE: export async function signOutOfGoogle(): Promise<void> {
// GOOGLE:   if (!isGoogleConfigured || !googleModule) return;
// GOOGLE:   try {
// GOOGLE:     await googleModule.GoogleSignin.signOut();
// GOOGLE:   } catch {
// GOOGLE:   }
// GOOGLE: }

/** Google Sign-In is off, so this always explains that it isn't available. */
export async function continueWithGoogle(): Promise<GoogleResult> {
  return { ok: false, cancelled: false, message: "Google sign-in isn’t available. Please use your email and password." };
}

/** Nobody can be signed in with Google while it is off, so there is nothing to sign out of. */
export async function signOutOfGoogle(): Promise<void> {}
