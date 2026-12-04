"use client";

export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto max-w-md py-20 text-center">
      <h1 className="font-display text-2xl font-extrabold">This admin page hit a problem</h1>
      <p className="mt-3 text-ink-soft">{error.message || "Something went wrong."}</p>
      <button type="button" onClick={reset} className="mt-6 inline-flex h-11 items-center rounded-full bg-ink px-6 font-display font-bold text-bone">
        Try again
      </button>
    </div>
  );
}
