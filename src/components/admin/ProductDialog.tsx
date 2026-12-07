"use client";

import { useMemo, useState } from "react";
import { BRANDS, CATEGORIES, PAL, SKILLS, ageBandsFor, formatAge, type BrandId, type CategoryId, type PaletteName, type SkillId } from "@/data/catalog";
import { ART_KINDS, type ArtKind } from "@/components/product/art/kinds";
import { ProductArt } from "@/components/product/art";
import { mixHex } from "@/lib/color";
import { cn } from "@/lib/cn";
import type { AdminProduct } from "@/lib/admin/catalog";
import { useAdminStore, type CreatedProduct } from "@/store/useAdminStore";
import { CheckField, Field, SelectField, TextAreaField } from "@/components/ui/Form";
import { Dialog, SmallButton } from "./ui";

const kebab = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48);
const PAPER = "#fbf7ee";

interface FormState {
  name: string; tagline: string; category: CategoryId; brand: BrandId;
  ageMin: string; ageMax: string; price: string; salePrice: string; stock: string;
  description: string; box: string; skills: SkillId[]; art: ArtKind; palette: PaletteName; hidden: boolean;
}

function initial(p?: AdminProduct, detail?: { description: string; box: string[] }): FormState {
  return {
    name: p?.name ?? "", tagline: p?.tagline ?? "", category: p?.categories[0] ?? CATEGORIES[0].id, brand: p?.brand ?? "toytale",
    ageMin: String(p?.ageMin ?? 3), ageMax: String(p?.ageMax ?? 8), price: p ? String(p.price) : "", salePrice: p?.salePrice ? String(p.salePrice) : "",
    stock: p ? String(p.stock) : "20", description: detail?.description ?? "", box: detail?.box.join("\n") ?? "", skills: p?.skills ?? ["creativity"],
    art: p?.media.kind === "art" ? p.media.art : "blocks", palette: "sunrise", hidden: p?.hidden ?? false,
  };
}

/** Add a product, or edit one. Built-in catalog products keep their pictures and copy: edits are saved as overrides. */
export function ProductDialog({ open, onClose, product }: { open: boolean; onClose: () => void; product?: AdminProduct }) {
  return open ? <Form key={product?.id ?? "new"} onClose={onClose} product={product} /> : null;
}

function Form({ onClose, product }: { onClose: () => void; product?: AdminProduct }) {
  const createProduct = useAdminStore((s) => s.createProduct);
  const updateCreated = useAdminStore((s) => s.updateCreated);
  const editProduct = useAdminStore((s) => s.editProduct);
  const setStock = useAdminStore((s) => s.setStock);
  const created = useAdminStore((s) => s.created.find((c) => c.id === product?.id));
  const builtIn = !!product && !product.local;
  const [f, setF] = useState<FormState>(() => initial(product, created ? { description: created.description, box: created.box } : undefined));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = (patch: Partial<FormState>) => setF((x) => ({ ...x, ...patch }));
  const palette = PAL[f.palette];
  const preview = useMemo(() => <ProductArt art={f.art} palette={palette} />, [f.art, palette]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const err: Record<string, string> = {};
    const price = Number(f.price);
    const sale = f.salePrice.trim() ? Number(f.salePrice) : undefined;
    const stock = Number(f.stock);
    const ageMin = Number(f.ageMin);
    const ageMax = Number(f.ageMax);
    if (f.name.trim().length < 3) err.name = "Please enter a product name.";
    if (f.tagline.trim().length < 3) err.tagline = "Add a short line that describes it.";
    if (!Number.isFinite(price) || price < 1) err.price = "Enter a price in PKR.";
    if (sale !== undefined && (!Number.isFinite(sale) || sale < 1 || sale >= price)) err.salePrice = "A sale price must be lower than the price.";
    if (!Number.isInteger(stock) || stock < 0) err.stock = "Stock must be a whole number, 0 or more.";
    if (!builtIn) {
      if (!(ageMin >= 0 && ageMax <= 16 && ageMax > ageMin)) err.age = "Enter an age range, for example 3 to 8 years.";
      if (f.description.trim().length < 20) err.description = "Write at least a sentence or two.";
    }
    setErrors(err);
    if (Object.keys(err).length) return;

    if (builtIn && product) {
      const rest = product.categories.filter((c) => c !== f.category);
      editProduct(product.id, { name: f.name.trim(), tagline: f.tagline.trim(), price, salePrice: sale ?? null, categories: [f.category, ...rest], hidden: f.hidden });
      setStock(product.id, stock);
      return onClose();
    }

    const box = f.box.split("\n").map((l) => l.trim()).filter(Boolean);
    const base: Omit<CreatedProduct, "id" | "slug" | "createdAt"> = {
      name: f.name.trim(), tagline: f.tagline.trim(), brand: f.brand, categories: [f.category],
      ageMin, ageMax, ageLabel: formatAge(ageMin, ageMax), ageBands: ageBandsFor(ageMin, ageMax),
      price, salePrice: sale, stock, rating: 0, reviewCount: 0, popularity: 40, skills: f.skills, purposes: [],
      isNew: true, isBestseller: false, isTrending: false, hasStory: false,
      tint: mixHex(palette.a, PAPER, 0.74), accent: palette.a, shape: "squircle",
      media: { kind: "art", art: f.art, palette }, collections: [], description: f.description.trim(), box,
    };
    if (product) {
      updateCreated(product.id, base);
      setStock(product.id, stock);
      if (f.hidden !== product.hidden) editProduct(product.id, { hidden: f.hidden });
    } else {
      const id = `local-${Date.now().toString(36)}`;
      createProduct({ ...base, id, slug: `local-${kebab(f.name)}-${id.slice(6)}`, createdAt: new Date().toISOString().slice(0, 10) });
    }
    onClose();
  };

  return (
    <Dialog open onClose={onClose} title={product ? `Edit ${product.name}` : "Add a product"} wide>
      <form onSubmit={submit} noValidate className="grid gap-5 sm:grid-cols-2">
        {builtIn && <p className="rounded-2xl bg-ink/6 p-4 text-sm leading-relaxed text-ink-soft sm:col-span-2">This is a built-in catalog product. Changes are saved as overrides in this browser, and its pictures and description stay as they are.</p>}
        <Field label="Product name" className="sm:col-span-2" value={f.name} onChange={(e) => set({ name: e.target.value })} error={errors.name} />
        <Field label="Short tagline" className="sm:col-span-2" value={f.tagline} onChange={(e) => set({ tagline: e.target.value })} error={errors.tagline} />
        <SelectField label="Category" options={CATEGORIES.map((c) => ({ value: c.id, label: c.name }))} value={f.category} onChange={(e) => set({ category: e.target.value as CategoryId })} />
        {!builtIn ? <SelectField label="Brand" options={BRANDS.map((b) => ({ value: b.id, label: b.name }))} value={f.brand} onChange={(e) => set({ brand: e.target.value as BrandId })} /> : <span />}
        <Field label="Price (PKR)" type="number" inputMode="numeric" min={1} value={f.price} onChange={(e) => set({ price: e.target.value })} error={errors.price} />
        <Field label="Sale price (PKR)" optional type="number" inputMode="numeric" min={1} value={f.salePrice} onChange={(e) => set({ salePrice: e.target.value })} error={errors.salePrice} />
        <Field label="Units in stock" type="number" inputMode="numeric" min={0} value={f.stock} onChange={(e) => set({ stock: e.target.value })} error={errors.stock} />
        {!builtIn && (
          <fieldset className="grid grid-cols-2 gap-3">
            <legend className="sr-only">Age range in years</legend>
            <Field label="Age from (years)" type="number" step="0.5" min={0} max={16} value={f.ageMin} onChange={(e) => set({ ageMin: e.target.value })} error={errors.age} />
            <Field label="Age to (years)" type="number" step="0.5" min={0} max={16} value={f.ageMax} onChange={(e) => set({ ageMax: e.target.value })} />
          </fieldset>
        )}
        {!builtIn && (
          <>
            <TextAreaField label="Description" className="sm:col-span-2" value={f.description} onChange={(e) => set({ description: e.target.value })} error={errors.description} />
            <TextAreaField label="What is in the box" optional className="sm:col-span-2" hint="One item per line." value={f.box} onChange={(e) => set({ box: e.target.value })} />
            <fieldset className="sm:col-span-2">
              <legend className="mb-2 text-sm font-semibold">Skills it supports</legend>
              <div className="flex flex-wrap gap-2">
                {SKILLS.map((s) => {
                  const on = f.skills.includes(s.id);
                  return (
                    <button key={s.id} type="button" aria-pressed={on} onClick={() => set({ skills: on ? f.skills.filter((x) => x !== s.id) : [...f.skills, s.id] })} className={cn("h-10 rounded-full px-4 text-sm font-bold ring-1 transition-colors", on ? "bg-ink text-bone ring-ink" : "ring-ink/20 hover:ring-ink")}>
                      {s.label}
                    </button>
                  );
                })}
              </div>
            </fieldset>
            <div className="grid items-center gap-5 rounded-2xl bg-paper p-4 sm:col-span-2 sm:grid-cols-[7rem_1fr_1fr]">
              <div className="mx-auto aspect-square w-28 rounded-2xl" style={{ backgroundColor: mixHex(palette.a, PAPER, 0.74) }}>{preview}</div>
              <SelectField label="Picture" options={ART_KINDS.map((k) => ({ value: k, label: k }))} value={f.art} onChange={(e) => set({ art: e.target.value as ArtKind })} />
              <SelectField label="Colours" options={Object.keys(PAL)} value={f.palette} onChange={(e) => set({ palette: e.target.value as PaletteName })} />
              <p className="text-xs text-ink-soft sm:col-span-3">New products use an illustration in this demo. A real shop would upload photographs.</p>
            </div>
          </>
        )}
        <CheckField className="sm:col-span-2" checked={f.hidden} onChange={(e) => set({ hidden: e.target.checked })} label="Hide from the store" hint="Hidden products stay in the admin but disappear from every shop page." />
        <div className="flex flex-wrap gap-3 sm:col-span-2">
          <button type="submit" className="inline-flex h-12 items-center rounded-full bg-ink px-8 font-display font-bold text-bone transition-transform hover:scale-105">{product ? "Save changes" : "Add product"}</button>
          <SmallButton onClick={onClose} className="!h-12 !px-7">Cancel</SmallButton>
        </div>
      </form>
    </Dialog>
  );
}
