import * as z from "zod";
import { saveMessage } from "@/server/community";
import { isBackendConfigured } from "@/server/firebase/config";
import { ApiError, assertSameOrigin } from "@/server/http";
import { enforceLimit } from "@/server/rate-limit";
import { currentUser } from "@/server/session";

/**
 * Contact form endpoint.
 *
 * Validates the message. With Firebase on it is saved for the shop owner (Admin -> Messages) and reported as
 * `delivered: true`. If CONTACT_WEBHOOK_URL is set it is also forwarded as JSON (point that at Slack, Zapier, Formspree,
 * your own mail relay…). With neither, the request is accepted but reported as `delivered: false`, so the site can be
 * honest with the visitor that nobody will read it yet.
 */

const TOPICS_LIST = ["A question about a toy", "Gift ideas", "Something's not right", "Just saying hello"] as const;
const TOPICS = new Set<string>(TOPICS_LIST);

// the same email check the rest of the shop uses; a looser pattern let "?", "&" and "#" through, which would add extra
// parts (such as a hidden copy address) to the "Reply" link the owner clicks in the admin
const EMAIL = z.email();

function clean(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ ok: false, error: "That didn't look like a message." }, { status: 400 });
  }

  // honeypot: bots fill it, people can't see it. Pretend all is well.
  if (clean(body.website, 200)) {
    return Response.json({ ok: true, delivered: false });
  }

  const name = clean(body.name, 80);
  const email = clean(body.email, 120);
  const message = clean(body.message, 2000);
  const topic = clean(body.topic, 60);

  if (!name) return Response.json({ ok: false, error: "Please add your name." }, { status: 422 });
  if (!EMAIL.safeParse(email).success) {
    return Response.json({ ok: false, error: "That email doesn't look right." }, { status: 422 });
  }
  if (message.length < 10) {
    return Response.json({ ok: false, error: "Please write a little more (10 characters or more)." }, { status: 422 });
  }
  if (!TOPICS.has(topic)) {
    return Response.json({ ok: false, error: "Please pick a topic." }, { status: 422 });
  }

  // with Firebase on the message is saved in the database for the shop owner
  let saved = false;
  if (isBackendConfigured()) {
    try {
      assertSameOrigin(request);
      await enforceLimit(request, "contact", 8, 3600, "You've sent several messages already. Please try again in a while.");
      const user = await currentUser();
      await saveMessage({ name, email: email.toLowerCase(), topic: topic as (typeof TOPICS_LIST)[number], message }, user?.uid ?? null);
      saved = true;
    } catch (e) {
      if (e instanceof ApiError) return Response.json({ ok: false, error: e.message }, { status: e.status });
      console.error("[contact] could not save the message:", e);
    }
  }

  const webhook = process.env.CONTACT_WEBHOOK_URL;
  if (!webhook) {
    return saved ? Response.json({ ok: true, delivered: true }) : Response.json({ ok: true, delivered: false });
  }

  try {
    const res = await fetch(webhook, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name, email, topic, message, source: "toytale-contact-form" }),
    });
    if (!res.ok && !saved) {
      return Response.json({ ok: false, error: "We couldn't deliver that just now. Please try again." }, { status: 502 });
    }
    return Response.json({ ok: true, delivered: true });
  } catch {
    // saved in the database already? Then it is not lost, even though the webhook is down.
    if (saved) return Response.json({ ok: true, delivered: true });
    return Response.json({ ok: false, error: "We couldn't deliver that just now. Please try again." }, { status: 502 });
  }
}
