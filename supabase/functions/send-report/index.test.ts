/** Run with: deno test --allow-env supabase/functions/send-report. Every outside call is faked; nothing is sent. */
Deno.env.set("SUPABASE_URL", "https://db.test");
Deno.env.set("SUPABASE_SERVICE_ROLE_KEY", "service-key");
Deno.env.set("RESEND_API_KEY", "resend-key");
Deno.env.set("REPORT_FROM", "ArithmeTick <test@example.com>");
Deno.env.set("REPORT_KEY", "report-key");
/* The function starts a server when it loads; the tests call its handler directly instead. */
Object.defineProperty(Deno, "serve", { value: () => undefined });
const { handle } = await import("./index.ts");

const CHILD = {
  user_id: "user-1", child_id: "c1", child_name: "Jabali", grade: 1, levels_done: 9, level_count: 9, total_levels: 9, stars: 20,
  skills_line: null, practice_idea: null, updated_at: "", sent_levels: 0, sent_stars: 0, grade_emailed: null,
};

let sentEmail = "";

async function finishGrade(limit: Response): Promise<{ status: number; emailed: boolean }> {
  let emailed = false;
  const realFetch = globalThis.fetch;
  globalThis.fetch = (input, init) => {
    const url = String(input);
    if (url.includes("api.resend.com")) {
      emailed = true;
      sentEmail = String(init?.body);
    }
    if (url.includes("grade_email_allowed")) return Promise.resolve(limit);
    if (url.includes("report_settings")) return Promise.resolve(Response.json([{ user_id: "user-1" }]));
    if (url.includes("child_reports")) return Promise.resolve(Response.json([CHILD]));
    return Promise.resolve(Response.json({ id: "user-1", email: "parent@example.com" }));
  };
  try {
    const res = await handle(
      new Request("https://fn.test", { method: "POST", headers: { Authorization: "Bearer t" }, body: JSON.stringify({ kind: "grade", child_id: "c1" }) }),
    );
    return { status: res.status, emailed };
  } finally {
    globalThis.fetch = realFetch;
  }
}

function equal(actual: unknown, expected: unknown) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error(`expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

Deno.test("a finished grade is emailed while the account is under its limit", async () => {
  equal(await finishGrade(Response.json(true)), { status: 200, emailed: true });
});

Deno.test("over the limit, or when the limit can't be checked, nothing is emailed", async () => {
  equal(await finishGrade(Response.json(false)), { status: 429, emailed: false });
  equal(await finishGrade(new Response("{}", { status: 500 })), { status: 429, emailed: false });
});

Deno.test("the email loads its logo from the project's public storage", async () => {
  sentEmail = "";
  await finishGrade(Response.json(true));
  equal(sentEmail.includes("https://db.test/storage/v1/object/public/email-assets/splash-icon.png"), true);
});
