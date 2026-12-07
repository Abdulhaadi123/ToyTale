"use client";

import { useEffect, useRef } from "react";
import { api } from "@/lib/api";
import { mergeWishlists } from "@/lib/account/wishlist-merge";
import { useSessionStore } from "@/store/useSessionStore";
import { useWishlistStore } from "@/store/useShopperStore";
import { useBackendLive } from "./BackendProvider";

/**
 * With Firebase on, a signed-in customer's wishlist follows their account: toys saved before logging in are added to the
 * saved list, and every change after that is saved. Visitors who are not signed in keep their wishlist in this browser.
 */
export function WishlistSync() {
  const live = useBackendLive();
  const uid = useSessionStore((s) => s.user?.uid ?? null);
  const merged = useRef<string | null>(null);
  // The list the merge below put into the browser. The merge already saves what needs saving, so the change watcher skips it.
  const fromMerge = useRef<string[] | null>(null);

  useEffect(() => {
    if (!live || !uid || merged.current === uid) return;
    merged.current = uid;
    void (async () => {
      const res = await api<{ ids: string[] }>("GET", "/api/account/wishlist");
      if (!res.ok) {
        merged.current = null;
        return;
      }
      const { all, changesBrowser, changesAccount } = mergeWishlists(useWishlistStore.getState().ids, res.data.ids);
      // Leave the browser's list alone when the account had nothing new: every change to it is saved to the account again.
      if (changesBrowser) {
        fromMerge.current = all;
        useWishlistStore.setState({ ids: all });
      }
      if (changesAccount) await api("PUT", "/api/account/wishlist", { ids: all });
    })();
  }, [live, uid]);

  useEffect(() => {
    if (!live || !uid) return;
    let timer: number | undefined;
    const stop = useWishlistStore.subscribe((state, previous) => {
      if (merged.current !== uid || state.ids === previous.ids) return;
      if (state.ids === fromMerge.current) {
        fromMerge.current = null;
        return;
      }
      window.clearTimeout(timer);
      timer = window.setTimeout(() => void api("PUT", "/api/account/wishlist", { ids: state.ids }), 700);
    });
    return () => {
      window.clearTimeout(timer);
      stop();
    };
  }, [live, uid]);

  return null;
}
