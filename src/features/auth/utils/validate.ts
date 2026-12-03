export const MIN_PASSWORD_LENGTH = 8;

const EMAIL_RE = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/;

const KE_PHONE_RE = /^(?:(?:\+|00)?254)?0?([17]\d{8})$/;

export function isEmail(raw: string): boolean {
  return EMAIL_RE.test(raw.trim());
}

export function normalizePhone(raw: string): string | null {
  const compact = raw.trim().replace(/[\s\-.()]/g, "");
  const match = KE_PHONE_RE.exec(compact);
  return match ? `+254${match[1]}` : null;
}

/** Phone sign-in is switched off until codes can reach every parent (a WhatsApp or transactional SMS sender). To bring it back, restore the commented-out lines marked PHONE. */
export function isValidIdentifier(raw: string): boolean {
  return isEmail(raw);
  // PHONE: return isEmail(raw) || normalizePhone(raw) !== null;
}

export function normalizeIdentifier(raw: string): string {
  const trimmed = raw.trim();
  if (isEmail(trimmed)) return trimmed.toLowerCase();
  return trimmed;
  // PHONE: return normalizePhone(trimmed) ?? trimmed;
}

export function identifierKind(raw: string): "email" | "phone number" {
  return isEmail(raw) ? "email" : "phone number";
}

export function maskIdentifier(raw: string): string {
  const trimmed = raw.trim();
  if (isEmail(trimmed)) {
    const at = trimmed.lastIndexOf("@");
    const name = trimmed.slice(0, at);
    const domain = trimmed.slice(at + 1).toLowerCase();
    return `${name.slice(0, name.length > 2 ? 2 : 1)}****@${domain}`;
  }
  const phone = normalizePhone(trimmed);
  if (phone) {
    const digits = phone.slice(1);
    return `+${digits.slice(0, 6)}${"*".repeat(digits.length - 8)}${digits.slice(-2)}`;
  }
  return trimmed.length > 4 ? `${trimmed.slice(0, 2)}****${trimmed.slice(-2)}` : "****";
}

export function identifierProblem(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return "Please enter your email address.";
  if (isValidIdentifier(trimmed)) return null;
  return "Please check the email address, e.g. name@gmail.com.";
  // PHONE: if (!trimmed) return "Please enter your email or phone number.";
  // PHONE: if (trimmed.includes("@")) return "Please check the email address, e.g. name@gmail.com.";
  // PHONE: if (/^[\d\s+\-().]+$/.test(trimmed)) return "Please enter a Kenyan mobile number, e.g. 0723 456 767.";
  // PHONE: return "Please use an email address or a phone number, e.g. 0723 456 767.";
}

/** Spaces typed before or after a password are dropped, on sign-up, reset and login alike, so all three agree. */
export function normalizePassword(pw: string): string {
  return pw.trim();
}

export function passwordProblem(typed: string): string | null {
  const pw = normalizePassword(typed);
  if (!pw) return "Please enter a password.";
  if (pw.length < MIN_PASSWORD_LENGTH) return `Passwords need at least ${MIN_PASSWORD_LENGTH} characters.`;
  return null;
}

/** The symbols Supabase counts toward its "lowercase, uppercase, digits and symbols" password rule. */
const PASSWORD_SYMBOLS = /[!@#$%^&*()_+\-=[\]{};'\\:"|<>?,./`~]/;

/**
 * For a new password (sign-up and reset), Supabase's rules: 8 characters with a lowercase letter, a capital letter, a
 * digit and a symbol. Logging in uses passwordProblem, so passwords made before these rules still work.
 */
export function newPasswordProblem(typed: string): string | null {
  const basic = passwordProblem(typed);
  if (basic) return basic;
  const pw = normalizePassword(typed);
  if (/\s/.test(pw)) return "Passwords can't have spaces.";
  const missing = [
    /[a-z]/.test(pw) ? null : "a small letter",
    /[A-Z]/.test(pw) ? null : "a capital letter",
    /\d/.test(pw) ? null : "a number",
    PASSWORD_SYMBOLS.test(pw) ? null : "a symbol such as ! or #",
  ].filter((item): item is string => item !== null);
  if (!missing.length) return null;
  const list = missing.length === 1 ? missing[0] : `${missing.slice(0, -1).join(", ")} and ${missing.at(-1)}`;
  return `Add ${list} to your password.`;
}

export function confirmProblem(pw: string, confirm: string): string | null {
  if (!confirm) return "Please type the password once more.";
  if (normalizePassword(confirm) !== normalizePassword(pw)) return "The two passwords don't match yet.";
  return null;
}

/** Only accounts that log in with an email and password can change it here. Google accounts change it with Google. */
export const canChangeEmail = (account: { identifier: string; method: string } | null) =>
  account?.method === "password" && isEmail(account.identifier);

export function newEmailProblem(current: string, raw: string): string | null {
  const next = raw.trim().toLowerCase();
  if (!next) return "Please enter the new email.";
  if (!isEmail(next)) return "Please check the email address, e.g. name@gmail.com.";
  if (next === current.trim().toLowerCase()) return "That’s the email you use now. Enter a different one.";
  return null;
}

export const PASSWORD_UPDATED_FLAG = "arithmetick:password-updated";
