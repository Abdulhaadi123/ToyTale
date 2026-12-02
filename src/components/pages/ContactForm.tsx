"use client";

import { useState } from "react";
import { Send } from "lucide-react";
import { cn } from "@/lib/cn";

const TOPICS = [
  "A question about a toy",
  "Gift ideas",
  "Something's not right",
  "Just saying hello",
] as const;

type Status = "idle" | "sending" | "sent" | "error";

export function ContactForm() {
  const [status, setStatus] = useState<Status>("idle");
  const [delivered, setDelivered] = useState(false);
  const [topic, setTopic] = useState<string>(TOPICS[0]);
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    setStatus("sending");
    setError("");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: data.get("name"),
          email: data.get("email"),
          message: data.get("message"),
          website: data.get("website"),
          topic,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; delivered?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setError(json.error ?? "Something went wrong. Please try again.");
        setStatus("error");
        return;
      }
      setDelivered(Boolean(json.delivered));
      setStatus("sent");
      form.reset();
    } catch {
      setError("We couldn't reach the server. Please try again in a moment.");
      setStatus("error");
    }
  }

  if (status === "sent") {
    return (
      <div className="fade-up rounded-[2.6rem] bg-sage/45 p-10 sm:p-14" role="status">
        <h2 className="display-lg">Thank you, truly.</h2>
        <p className="story-voice mt-4 text-[1.7rem] leading-snug">
          {delivered
            ? "Your message is on its way. We'll write back."
            : "Your message was received by the site."}
        </p>
        {!delivered && (
          <p className="mt-4 max-w-md text-ink/75">
            Heads up: this demo isn&rsquo;t connected to an inbox yet, so nobody will see it. When delivery is switched on, this is where it goes.
          </p>
        )}
        <button
          type="button"
          onClick={() => setStatus("idle")}
          className="mt-8 rounded-full bg-ink px-6 py-3 font-display font-bold text-bone"
        >
          Write another
        </button>
      </div>
    );
  }

  const field =
    "mt-2 w-full rounded-2xl bg-bone px-5 py-4 text-[1.05rem] text-ink shadow-paper outline-none ring-1 ring-ink/12 transition-shadow placeholder:text-ink/40 focus:ring-2 focus:ring-clay";

  return (
    <form onSubmit={onSubmit} className="space-y-7" noValidate={false}>
      <fieldset>
        <legend className="eyebrow text-ink-soft">What&rsquo;s it about?</legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {TOPICS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTopic(t)}
              aria-pressed={topic === t}
              className={cn(
                "rounded-full px-5 py-2.5 font-display font-bold transition-all duration-300 ease-spring",
                topic === t ? "bg-ink text-bone shadow-[0_4px_0_0_var(--color-ink-deep)]" : "bg-bone ring-1 ring-ink/12 hover:-translate-y-0.5"
              )}
            >
              {t}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-7 sm:grid-cols-2">
        <label className="block">
          <span className="eyebrow text-ink-soft">Your name</span>
          <input name="name" required maxLength={80} autoComplete="name" className={field} placeholder="Someone lovely" />
        </label>
        <label className="block">
          <span className="eyebrow text-ink-soft">Your email</span>
          <input name="email" type="email" required maxLength={120} autoComplete="email" className={field} placeholder="you@example.com" />
        </label>
      </div>

      <label className="block">
        <span className="eyebrow text-ink-soft">Your message</span>
        <textarea name="message" required minLength={10} maxLength={2000} rows={7} className={cn(field, "resize-y")} placeholder="Tell us a first line…" />
      </label>

      {/* honeypot: real people never see or fill this */}
      <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden="true">
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      {status === "error" && (
        <p role="alert" className="rounded-2xl bg-clay/15 px-5 py-3 font-semibold text-clay-deep">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={status === "sending"}
        className="inline-flex h-14 items-center gap-3 rounded-full bg-clay px-8 font-display text-base font-bold text-bone shadow-[0_6px_0_0_var(--color-clay-deep)] transition-all hover:translate-y-[3px] hover:shadow-[0_3px_0_0_var(--color-clay-deep)] disabled:opacity-60"
      >
        {status === "sending" ? "Sending…" : "Send it"}
        <Send className="h-4 w-4" />
      </button>
    </form>
  );
}
