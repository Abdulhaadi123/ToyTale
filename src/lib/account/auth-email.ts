import { BONE, CLAY, CLAY_DEEP, INK, MUSTARD, PAPER, SAGE, SANS, SERIF, SKY_DEEP, SOFT, escapeHtml } from "@/lib/commerce/order-email";

/**
 * The two emails about a customer's login: "confirm your email" after sign-up and "reset your password". Same look as
 * the order emails. The link inside comes from Firebase (a one-time code on Firebase's own page); this file only
 * writes the message around it, and refuses anything that is not an https link.
 */
export type AuthEmailKind = "verify" | "reset";

export interface AuthEmailContext {
  shopName: string;
  /** the shop's real contact email, or "" while it is only the placeholder */
  email: string;
}

const firstName = (name?: string) => (name ?? "").trim().split(/\s+/)[0];

export function buildAuthEmail(kind: AuthEmailKind, input: { link: string; name?: string }, ctx: AuthEmailContext): { subject: string; text: string; html: string } {
  if (!/^https:\/\//i.test(input.link)) throw new Error("The link in an account email must be https.");
  const who = firstName(input.name);
  const copy =
    kind === "verify"
      ? {
          subject: `Confirm your email for ${ctx.shopName}`,
          chip: "Confirm your email",
          headline: who ? `Welcome to ${ctx.shopName}, ${who}!` : `Welcome to ${ctx.shopName}!`,
          lead: "Please confirm your email address. It keeps your account and your orders safe.",
          button: "Confirm my email",
          note: "If you did not create an account, you can ignore this email.",
        }
      : {
          subject: `Reset your ${ctx.shopName} password`,
          chip: "Password reset",
          headline: "Choose a new password",
          lead: "We got a request to reset the password for this email address. The button opens a page where you can pick a new one.",
          button: "Reset my password",
          note: "If you did not ask for this, ignore this email. Your password stays the same.",
        };
  const help = ctx.email ? `Questions? Reply to this email or write to ${ctx.email}.` : "Questions? Reply to this email.";

  const text = [copy.headline, "", copy.lead, "", `${copy.button}: ${input.link}`, "", copy.note, "", help, ctx.shopName].join("\n");

  const e = escapeHtml;
  const bricks = [CLAY, MUSTARD, SAGE, SKY_DEEP]
    .map((c) => `<td width="25%" height="6" style="height:6px;line-height:6px;font-size:0;background:${c}">&nbsp;</td>`)
    .join("");
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light only"><title>${e(copy.subject)}</title></head>
<body style="margin:0;padding:0;background:${PAPER}">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:${PAPER}">${e(copy.lead)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${PAPER}"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px"><tr><td style="border-radius:20px;overflow:hidden;background:${BONE}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>${bricks}</tr></table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${INK}"><tr><td style="padding:18px 28px;font-family:${SERIF};font-size:26px;font-weight:700;letter-spacing:.01em;color:${BONE}">${e(ctx.shopName)}</td></tr></table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="padding:28px 28px 30px">
<span style="display:inline-block;padding:5px 12px;border-radius:999px;background:#f7e3b5;font-family:${SANS};font-size:13px;font-weight:700;color:${INK}">${e(copy.chip)}</span>
<h1 style="margin:14px 0 10px;font-family:${SERIF};font-size:30px;line-height:1.15;font-weight:700;color:${INK}">${e(copy.headline)}</h1>
<p style="margin:0 0 10px;font-family:${SANS};font-size:16px;line-height:1.55;color:${INK}">${e(copy.lead)}</p>
<p style="margin:26px 0 0"><a href="${e(input.link)}" style="display:inline-block;background:${CLAY};color:#ffffff;text-decoration:none;font-family:${SANS};font-weight:700;font-size:16px;padding:14px 30px;border-radius:999px">${e(copy.button)}</a></p>
<p style="margin:22px 0 0;font-family:${SANS};font-size:13px;line-height:1.55;color:${SOFT}">If the button does not work, copy this address into your browser:<br><a href="${e(input.link)}" style="color:${CLAY_DEEP};word-break:break-all">${e(input.link)}</a></p>
<p style="margin:18px 0 0;font-family:${SANS};font-size:14px;line-height:1.55;color:${SOFT}">${e(copy.note)}</p>
</td></tr></table>
</td></tr></table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px"><tr><td style="padding:16px 8px 0;font-family:${SANS};font-size:13px;line-height:1.6;color:${SOFT}">${e(help)}</td></tr></table>
</td></tr></table></body></html>`;

  return { subject: copy.subject, text, html };
}
