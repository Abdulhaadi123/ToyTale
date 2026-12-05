"use client";

import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { useCatalog } from "@/components/backend/CatalogProvider";
import { useAdminCatalog } from "@/lib/admin/catalog";
import { useAdminStore } from "@/store/useAdminStore";
import { ProductArt } from "@/components/product/art";
import { AdminPage, Card, Pill, rowCls, tableWrap, td, th } from "./ui";
import { useBackendLive } from "@/components/backend/BackendProvider";
import { LiveCategories } from "./live/LiveCategories";

function DemoCategories() {
  const { categories } = useCatalog();
  const products = useAdminCatalog();
  const hidden = useAdminStore((s) => s.hiddenCategories);
  const setHidden = useAdminStore((s) => s.setCategoryHidden);
  const counts = (id: string) => {
    const inCat = products.filter((p) => p.categories.includes(id as never));
    return { total: inCat.length, visible: inCat.filter((p) => !p.hidden).length };
  };
  return (
    <AdminPage title="Categories" intro="The 20 categories shoppers browse. Hiding one removes it from the menu and the shop filters; its products stay on sale.">
      <Card flush>
        <div className={tableWrap}>
          <table className="w-full min-w-[44rem]">
            <caption className="sr-only">Categories</caption>
            <thead><tr><th className={th}>Category</th><th className={th}>Products</th><th className={th}>In menu and filters</th><th className={th}><span className="sr-only">Links</span></th></tr></thead>
            <tbody>
              {categories.map((c) => {
                const n = counts(c.id);
                const off = !!hidden[c.id];
                return (
                  <tr key={c.id} className={rowCls}>
                    <td className={td}>
                      <div className="flex items-center gap-3.5">
                        <span className="block h-12 w-12 shrink-0 overflow-hidden rounded-xl p-1" style={{ backgroundColor: c.tint }}><ProductArt art={c.art} palette={c.palette} /></span>
                        <div className="min-w-0"><p className="font-bold">{c.name}</p><p className="max-w-[26rem] truncate text-xs text-ink-soft">{c.blurb}</p></div>
                      </div>
                    </td>
                    <td className={`${td} tabular-nums`}>{n.total} <span className="text-ink-soft">({n.visible} visible)</span></td>
                    <td className={td}>
                      <label className="inline-flex cursor-pointer items-center gap-3">
                        <input type="checkbox" role="switch" checked={!off} onChange={(e) => setHidden(c.id, !e.target.checked)} className="peer sr-only" />
                        <span aria-hidden="true" className="relative h-7 w-12 rounded-full bg-ink/20 transition-colors peer-checked:bg-sage-deep peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-clay after:absolute after:left-1 after:top-1 after:h-5 after:w-5 after:rounded-full after:bg-bone after:transition-transform peer-checked:after:translate-x-5" />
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
      <p className="mt-5 max-w-[64ch] text-sm leading-relaxed text-ink-soft">Adding brand-new categories needs new pages and artwork, so it is a catalogue change rather than an admin form in this demo. In a connected shop this table would also create, rename and reorder categories.</p>
    </AdminPage>
  );
}

/** With Firebase on, the hidden categories are saved in the store settings; otherwise the browser-only demo. */
export function AdminCategories() {
  return useBackendLive() ? <LiveCategories /> : <DemoCategories />;
}
