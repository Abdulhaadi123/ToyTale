"use client";

import Link from "next/link";
import { useState } from "react";
import { Check } from "lucide-react";
import { useBackendLive } from "@/components/backend/BackendProvider";
import { cn } from "@/lib/cn";
import { newsletterService } from "@/lib/services";

/** Email sign-up. Demo: the address is only kept in this browser. */
export function NewsletterForm({ tone = "dark", className }: { tone?: "dark" | "light"; className?: string }) {
  const [email, setEmail] = useState("");
  const live = useBackendLive();
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  const [problem, setProblem] = useState("");
  // a hidden field real visitors never see: bots fill it in, and the server then ignores the sign-up
  const [website, setWebsite] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setState("error");
      return;
    }
    setState("busy");
    setProblem("");
    try {
      await newsletterService.subscribe(email, website);
      setState("done");
    } catch (err) {
      setProblem(err instanceof Error ? err.message : "That didn't work. Please try again.");
      setState("error");
    }
  };

  if (state === "done") {
    return (
      <p className={cn("flex items-center gap-3 rounded-2xl px-5 py-4 font-display font-bold", tone === "dark" ? "bg-bone/12 text-bone" : "bg-sage/40 text-ink", className)} role="status">
        <Check className="h-5 w-5 shrink-0 text-sage" />
        <span>
          You&rsquo;re on the list.
          <span className="mt-1 block text-sm font-medium opacity-75">{live ? (
              <>
                We will write now and then. To leave the list, tell us on the <Link href="/contact" className="underline underline-offset-4">contact page</Link>.
              </>
            ) : (
              "Demo only: the address is saved in this browser, and no email is sent."
            )}</span>
        </span>
      </p>
    );
  }

  return (
    <form onSubmit={submit} className={className} noValidate>
      <div className="flex flex-col gap-3 sm:flex-row">
        <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" value={website} onChange={(e) => setWebsite(e.target.value)} className="absolute -left-[9999px] h-0 w-0 opacity-0" />
        <label htmlFor="newsletter-email" className="sr-only">
          Email address
        </label>
        <input
          id="newsletter-email"
          type="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (state === "error") setState("idle");
          }}
          placeholder="you@example.com"
          autoComplete="email"
          aria-invalid={state === "error"}
          aria-describedby={state === "error" ? "newsletter-error" : undefined}
          className={cn(
            "h-14 min-w-0 flex-1 rounded-full px-6 text-base outline-none ring-1 transition-shadow focus:ring-2 focus:ring-mustard",
            tone === "dark" ? "bg-bone/10 text-bone ring-bone/25 placeholder:text-bone/55" : "bg-paper ring-ink/15 placeholder:text-ink-soft"
          )}
        />
        <button
          type="submit"
          disabled={state === "busy"}
          className="h-14 rounded-full bg-mustard px-8 font-display font-bold text-ink shadow-[0_5px_0_0_#b07d1c] transition-all hover:translate-y-[2px] hover:shadow-[0_3px_0_0_#b07d1c] active:translate-y-[5px] active:shadow-none disabled:opacity-60"
        >
          {state === "busy" ? "Joining…" : "Join the list"}
        </button>
      </div>
      {state === "error" && (
        <p id="newsletter-error" className="mt-3 text-sm font-semibold text-mustard" role="alert">
          {problem || "Please enter a valid email address."}
        </p>
      )}
    </form>
  );
}
