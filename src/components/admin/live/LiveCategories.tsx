"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { ExternalLink } from "lucide-react";
import { CATEGORIES } from "@/data/catalog";
import { adminApi, useAdminResource } from "@/lib/admin/liveApi";
import { Notice } from "@/components/ui/Form";
import { ProductArt } from "@/components/product/art";
import { AdminPage, Card, Pill, rowCls, tableWrap, td, th } from "../ui";
import { LoadGate } from "./LoadGate";

/** Categories once Firebase is on: switching one off is saved to the store settings and takes effect across the shop. */
export function LiveCategories() {
  const loadProducts = useCallback(() => adminApi.list(), []);
  const loadSettings = useCallback(() => adminApi.settings(), []);
  const products = useAdminResource(loadProducts);
  const settings = useAdminResource(loadSettings);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");

  const toggle = async (id: string, hide: boolean) => {
    if (settings.state.status !== "ready") return;
    const current = settings.state.data.settings.hiddenCategories;
    const next = hide ? [...new Set([...current, id])] : current.filter((x) => x !== id);
    setBusy(id);
    setError("");
    const res = await adminApi.saveSettings({ hiddenCategories: next });
    setBusy(null);
    if (res.ok) settings.mutate(() => ({ settings: res.data.settings }));
    else setError(res.error);
  };

  return (
    <LoadGate state={settings.state} reload={settings.reload}>
      {({ settings: s }) => {
        const list = products.state.status === "ready" ? products.state.data.products : [];
        const counts = (id: string) => {
          const inCat = list.filter((p) => p.cats.includes(id as never));
          return { total: inCat.length, visible: inCat.filter((p) => p.published).length };
        };
        return (
          <AdminPage title="Categories" intro="The 20 categories shoppers browse. Switching one off removes it from the menu, the shop filters and its own page; its products stay on sale.">
            {error && <Notice tone="error" className="mb-5">{error}</Notice>}
            <Card flush>
              <div className={tableWrap}>
                <table className="w-full min-w-[44rem]">
                  <caption className="sr-only">Categories</caption>
                  <thead><tr><th className={th}>Category</th><th className={th}>Products</th><th className={th}>In menu and filters</th><th className={th}><span className="sr-only">Links</span></th></tr></thead>
                  <tbody>
                    {CATEGORIES.map((c) => {
                      const n = counts(c.id);
                      const off = s.hiddenCategories.includes(c.id);
                      return (
                        <tr key={c.id} className={rowCls}>
                          <td className={td}>
                            <div className="flex items-center gap-3.5">
                              <span className="block h-12 w-12 shrink-0 overflow-hidden rounded-xl p-1" style={{ backgroundColor: c.tint }}><ProductArt art={c.art} palette={c.palette} /></span>
                              <div className="min-w-0"><p className="font-bold">{c.name}</p><p className="max-w-[26rem] truncate text-xs text-ink-soft">{c.blurb}</p></div>
                            </div>
                          </td>
                          <td className={`${td} tabular-nums`}>{products.state.status === "ready" ? <>{n.total} <span className="text-ink-soft">({n.visible} visible)</span></> : "…"}</td>
                          <td className={td}>
                            <label className="inline-flex cursor-pointer items-center gap-3">
                              <input type="checkbox" role="switch" checked={!off} disabled={busy !== null} onChange={(e) => toggle(c.id, !e.target.checked)} className="peer sr-only" />
                              <span aria-hidden="true" className="relative h-7 w-12 rounded-full bg-ink/20 transition-colors peer-checked:bg-sage-deep peer-disabled:opacity-60 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-clay after:absolute after:left-1 after:top-1 after:h-5 after:w-5 after:rounded-full after:bg-bone after:transition-transform peer-checked:after:translate-x-5" />
                              <span className="text-sm font-semibold"><span className="sr-only">{c.name}: </span>{off ? <Pill tone="neutral">Hidden</Pill> : <Pill tone="good">Shown</Pill>}</span>
                            </label>
                          </td>
                          <td className={`${td} text-right`}><Link href={`/category/${c.id}`} className="inline-flex items-center gap-1.5 text-sm font-bold underline-offset-4 hover:underline">View <ExternalLink className="h-3.5 w-3.5" /></Link></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>
            <p className="mt-5 max-w-[64ch] text-sm leading-relaxed text-ink-soft">The category list itself is part of the shop&rsquo;s design (each has its own artwork and page), so it is fixed. What you can change is which ones are shown.</p>
          </AdminPage>
        );
      }}
    </LoadGate>
  );
}
