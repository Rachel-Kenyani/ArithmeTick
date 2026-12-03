import { useRef, useState } from "react";
import type { TextInputInstance } from "react-native";

import { identifierProblem, newPasswordProblem, normalizeIdentifier, normalizePassword, passwordProblem } from "@/features/auth/utils/validate";

interface Errors {
  identifier: string | null;
  password: string | null;
}

const NO_ERRORS: Errors = { identifier: null, password: null };

export function useCredentialsForm({
  submit,
  google,
  newPassword = false,
}: Readonly<{
  submit: (identifier: string, password: string) => Promise<Partial<Errors> | null>;
  /** Google Sign-In, when it is on. GOOGLE: switched off for now, so the sign-in screens leave it out. */
  google?: () => Promise<string | null>;
  /** Sign-up: the password is being chosen, so it must meet the strength rules. Login only checks the basics. */
  newPassword?: boolean;
}>) {
  const checkPassword = newPassword ? newPasswordProblem : passwordProblem;
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Errors>(NO_ERRORS);
  const [busy, setBusy] = useState<"form" | "google" | null>(null);
  const identifierRef = useRef<TextInputInstance>(null);
  const passwordRef = useRef<TextInputInstance>(null);

  const onIdentifierChange = (next: string) => {
    setIdentifier(next);
    if (errors.identifier && !identifierProblem(next)) setErrors((prev) => ({ ...prev, identifier: null }));
  };

  const onPasswordChange = (next: string) => {
    setPassword(next);
    if (errors.password && !checkPassword(next)) setErrors((prev) => ({ ...prev, password: null }));
  };

  const onSubmit = () => {
    if (busy) return;
    const next: Errors = { identifier: identifierProblem(identifier), password: checkPassword(password) };
    setErrors(next);
    if (next.identifier) return identifierRef.current?.focus();
    if (next.password) return passwordRef.current?.focus();
    setBusy("form");
    void submit(normalizeIdentifier(identifier), normalizePassword(password)).then((problems) => {
      if (!problems) return;
      setErrors({ ...NO_ERRORS, ...problems });
      setBusy(null);
    });
  };

  const onGoogle = () => {
    if (busy || !google) return;
    setBusy("google");
    void google().then((message) => {
      setBusy(null);
      if (message) setErrors({ ...NO_ERRORS, identifier: message });
    });
  };

  return {
    identifier, password, errors, busy, identifierRef, passwordRef,
    onIdentifierChange, onPasswordChange, onSubmit, onGoogle,
  };
}
