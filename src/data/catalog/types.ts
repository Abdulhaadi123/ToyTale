import type { ArtKind, Palette } from "@/components/product/art/kinds";
import type { CardShape } from "@/data/toys";
import type { CategoryId } from "./categories";
import type { AgeBandId, BrandId, PaletteName, PurposeId, SkillId } from "./taxonomy";

export interface Focus {
  x: number;
  y: number;
  zoom: number;
}

export type ProductMedia =
  | { kind: "photo"; src: string; focus: Focus; svg?: boolean }
  | { kind: "art"; art: ArtKind; palette: Palette; label?: string };

export interface VariantOption {
  id: string;
  label: string;
  /** a colour swatch for colour variants */
  swatch?: string;
  /** added to the base price */
  priceDelta?: number;
  /** a different palette for the illustration, so the picture follows the choice */
  palette?: Palette;
  /** units in stock for this option (defaults to the product's stock) */
  stock?: number;
}
export interface VariantGroup {
  id: string;
  label: string;
  options: VariantOption[];
}

/** Everything a listing, card, search result or cart line needs. Kept small on purpose. */
export interface ProductSummary {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  brand: BrandId;
  /** first entry is the primary category */
  categories: CategoryId[];
  ageMin: number;
  ageMax: number;
  ageLabel: string;
  ageBands: AgeBandId[];
  /** PKR */
  price: number;
  salePrice?: number;
  stock: number;
  rating: number;
  reviewCount: number;
  popularity: number;
  /** ISO date the toy went on sale */
  createdAt: string;
  skills: SkillId[];
  purposes: PurposeId[];
  isNew: boolean;
  isBestseller: boolean;
  isTrending: boolean;
  /** one of the ToyTale story toys: has a character, a 3D sketch and look-closer notes */
  hasStory: boolean;
  tint: string;
  accent: string;
  shape: CardShape;
  media: ProductMedia;
  variants?: VariantGroup;
  collections: string[];
}

export interface Spec {
  label: string;
  value: string;
}

/** The long-form content for a product page. Only server pages and the admin load this. */
export interface ProductDetail extends ProductSummary {
  sku: string;
  description: string;
  highlights: string[];
  box: string[];
  specs: Spec[];
  care: string;
}

export interface ProductDef {
  id: string;
  name: string;
  tag: string;
  brand: BrandId;
  cats: CategoryId[];
  /** [min, max) in years; 0.5 = six months */
  age: [number, number];
  price: number;
  /** sale price in PKR */
  sale?: number;
  stock?: number;
  rating?: number;
  reviews?: number;
  /** 0–100 sales popularity */
  pop?: number;
  /** days since it went on sale */
  days?: number;
  trending?: boolean;
  art?: ArtKind;
  pal?: PaletteName | Palette;
  label?: string;
  photo?: { src: string; focus: Focus; svg?: boolean };
  slug?: string;
  skills: SkillId[];
  purposes: PurposeId[];
  desc: string;
  box: string[];
  mat: string;
  dims?: string;
  weight?: string;
  pcs?: string;
  power?: string;
  variants?: VariantGroup;
  hasStory?: boolean;
  tint?: string;
  accent?: string;
  shape?: CardShape;
}
