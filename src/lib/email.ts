import "server-only";

/**
 * Sends email through Resend's HTTP API when RESEND_API_KEY and EMAIL_FROM
 * are set. Returns false (without throwing) when email isn't configured, so
 * callers can fall back to showing a link or leaving it in the admin inbox.
 */
export function emailConfigured() {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

export async function sendEmail(to: string, subject: string, text: string, opts: { replyTo?: string } = {}): Promise<boolean> {
  if (!emailConfigured()) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.EMAIL_FROM, to, subject, text, ...(opts.replyTo ? { reply_to: opts.replyTo } : {}) }),
    });
    if (!res.ok) console.error("[email]", res.status, await res.text());
    return res.ok;
  } catch (error) {
    console.error("[email]", error);
    return false;
  }
}
