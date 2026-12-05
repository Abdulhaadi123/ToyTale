"use client";

import { useRef, useState } from "react";
import { ImagePlus, Plus, Trash2, Upload } from "lucide-react";
import { BRANDS, PAL, PURPOSES, SKILLS } from "@/data/catalog";
import { useCatalog } from "@/components/backend/CatalogProvider";
import { docToSummary, type ProductDoc } from "@/data/catalog/doc";
import { ART_KINDS } from "@/components/product/art/kinds";
import { ProductArt } from "@/components/product/art";
import { ProductMedia } from "@/components/product/ProductMedia";
import { adminApi, shrinkPicture, uploadPhoto, type ProductForm } from "@/lib/admin/liveApi";
import { cn } from "@/lib/cn";
import { mixHex } from "@/lib/color";
import { CheckField, Field, Notice, SelectField, TextAreaField } from "@/components/ui/Form";
import { Dialog, SmallButton } from "../ui";

const PAPER = "#fbf7ee";
const kebab = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 24);

interface OptionState {
  /** stays the same for the life of the option, so carts and orders that mention it keep working */
  id: string;
  label: string;
  swatch: string;
  priceDelta: string;
  stock: string;
}

interface FormState {
  name: string;
  tag: string;
  brand: string;
  cats: string[];
  ageMin: string;
  ageMax: string;
  price: string;
  sale: string;
  stock: string;
  skills: string[];
  purposes: string[];
  desc: string;
  box: string;
  mat: string;
  dims: string;
  weight: string;
  pcs: string;
  power: string;
  hasOptions: boolean;
  groupId: string;
  groupLabel: string;
  options: OptionState[];
  photoSrc: string;
  zoom: number;
  focusX: number;
  focusY: number;
  art: string;
  pal: string;
  trending: boolean;
  bestseller: boolean;
  published: boolean;
}

function initial(p?: ProductDoc): FormState {
  const v = p?.variants;
  return {
    name: p?.name ?? "",
    tag: p?.tag ?? "",
    brand: p?.brand ?? "toytale",
    cats: p?.cats ?? [],
    ageMin: String(p?.age[0] ?? 3),
    ageMax: String(p?.age[1] ?? 8),
    price: p ? String(p.price) : "",
    sale: p?.sale ? String(p.sale) : "",
    stock: p ? String(p.stock ?? 0) : "20",
    skills: p?.skills ?? [],
    purposes: p?.purposes ?? [],
    desc: p?.desc ?? "",
    box: (p?.box ?? []).join("\n"),
    mat: p?.mat ?? "",
    dims: p?.dims ?? "",
    weight: p?.weight ?? "",
    pcs: p?.pcs ?? "",
    power: p?.power ?? "",
    hasOptions: !!v,
    groupId: v?.id ?? "option",
    groupLabel: v?.label ?? "Colour",
    options: v
      ? v.options.map((o) => ({ id: o.id, label: o.label, swatch: o.swatch ?? "", priceDelta: o.priceDelta ? String(o.priceDelta) : "", stock: o.stock !== undefined ? String(o.stock) : "" }))
      : [],
    photoSrc: p?.photo?.src ?? "",
    zoom: p?.photo?.focus.zoom ?? 1.2,
    focusX: p?.photo?.focus.x ?? 50,
    focusY: p?.photo?.focus.y ?? 50,
    art: (p?.art as string | undefined) ?? "blocks",
    pal: typeof p?.pal === "string" ? p.pal : "sunrise",
    trending: p?.trending ?? false,
    bestseller: (p?.pop ?? 0) >= 85,
    published: p?.published ?? true,
  };
}

const isWhole = (s: string) => /^-?\d+$/.test(s.trim());

/** Checks the form the way the server will, so mistakes are shown right next to the field. */
function validate(f: FormState): { errors: Record<string, string>; body?: ProductForm } {
  const e: Record<string, string> = {};
  const price = Number(f.price);
  const sale = f.sale.trim() ? Number(f.sale) : undefined;
  const stock = Number(f.stock);
  const ageMin = Number(f.ageMin);
  const ageMax = Number(f.ageMax);
  if (f.name.trim().length < 3) e.name = "Please enter a product name.";
  if (f.tag.trim().length < 3) e.tag = "Add a short line that describes it.";
  if (f.cats.length === 0) e.cats = "Choose at least one category.";
  if (!(ageMin >= 0 && ageMax <= 16 && ageMax > ageMin)) e.age = "Enter an age range, for example 3 to 8 years.";
  if (!isWhole(f.price) || price < 1) e.price = "Enter a price in whole rupees.";
  if (sale !== undefined && (!isWhole(f.sale) || sale < 1 || sale >= price)) e.sale = "A sale price must be a whole number below the price.";
  if (!isWhole(f.stock) || stock < 0) e.stock = "Stock must be a whole number, 0 or more.";
  if (f.desc.trim().length < 20) e.desc = "Write at least a sentence or two.";
  if (f.mat.trim().length < 2) e.mat = "Say what it is made of.";

  let variants: ProductForm["variants"] = null;
  if (f.hasOptions) {
    const options = f.options.map((o) => ({ ...o, label: o.label.trim() }));
    if (!f.groupLabel.trim()) e.groupLabel = "Name the choice, for example Colour or Size.";
    if (options.length < 2) e.options = "Add at least two options.";
    else if (options.some((o) => !o.label)) e.options = "Every option needs a name.";
    else if (options.some((o) => o.priceDelta.trim() && !isWhole(o.priceDelta))) e.options = "A price change must be a whole number (use a minus sign for cheaper).";
    else if (options.some((o) => o.stock.trim() && (!isWhole(o.stock) || Number(o.stock) < 0))) e.options = "Option stock must be a whole number, 0 or more.";
    else if (new Set(options.map((o) => o.label.toLowerCase())).size !== options.length) e.options = "Each option needs its own name.";
    else
      variants = {
        id: f.groupId,
        label: f.groupLabel.trim(),
        options: options.map((o) => ({
          id: o.id,
          label: o.label,
          ...(o.swatch ? { swatch: o.swatch } : {}),
          ...(o.priceDelta.trim() ? { priceDelta: Number(o.priceDelta) } : {}),
          ...(o.stock.trim() ? { stock: Number(o.stock) } : {}),
        })),
      };
  }
  if (Object.keys(e).length) return { errors: e };
  const text = (s: string) => (s.trim() ? s.trim() : undefined);
  return {
    errors: e,
    body: {
      name: f.name.trim(),
      tag: f.tag.trim(),
      brand: f.brand,
      cats: f.cats,
      age: [ageMin, ageMax],
      price,
      sale: sale ?? null,
      stock,
      skills: f.skills,
      purposes: f.purposes,
      desc: f.desc.trim(),
      box: f.box.split("\n").map((l) => l.trim()).filter(Boolean),
      mat: f.mat.trim(),
      dims: text(f.dims),
      weight: text(f.weight),
      pcs: text(f.pcs),
      power: text(f.power),
      variants,
      photo: f.photoSrc.trim() ? { src: f.photoSrc.trim(), focus: { x: f.focusX, y: f.focusY, zoom: f.zoom } } : null,
      art: f.art,
      pal: f.pal,
      trending: f.trending,
      bestseller: f.bestseller,
      published: f.published,
    },
  };
}

function Chips({ legend, options, value, onChange, error, max }: { legend: string; options: readonly { id: string; label: string }[]; value: string[]; onChange: (v: string[]) => void; error?: string; max?: number }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const on = value.includes(o.id);
          const full = !on && max !== undefined && value.length >= max;
          return (
            <button
              key={o.id}
              type="button"
              aria-pressed={on}
              disabled={full}
              onClick={() => onChange(on ? value.filter((x) => x !== o.id) : [...value, o.id])}
              className={cn("h-10 rounded-full px-4 text-sm font-bold ring-1 transition-colors disabled:opacity-40", on ? "bg-ink text-bone ring-ink" : "ring-ink/20 hover:ring-ink")}
            >
              {o.label}
            </button>
          );
        })}
      </div>
      {error && <p role="alert" className="mt-1.5 text-sm font-semibold text-clay-deep">{error}</p>}
    </fieldset>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-5 border-t border-ink/10 pt-6 first:border-0 first:pt-0 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <h3 className="font-display text-base font-extrabold">{title}</h3>
        {hint && <p className="mt-1 text-sm text-ink-soft">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

/** Add a product or edit one: every field the shop shows, the option picker, and the photo. */
export function LiveProductDialog({ product, storage, onClose, onSaved }: { product?: ProductDoc; storage: boolean; onClose: () => void; onSaved: (p: ProductDoc, created: boolean) => void }) {
  const { categories } = useCatalog();
  const [f, setF] = useState<FormState>(() => initial(product));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const set = (patch: Partial<FormState>) => setF((x) => ({ ...x, ...patch }));

  const palette = PAL[f.pal as keyof typeof PAL] ?? PAL.sunrise;
  const tint = product ? docToSummary(product).tint : mixHex(palette.a, PAPER, 0.74);
  const previewProduct = {
    name: f.name || "Product",
    ageLabel: `${f.ageMin} to ${f.ageMax}`,
    tint: f.photoSrc ? tint : mixHex(palette.a, PAPER, 0.74),
    shape: "squircle" as const,
    media: f.photoSrc
      ? { kind: "photo" as const, src: f.photoSrc, focus: { x: f.focusX, y: f.focusY, zoom: f.zoom }, svg: f.photoSrc.endsWith(".svg") }
      : { kind: "art" as const, art: f.art as never, palette },
  };

  const pickFile = async (file: File | undefined) => {
    if (!file) return;
    setUploadError("");
    setUploading(true);
    try {
      const small = await shrinkPicture(file);
      const res = await uploadPhoto(small, "photo.webp");
      if (res.ok) set({ photoSrc: res.data.url });
      else setUploadError(res.error);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "We couldn't use that picture.");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    const { errors: found, body } = validate(f);
    setErrors(found);
    setFormError("");
    if (!body) {
      setFormError("Please fix the highlighted fields and try again.");
      return;
    }
    setSaving(true);
    const res = product ? await adminApi.update(product.id, body) : await adminApi.create(body);
    setSaving(false);
    if (res.ok) return onSaved(res.data.product, !product);
    setErrors(res.fields ?? {});
    setFormError(res.error);
  };

  const addOption = () => {
    const taken = new Set(f.options.map((o) => o.id));
    let n = f.options.length + 1;
    while (taken.has(`option-${n}`)) n += 1;
    set({ options: [...f.options, { id: `option-${n}`, label: "", swatch: "", priceDelta: "", stock: "" }] });
  };
  const renameOption = (index: number, label: string) =>
    set({
      options: f.options.map((o, i) => {
        if (i !== index) return o;
        // a brand-new option's short name follows what is typed; an option that already exists keeps its name for good
        const isNew = /^option-\d+$/.test(o.id);
        const base = isNew ? kebab(label) : o.id;
        const id = isNew && base && !f.options.some((x, k) => k !== index && x.id === base) ? base : o.id;
        return { ...o, label, id };
      }),
    });
  const changeOption = (index: number, patch: Partial<OptionState>) => set({ options: f.options.map((o, i) => (i === index ? { ...o, ...patch } : o)) });

  return (
    <Dialog open onClose={onClose} title={product ? `Edit ${product.name}` : "Add a product"} wide>
      <form onSubmit={submit} noValidate className="grid gap-8">
        {product && <p className="text-xs text-ink-soft">Code {product.sku} · address /product/{product.slug}</p>}

        <Section title="The basics">
          <Field label="Product name" className="sm:col-span-2" value={f.name} onChange={(e) => set({ name: e.target.value })} error={errors.name} maxLength={120} />
          <Field label="Short line under the name" className="sm:col-span-2" value={f.tag} onChange={(e) => set({ tag: e.target.value })} error={errors.tag} maxLength={160} />
          <SelectField label="Brand" options={BRANDS.map((b) => ({ value: b.id, label: b.name }))} value={f.brand} onChange={(e) => set({ brand: e.target.value })} />
          <fieldset className="grid grid-cols-2 gap-3">
            <legend className="sr-only">Age range in years</legend>
            <Field label="Age from (years)" type="number" step="0.5" min={0} max={16} value={f.ageMin} onChange={(e) => set({ ageMin: e.target.value })} error={errors.age} />
            <Field label="Age to (years)" type="number" step="0.5" min={0} max={16} value={f.ageMax} onChange={(e) => set({ ageMax: e.target.value })} />
          </fieldset>
          <div className="sm:col-span-2">
            <Chips legend="Categories (the first one you pick is the main one)" options={categories.map((c) => ({ id: c.id, label: c.name }))} value={f.cats} onChange={(v) => set({ cats: v })} error={errors.cats} max={6} />
          </div>
        </Section>

        <Section title="Price and stock">
          <Field label="Price (Rs)" type="number" inputMode="numeric" min={1} value={f.price} onChange={(e) => set({ price: e.target.value })} error={errors.price} />
          <Field label="Sale price (Rs)" optional type="number" inputMode="numeric" min={1} value={f.sale} onChange={(e) => set({ sale: e.target.value })} error={errors.sale} hint="Leave empty when it isn't on sale." />
          <Field label="Units in stock" type="number" inputMode="numeric" min={0} value={f.stock} onChange={(e) => set({ stock: e.target.value })} error={errors.stock} />
        </Section>

        <Section title="Description">
          <TextAreaField label="About this toy" className="sm:col-span-2" value={f.desc} onChange={(e) => set({ desc: e.target.value })} error={errors.desc} rows={5} maxLength={4000} />
          <TextAreaField label="What is in the box" optional className="sm:col-span-2" hint="One item per line." value={f.box} onChange={(e) => set({ box: e.target.value })} error={errors.box} />
          <Field label="Made of" value={f.mat} onChange={(e) => set({ mat: e.target.value })} error={errors.mat} placeholder="Beechwood, water-based paint" />
          <Field label="Size" optional value={f.dims} onChange={(e) => set({ dims: e.target.value })} placeholder="30 × 20 × 10 cm" />
          <Field label="Weight" optional value={f.weight} onChange={(e) => set({ weight: e.target.value })} placeholder="800 g" />
          <Field label="Pieces" optional value={f.pcs} onChange={(e) => set({ pcs: e.target.value })} placeholder="24 pieces" />
          <Field label="Batteries or power" optional value={f.power} onChange={(e) => set({ power: e.target.value })} placeholder="2 × AA (not included)" />
        </Section>

        <Section title="What it helps with" hint="Shown on the product page and used by the shop filters.">
          <div className="sm:col-span-2"><Chips legend="Skills" options={SKILLS} value={f.skills} onChange={(v) => set({ skills: v })} /></div>
          <div className="sm:col-span-2"><Chips legend="Good for" options={PURPOSES} value={f.purposes} onChange={(v) => set({ purposes: v })} /></div>
        </Section>

        <Section title="Choices" hint="Colours or sizes the customer picks on the product page.">
          <CheckField className="sm:col-span-2" checked={f.hasOptions} onChange={(e) => set({ hasOptions: e.target.checked, options: e.target.checked && f.options.length === 0 ? [{ id: "option-1", label: "", swatch: "", priceDelta: "", stock: "" }, { id: "option-2", label: "", swatch: "", priceDelta: "", stock: "" }] : f.options })} label="This toy comes in different options" />
          {f.hasOptions && (
            <div className="grid gap-4 sm:col-span-2">
              <Field label="What is the choice called?" value={f.groupLabel} onChange={(e) => set({ groupLabel: e.target.value })} error={errors.groupLabel} placeholder="Colour, Size, Set…" />
              <ul className="grid gap-3">
                {f.options.map((o, i) => (
                  <li key={o.id + i} className="grid items-end gap-3 rounded-2xl bg-paper p-4 sm:grid-cols-[minmax(0,1.4fr)_5.5rem_minmax(0,1fr)_minmax(0,1fr)_auto]">
                    <Field label={`Option ${i + 1}`} value={o.label} onChange={(e) => renameOption(i, e.target.value)} placeholder="Sky blue" />
                    <label className="block">
                      <span className="mb-2 block text-sm font-semibold">Swatch</span>
                      <input type="color" aria-label={`Swatch colour for option ${i + 1}`} value={o.swatch || "#cccccc"} onChange={(e) => changeOption(i, { swatch: e.target.value })} className="h-[3.25rem] w-full cursor-pointer rounded-2xl bg-paper p-1.5 ring-1 ring-ink/15" />
                    </label>
                    <Field label="Price change (Rs)" optional inputMode="numeric" value={o.priceDelta} onChange={(e) => changeOption(i, { priceDelta: e.target.value })} placeholder="0" />
                    <Field label="Its own stock" optional inputMode="numeric" value={o.stock} onChange={(e) => changeOption(i, { stock: e.target.value })} placeholder="all" />
                    <SmallButton tone="danger" onClick={() => set({ options: f.options.filter((_, k) => k !== i) })} disabled={f.options.length <= 2} aria-label={`Remove option ${i + 1}`} className="mb-1"><Trash2 className="h-4 w-4" /></SmallButton>
                  </li>
                ))}
              </ul>
              {errors.options && <p role="alert" className="text-sm font-semibold text-clay-deep">{errors.options}</p>}
              <SmallButton onClick={addOption} disabled={f.options.length >= 12} className="self-start"><Plus className="h-4 w-4" /> Add an option</SmallButton>
            </div>
          )}
        </Section>

        <Section title="Picture" hint="Use a clear photo of the toy on a plain white or cream background. It is shrunk automatically before it is uploaded.">
          <div className="grid items-start gap-5 rounded-2xl bg-paper p-4 sm:col-span-2 sm:grid-cols-[9rem_1fr]">
            <div className="mx-auto w-36 overflow-hidden rounded-2xl">
              <ProductMedia product={previewProduct} sizes="144px" plain alt="Preview of the product picture" />
            </div>
            <div className="grid gap-4">
              <div className="flex flex-wrap items-center gap-3">
                <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" id="photo-file" onChange={(e) => void pickFile(e.target.files?.[0])} disabled={!storage || uploading} />
                <label htmlFor="photo-file" aria-disabled={!storage || uploading} className={cn("inline-flex h-11 cursor-pointer items-center gap-2 rounded-full bg-ink px-6 font-display text-sm font-bold text-bone transition-transform hover:scale-105", (!storage || uploading) && "pointer-events-none opacity-45")}>
                  {f.photoSrc ? <Upload className="h-4 w-4" /> : <ImagePlus className="h-4 w-4" />} {uploading ? "Uploading…" : f.photoSrc ? "Replace the photo" : "Upload a photo"}
                </label>
                {f.photoSrc && <SmallButton onClick={() => set({ photoSrc: "" })}>Use an illustration instead</SmallButton>}
              </div>
              {!storage && <Notice tone="warning">Photo upload isn&rsquo;t set up yet. Add <code>FIREBASE_STORAGE_BUCKET</code> (see the Firebase setup guide) to turn it on. Until then this toy uses an illustration.</Notice>}
              {uploadError && <Notice tone="error">{uploadError}</Notice>}
              {errors["photo.src"] && <Notice tone="error">{errors["photo.src"]}</Notice>}
              {f.photoSrc ? (
                <div className="grid gap-3 sm:grid-cols-3">
                  <label className="block text-sm font-semibold">Zoom <span className="font-normal text-ink-soft">({f.zoom.toFixed(2)}×)</span>
                    <input type="range" min={1} max={2.5} step={0.05} value={f.zoom} onChange={(e) => set({ zoom: Number(e.target.value) })} className="mt-2 w-full accent-[#1b2742]" />
                  </label>
                  <label className="block text-sm font-semibold">Centre across
                    <input type="range" min={0} max={100} step={1} value={f.focusX} onChange={(e) => set({ focusX: Number(e.target.value) })} className="mt-2 w-full accent-[#1b2742]" />
                  </label>
                  <label className="block text-sm font-semibold">Centre down
                    <input type="range" min={0} max={100} step={1} value={f.focusY} onChange={(e) => set({ focusY: Number(e.target.value) })} className="mt-2 w-full accent-[#1b2742]" />
                  </label>
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-[6rem_1fr_1fr]">
                  <div className="aspect-square w-24 overflow-hidden rounded-2xl" style={{ backgroundColor: mixHex(palette.a, PAPER, 0.74) }}><ProductArt art={f.art as never} palette={palette} /></div>
                  <SelectField label="Illustration" options={ART_KINDS.map((k) => ({ value: k, label: k }))} value={f.art} onChange={(e) => set({ art: e.target.value })} />
                  <SelectField label="Colours" options={Object.keys(PAL)} value={f.pal} onChange={(e) => set({ pal: e.target.value })} />
                </div>
              )}
              <details className="text-sm">
                <summary className="cursor-pointer font-semibold">Picture address (advanced)</summary>
                <Field label="Address" className="mt-3" value={f.photoSrc} onChange={(e) => set({ photoSrc: e.target.value })} placeholder="/images/… or a Firebase Storage link" hint="Only pictures on this site or in your Firebase Storage are allowed." />
              </details>
            </div>
          </div>
        </Section>

        <Section title="Where it shows">
          <CheckField checked={f.published} onChange={(e) => set({ published: e.target.checked })} label="Show in the shop" hint="Untick to hide it from every shop page. It stays here in the admin." />
          <CheckField checked={f.bestseller} onChange={(e) => set({ bestseller: e.target.checked })} label="Bestseller badge" hint="Pushes it up the “most popular” list." />
          <CheckField checked={f.trending} onChange={(e) => set({ trending: e.target.checked })} label="Trending" hint="Lists it in the trending rows." />
        </Section>

        {formError && <Notice tone="error">{formError}</Notice>}
        <div className="flex flex-wrap gap-3">
          <button type="submit" disabled={saving || uploading} className="inline-flex h-12 items-center rounded-full bg-ink px-8 font-display font-bold text-bone transition-transform hover:scale-105 disabled:opacity-55 disabled:hover:scale-100">
            {saving ? "Saving…" : product ? "Save changes" : "Add product"}
          </button>
          <SmallButton onClick={onClose} className="!h-12 !px-7">Cancel</SmallButton>
        </div>
      </form>
    </Dialog>
  );
}
