"use client";

import { useEffect } from "react";
import { useSessionStore } from "@/store/useSessionStore";
import { useBackendLive } from "./BackendProvider";

/** When Firebase is on, asks the server who is signed in, but only if the "tt_auth" hint cookie says someone might be. */
export function SessionBootstrap() {
  const live = useBackendLive();
  useEffect(() => {
    if (!live) return;
    const maybeSignedIn = document.cookie.split("; ").includes("tt_auth=1");
    const { load, clear } = useSessionStore.getState();
    if (maybeSignedIn) void load();
    else clear();
  }, [live]);
  return null;
}
