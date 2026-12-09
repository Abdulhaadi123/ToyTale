import "server-only";
import { buildAuthEmail, type AuthEmailKind } from "@/lib/account/auth-email";
import { buildOrderEmail, type OrderEmailKind } from "@/lib/commerce/order-email";
import type { Order } from "@/lib/commerce/orders";
import { mailConfigFrom, sendViaResend, type MailConfig } from "@/lib/resend";
import { getSiteUrl } from "@/lib/site";
import { publicEmail } from "@/data/settings";
import { adminAuth } from "./firebase/admin";
import { getSettings } from "./settings";

/**
 * Customer emails through Resend.
 *
 *   RESEND_API_KEY   the API key (a secret: it lives only in Vercel, never in the code or the chat)
 *   EMAIL_FROM       who the mail is from, on a domain verified in Resend, e.g.  Shop name <orders@your-domain.com>
 *   EMAIL_REPLY_TO   optional; where a customer's reply goes (defaults to the shop's saved contact email, if there is one)
 *
 * With either of the first two missing, nothing is sent (the demo and a half-set shop keep working as before). A failed
 * send is logged and forgotten: it never changes, delays or fails an order, and it never prints the key.
 */
export const mailConfig = (): MailConfig | null => mailConfigFrom(process.env);

/** For /api/health: "resend" when both variables are set, "off" otherwise. */
export const mailMode = (): "resend" | "off" => (mailConfig() ? "resend" : "off");

/** Tells the customer about their order. Safe to call from `after()`: it never throws and does nothing when email is off. */
export async function emailCustomer(kind: OrderEmailKind, order: Order): Promise<void> {
  const cfg = mailConfig();
  if (!cfg) return;
  try {
    const settings = await getSettings();
    const contact = publicEmail(settings, true);
    const { subject, text, html } = buildOrderEmail(kind, order, {
      shopName: settings.name,
      siteUrl: getSiteUrl(),
      email: contact,
      whatsappNumber: settings.whatsappNumber,
      returnWindowDays: settings.returnWindowDays,
    });
    await sendViaResend(cfg, { to: order.customer.email, subject, text, html, replyTo: cfg.replyTo ?? (contact || undefined), idempotencyKey: `order/${order.id}/${kind}` });
  } catch (e) {
    console.error(`[mail] the ${kind} email for ${order.number} could not be prepared:`, e instanceof Error ? e.name : "unknown error");
  }
}

/**
 * Sends the "confirm your email" or "reset your password" email through Resend instead of Firebase's own plain one.
 * Firebase still makes the one-time link (Admin SDK); only the message around it is ours. Returns true when the matter is
 * dealt with (sent, or nothing to send because the address has no account) and false when the caller should fall back to
 * Firebase's own email (Resend is off, or something failed), so a customer is never left without a link.
 */
export async function sendAuthEmail(kind: AuthEmailKind, email: string, name?: string): Promise<boolean> {
  const cfg = mailConfig();
  if (!cfg) return false;
  try {
    const auth = await adminAuth();
    let link: string;
    try {
      link = kind === "verify" ? await auth.generateEmailVerificationLink(email) : await auth.generatePasswordResetLink(email);
    } catch (e) {
      // no account with this address: nothing to send, and nothing to tell the caller's visitor
      if ((e as { code?: string }).code === "auth/user-not-found" && kind === "reset") return true;
      throw e;
    }
    const settings = await getSettings();
    const { subject, text, html } = buildAuthEmail(kind, { link, name }, { shopName: settings.name, email: publicEmail(settings, true) });
    const sent = await sendViaResend(cfg, { to: email, subject, text, html, replyTo: cfg.replyTo ?? (publicEmail(settings, true) || undefined), idempotencyKey: `auth/${kind}/${crypto.randomUUID()}` });
    return sent;
  } catch (e) {
    console.error(`[mail] the ${kind} email could not be prepared:`, e instanceof Error ? e.name : "unknown error");
    return false;
  }
}
