/**
 * Saves a request to join the closed beta from the website's /beta page, then emails our inbox
 * with the requester as reply-to, so a reply with the opt-in link goes straight back to them.
 * Open to anyone (no sign-in), so it accepts one email field only, ignores bots that fill the hidden field,
 * and saves each address once.
 */
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY") ?? "";
const REPORT_FROM = Deno.env.get("REPORT_FROM") ?? "";
/** Where new beta requests go. */
const INBOX = Deno.env.get("FEEDBACK_INBOX") ?? "hello@arithmetick.rachelkenyani.com";
/** Only the website may call this from a browser. */
const WEBSITE_URL = Deno.env.get("WEBSITE_URL") ?? "https://arithmetick.rachelkenyani.com";
const ALLOWED_ORIGINS = new Set([WEBSITE_URL, "http://localhost:4321"]);

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function corsFor(req: Request): Record<string, string> {
  const origin = req.headers.get("Origin") ?? "";
  return {
    "Access-Control-Allow-Origin": ALLOWED_ORIGINS.has(origin) ? origin : WEBSITE_URL,
    "Access-Control-Allow-Headers": "content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    Vary: "Origin",
  };
}

function reply(req: Request, status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...corsFor(req), "Content-Type": "application/json" } });
}

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c);
}

/** Saves the address. Returns false when it was already on the list. */
async function save(email: string): Promise<boolean> {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/beta_requests`, {
    method: "POST",
    headers: {
      apikey: SERVICE_ROLE_KEY,
      Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
      "Content-Type": "application/json",
      Prefer: "return=minimal",
    },
    body: JSON.stringify({ email }),
  });
  if (res.status === 409) return false;
  if (!res.ok) throw new Error(`insert failed: ${res.status}`);
  return true;
}

/** Best effort: the request is already saved, so a failed email is only logged. */
async function notify(email: string): Promise<void> {
  if (!RESEND_API_KEY || !REPORT_FROM) return;
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: REPORT_FROM,
      to: [INBOX],
      reply_to: email,
      subject: "ArithmeTick beta request",
      html: `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:22px;color:#1B2B2A">
<p style="margin:0 0 10px"><strong>${escapeHtml(email)}</strong> asked to join the beta.</p>
<p style="margin:0;color:#4A5F5D;font-size:13px">Add it in Play Console &gt; Closed testing &gt; Testers, then reply to this email with the opt-in link.</p>
</div>`,
    }),
  });
  if (!res.ok) console.error(`beta-signup: Resend ${res.status}`);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsFor(req) });
  if (req.method !== "POST") return reply(req, 405, { error: "method_not_allowed" });

  const body = (await req.json().catch(() => ({}))) as { email?: unknown; website?: unknown };
  /* The hidden "website" field is empty for people; bots fill it. Pretend it worked. */
  if (typeof body.website === "string" && body.website !== "") return reply(req, 200, { saved: true });

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (email.length > 254 || !EMAIL_PATTERN.test(email)) return reply(req, 400, { error: "invalid_email" });

  try {
    if (await save(email)) await notify(email);
  } catch (error) {
    console.error(`beta-signup: ${(error as Error).message}`);
    return reply(req, 500, { error: "save_failed" });
  }
  /* Same answer for new and repeat addresses, so the form can't be used to check who signed up. */
  return reply(req, 200, { saved: true });
});
