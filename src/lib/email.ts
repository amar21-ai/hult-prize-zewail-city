import "server-only";

/**
 * Sends email through Resend's HTTP API when RESEND_API_KEY is set.
 * Returns false (without throwing) when email isn't configured, so callers
 * can fall back to showing a copyable link.
 */
export async function sendEmail(to: string, subject: string, text: string): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to, subject, text }),
    });
    if (!res.ok) console.error("[email]", res.status, await res.text());
    return res.ok;
  } catch (error) {
    console.error("[email]", error);
    return false;
  }
}
