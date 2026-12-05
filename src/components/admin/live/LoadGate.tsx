"use client";

import type { ReactNode } from "react";
import { SmallButton } from "../ui";

/** Shows a placeholder while an admin screen loads, and a clear message with a retry button when it can't. */
export function LoadGate<T>({ state, reload, children }: { state: { status: "loading" } | { status: "error"; error: string } | { status: "ready"; data: T }; reload: () => void; children: (data: T) => ReactNode }) {
  if (state.status === "loading") return <div className="h-[24rem] animate-pulse rounded-[2rem] bg-ink/6" role="status" aria-label="Loading" />;
  if (state.status === "error") {
    return (
      <div role="alert" className="rounded-[1.5rem] bg-clay/12 p-6 text-clay-deep">
        <p className="font-bold">We couldn&rsquo;t load this.</p>
        <p className="mt-1 text-sm">{state.error}</p>
        <SmallButton onClick={reload} className="mt-4">Try again</SmallButton>
      </div>
    );
  }
  return <>{children(state.data)}</>;
}
