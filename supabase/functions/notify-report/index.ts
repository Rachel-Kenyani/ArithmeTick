const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY") ?? "";
const REPORT_FROM = Deno.env.get("REPORT_FROM") ?? "";
/** The same secret the weekly report schedule sends; the database trigger reads it from the vault. */
const REPORT_KEY = Deno.env.get("REPORT_KEY") ?? "";
/** Where new problem reports go. */
const INBOX = Deno.env.get("FEEDBACK_INBOX") ?? "hello@arithmetick.rachelkenyani.com";

const KIND_LABELS: Record<string, string> = {
  broken: "Something didn't work",
  hard: "Hard to use or reach",
  idea: "An idea",
  other: "Something else",
};

interface Report {
  id: number;
  user_id: string;
  kind: string;
  message: string;
  grade: number | null;
  app_version: string | null;
  platform: string | null;
  created_at: string;
}

function reply(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

function sameKey(given: string, expected: string): boolean {
  if (!expected || given.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < given.length; i++) diff |= given.charCodeAt(i) ^ expected.charCodeAt(i);
  return diff === 0;
}

const escapeHtml = (text: string) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

async function reportById(id: number): Promise<Report | null> {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/problem_reports?select=*&id=eq.${id}`, {
    headers: { apikey: SERVICE_ROLE_KEY, Authorization: `Bearer ${SERVICE_ROLE_KEY}` },
  });
  if (!res.ok) return null;
  return ((await res.json()) as Report[])[0] ?? null;
}

async function emailOf(userId: string): Promise<string | null> {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${userId}`, {
    headers: { apikey: SERVICE_ROLE_KEY, Authorization: `Bearer ${SERVICE_ROLE_KEY}` },
  });
  if (!res.ok) return null;
  return ((await res.json()) as { email?: string }).email || null;
}

/**
 * Emails a new problem report to the developer's inbox, called by a database trigger when the app saves one. The
 * reply-to is the grown-up's account email, so pressing Reply answers them; they never type their address in the app.
 */
Deno.serve(async (req) => {
  if (req.method !== "POST") return reply(405, { error: "method_not_allowed" });
  if (!sameKey(req.headers.get("x-report-key") ?? "", REPORT_KEY)) return reply(401, { error: "not_allowed" });
  if (!RESEND_API_KEY || !REPORT_FROM) return reply(500, { error: "not_configured" });

  const { id } = (await req.json().catch(() => ({}))) as { id?: number };
  if (typeof id !== "number") return reply(400, { error: "missing_id" });
  const report = await reportById(id);
  if (!report) return reply(404, { error: "not_found" });
  const from = await emailOf(report.user_id);

  const kind = KIND_LABELS[report.kind] ?? report.kind;
  const details = [
    report.grade ? `Grade ${report.grade}` : null,
    report.app_version ? `App ${report.app_version}` : null,
    report.platform,
    `Report #${report.id}`,
  ].filter(Boolean).join(" · ");
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:22px;color:#1B2B2A">
<p style="margin:0 0 6px"><strong>${escapeHtml(kind)}</strong></p>
<p style="margin:0 0 14px;white-space:pre-wrap">${escapeHtml(report.message)}</p>
<p style="margin:0;color:#4A5F5D;font-size:13px">${escapeHtml(details)}<br>From: ${escapeHtml(from ?? "unknown account")}</p>
</div>`;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: REPORT_FROM,
      to: [INBOX],
      ...(from ? { reply_to: from } : {}),
      subject: `ArithmeTick feedback: ${kind}`,
      html,
    }),
  });
  if (!res.ok) {
    const detail = ((await res.json().catch(() => ({}))) as { name?: string }).name ?? "unknown";
    console.error(`notify-report: Resend ${res.status}: ${detail}`);
    return reply(502, { error: "send_failed" });
  }
  return reply(200, { sent: true });
});
