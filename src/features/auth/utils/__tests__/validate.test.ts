import { canChangeEmail, identifierProblem, newEmailProblem, maskIdentifier, confirmProblem, newPasswordProblem, normalizeIdentifier, normalizePassword, normalizePhone, passwordProblem } from "@/features/auth/utils/validate";

describe("normalizePhone", () => {
  it.each(["0710515773", "+254710515773", "254710515773", "0710 515 773", "00254710515773", "0110515773"])(
    "reads %s as a Kenyan mobile number",
    (raw) => {
      expect(normalizePhone(raw)).toMatch(/^\+254[17]\d{8}$/);
    },
  );

  it("rejects numbers that aren't Kenyan mobiles", () => {
    expect(normalizePhone("0210515773")).toBeNull();
    expect(normalizePhone("07105")).toBeNull();
  });
});

describe("normalizeIdentifier", () => {
  it("lowercases emails", () => {
    expect(normalizeIdentifier(" Parent@Gmail.COM ")).toBe("parent@gmail.com");
  });

  // PHONE: phone sign-in is switched off, so phone numbers are no longer formatted.
  // PHONE: it("formats phone numbers", () => {
  // PHONE:   expect(normalizeIdentifier("0710 515 773")).toBe("+254710515773");
  // PHONE: });
});

describe("identifierProblem", () => {
  it("accepts an email", () => {
    expect(identifierProblem("parent@gmail.com")).toBeNull();
  });

  it("asks for an email instead of a phone number while phone sign-in is off", () => {
    expect(identifierProblem("0710515773")).toMatch(/email/i);
  });
  // PHONE: it("accepts a phone number", () => {
  // PHONE:   expect(identifierProblem("0710515773")).toBeNull();
  // PHONE: });

  it("explains what's wrong", () => {
    expect(identifierProblem("")).toMatch(/enter/i);
    expect(identifierProblem("parent@gmail")).toMatch(/email/i);
    // PHONE: expect(identifierProblem("0710")).toMatch(/Kenyan mobile/);
  });
});

describe("maskIdentifier", () => {
  it("hides most of an email or phone number", () => {
    expect(maskIdentifier("parent@gmail.com")).toBe("pa****@gmail.com");
    expect(maskIdentifier("+254710515773")).toBe("+254710****73");
  });
});

describe("passwordProblem", () => {
  it("needs at least 8 characters", () => {
    expect(passwordProblem("")).not.toBeNull();
    expect(passwordProblem("short")).toMatch(/8/);
    expect(passwordProblem("longenough")).toBeNull();
  });
});

describe("changing the email", () => {
  it("is only offered to email and password accounts", () => {
    expect(canChangeEmail({ identifier: "a@gmail.com", method: "password" })).toBe(true);
    expect(canChangeEmail({ identifier: "a@gmail.com", method: "google" })).toBe(false);
    expect(canChangeEmail({ identifier: "+254723456767", method: "password" })).toBe(false);
    expect(canChangeEmail(null)).toBe(false);
  });

  it.each([
    ["", /enter the new email/],
    ["not-an-email", /check the email/],
    [" OLD@gmail.com ", /email you use now/],
  ])("rejects %p", (raw, message) => {
    expect(newEmailProblem("old@gmail.com", raw)).toMatch(message);
  });

  it("accepts a different valid email", () => {
    expect(newEmailProblem("old@gmail.com", "new@gmail.com")).toBeNull();
  });
});

describe("newPasswordProblem", () => {
  it("accepts a password with a small letter, a capital, a number and a symbol", () => {
    expect(newPasswordProblem("Mango2024!")).toBeNull();
  });

  it("still needs 8 characters", () => {
    expect(newPasswordProblem("Ma2!")).toMatch(/8/);
  });

  it("names everything that is missing", () => {
    expect(newPasswordProblem("mangoesmangoes")).toBe("Add a capital letter, a number and a symbol such as ! or # to your password.");
    expect(newPasswordProblem("Mangoes2024")).toBe("Add a symbol such as ! or # to your password.");
  });

  it("counts the symbols Supabase counts", () => {
    for (const symbol of ["-", "[", "]", "\\", "`", "~", "'", '"']) {
      expect(newPasswordProblem(`Mango2024${symbol}`)).toBeNull();
    }
  });

  it("leaves logging in to the basic check, so older passwords still work", () => {
    expect(passwordProblem("mangoesmangoes")).toBeNull();
  });
});

describe("spaces in passwords", () => {
  it("drops spaces before and after a password", () => {
    expect(normalizePassword("  Brijo#2026 ")).toBe("Brijo#2026");
    expect(newPasswordProblem(" Brijo#2026 ")).toBeNull();
    expect(passwordProblem("        ")).toBe("Please enter a password.");
  });

  it("refuses spaces between letters or words in a new password", () => {
    expect(newPasswordProblem("Brijo #2026")).toBe("Passwords can't have spaces.");
    expect(newPasswordProblem("Brijo\t#2026")).toBe("Passwords can't have spaces.");
  });

  it("matches the confirmation once end spaces are dropped", () => {
    expect(confirmProblem("Brijo#2026", "Brijo#2026 ")).toBeNull();
    expect(confirmProblem("Brijo#2026", "Brijo#2027")).toBe("The two passwords don't match yet.");
  });
});
