/**
 * Contact form endpoint.
 *
 * Validates the message and, if CONTACT_WEBHOOK_URL is set, forwards it as JSON
 * (point that at Slack, Zapier, Formspree, your own mail relay…). With no webhook
 * configured the request is accepted but reported as `delivered: false`, so the
 * site can be honest with the visitor that nobody will read it yet.
 */

const TOPICS = new Set([
  "A question about a toy",
  "Gift ideas",
  "Something's not right",
  "Just saying hello",
]);

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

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
  if (!EMAIL.test(email)) {
    return Response.json({ ok: false, error: "That email doesn't look right." }, { status: 422 });
  }
  if (message.length < 10) {
    return Response.json({ ok: false, error: "Please write a little more (10 characters or more)." }, { status: 422 });
  }
  if (!TOPICS.has(topic)) {
    return Response.json({ ok: false, error: "Please pick a topic." }, { status: 422 });
  }

  const webhook = process.env.CONTACT_WEBHOOK_URL;
  if (!webhook) {
    return Response.json({ ok: true, delivered: false });
  }

  try {
    const res = await fetch(webhook, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name, email, topic, message, source: "toytale-contact-form" }),
    });
    if (!res.ok) {
      return Response.json({ ok: false, error: "We couldn't deliver that just now. Please try again." }, { status: 502 });
    }
    return Response.json({ ok: true, delivered: true });
  } catch {
    return Response.json({ ok: false, error: "We couldn't deliver that just now. Please try again." }, { status: 502 });
  }
}
