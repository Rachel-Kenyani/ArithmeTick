/** Run with: deno test --allow-env supabase/functions/beta-signup. Every outside call is faked; nothing is sent. */
Deno.env.set("SUPABASE_URL", "https://db.test");
Deno.env.set("SUPABASE_SERVICE_ROLE_KEY", "service-key");
Deno.env.set("RESEND_API_KEY", "resend-key");
Deno.env.set("REPORT_FROM", "ArithmeTick <test@example.com>");
Deno.env.set("TURNSTILE_SECRET_KEY", "turnstile-secret");
/* The function starts a server when it loads; the tests call its handler directly instead. */
Object.defineProperty(Deno, "serve", { value: () => undefined });
const { handle } = await import("./index.ts");

type Call = { url: string; body: string };
const IP = "203.0.113.7";
const GOOD = { email: "Parent@Example.com", website: "", elapsedMs: 5000, turnstile: "good-token" };

function equal(actual: unknown, expected: unknown) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(`expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

async function send(body: unknown, options: { allowed?: boolean; limitStatus?: number; saveStatus?: number } = {}) {
  const calls: Call[] = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = (input, init) => {
    const call = { url: String(input), body: String(init?.body ?? "") };
    calls.push(call);
    if (call.url.includes("siteverify")) {
      return Promise.resolve(Response.json({ success: new URLSearchParams(call.body).get("response") === "good-token" }));
    }
    if (call.url.includes("beta_signup_allowed")) {
      return Promise.resolve(Response.json(options.allowed ?? true, { status: options.limitStatus ?? 200 }));
    }
    if (call.url.includes("beta_requests")) {
      return Promise.resolve(new Response(null, { status: options.saveStatus ?? 201 }));
    }
    return Promise.resolve(Response.json({ id: "email" }));
  };
  try {
    const res = await handle(
      new Request("https://fn.test", { method: "POST", headers: { "x-forwarded-for": `${IP}, 10.0.0.1` }, body: JSON.stringify(body) }),
    );
    return { status: res.status, body: await res.json(), calls };
  } finally {
    globalThis.fetch = realFetch;
  }
}

const reached = (calls: Call[], part: string) => calls.some((call) => call.url.includes(part));

Deno.test("a normal request is saved and emailed", async () => {
  const { status, body, calls } = await send(GOOD);
  equal([status, body], [200, { saved: true }]);
  equal(JSON.parse(calls.find((c) => c.url.includes("beta_requests"))!.body), { email: "parent@example.com" });
  equal(reached(calls, "api.resend.com"), true);
});

Deno.test("the IP address is only ever sent to the database as a hash", async () => {
  const { calls } = await send(GOOD);
  const limit = calls.find((c) => c.url.includes("beta_signup_allowed"))!;
  equal(limit.body.includes(IP), false);
  equal(/^[0-9a-f]{64}$/.test(JSON.parse(limit.body).p_ip_hash), true);
});

Deno.test("a filled hidden field looks like success but does nothing", async () => {
  const { status, body, calls } = await send({ ...GOOD, website: "spam" });
  equal([status, body, calls.length], [200, { saved: true }, 0]);
});

Deno.test("a missing, invalid or too short fill time is turned away", async () => {
  for (const elapsedMs of [undefined, "5000", null, -1, 2999]) {
    const { status, body, calls } = await send({ ...GOOD, elapsedMs });
    equal([status, body, calls.length], [400, { error: "too_fast" }, 0]);
  }
});

Deno.test("a missing or rejected Turnstile token is turned away before anything is saved", async () => {
  for (const turnstile of [undefined, "", "bad-token"]) {
    const { status, body, calls } = await send({ ...GOOD, turnstile });
    equal([status, body], [400, { error: "bot_check_failed" }]);
    equal(reached(calls, "db.test"), false);
  }
});

Deno.test("an invalid email is turned away without using up a request", async () => {
  const { status, body, calls } = await send({ ...GOOD, email: "nope" });
  equal([status, body, reached(calls, "db.test")], [400, { error: "invalid_email" }, false]);
});

Deno.test("over the limit gets 429 and is not saved or emailed", async () => {
  const { status, body, calls } = await send(GOOD, { allowed: false });
  equal([status, body], [429, { error: "too_many" }]);
  equal([reached(calls, "beta_requests"), reached(calls, "api.resend.com")], [false, false]);
});

Deno.test("a broken limit does not block real people", async () => {
  equal((await send(GOOD, { limitStatus: 404 })).status, 200);
});

Deno.test("a repeat address gets the same answer but no second email", async () => {
  const { status, body, calls } = await send(GOOD, { saveStatus: 409 });
  equal([status, body, reached(calls, "api.resend.com")], [200, { saved: true }, false]);
});
