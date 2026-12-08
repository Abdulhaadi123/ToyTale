/**
 * Sending one email through Resend (https://resend.com) by a plain HTTPS call: no package, no SDK. This file holds no
 * secrets and reads no environment of its own (the key comes in as an argument), so it is easy to test with a pretend
 * `fetch`. Only server code uses it (`src/server/mail.ts`).
 */
export interface MailConfig {
  apiKey: string;
  from: string;
  replyTo?: string;
}

/** The settings out of the environment, or null when email is off (the key or the sender is missing). */
export function mailConfigFrom(env: Record<string, string | undefined>): MailConfig | null {
  const apiKey = env.RESEND_API_KEY?.trim();
  const from = env.EMAIL_FROM?.trim();
  if (!apiKey || !from) return null;
  return { apiKey, from, replyTo: env.EMAIL_REPLY_TO?.trim() || undefined };
}

export interface OutgoingMail {
  to: string;
  subject: string;
  text: string;
  html: string;
  replyTo?: string;
  /** the same key within 24 hours is sent once, so a retry or a double click can never mail a customer twice */
  idempotencyKey: string;
}

export const RESEND_URL = "https://api.resend.com/emails";

/** Sends one email. Never throws, and never prints the key. Returns true when Resend accepted it. */
export async function sendViaResend(cfg: MailConfig, mail: OutgoingMail, fetchImpl: typeof fetch = fetch): Promise<boolean> {
  try {
    const replyTo = mail.replyTo ?? cfg.replyTo;
    const res = await fetchImpl(RESEND_URL, {
      method: "POST",
      headers: {
        authorization: `Bearer ${cfg.apiKey}`,
        "content-type": "application/json",
        "idempotency-key": mail.idempotencyKey,
        // Resend refuses a request that has no User-Agent
        "user-agent": "toytale-shop/1.0",
      },
      body: JSON.stringify({ from: cfg.from, to: [mail.to], subject: mail.subject, text: mail.text, html: mail.html, ...(replyTo ? { reply_to: replyTo } : {}) }),
      signal: AbortSignal.timeout(8000),
    });
    if (res.ok) return true;
    // Resend answers with { name, message }; neither holds a secret
    const body = (await res.json().catch(() => null)) as { name?: unknown; message?: unknown } | null;
    console.error(`[mail] Resend refused the email (${res.status} ${typeof body?.name === "string" ? body.name : ""}): ${typeof body?.message === "string" ? body.message.slice(0, 200) : "no details"}`);
    return false;
  } catch (e) {
    console.error("[mail] the email could not be sent:", e instanceof Error ? e.name : "unknown error");
    return false;
  }
}
