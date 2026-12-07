import { DEFAULT_DELIVERY, DEFAULT_EXPRESS_CITIES, DEFAULT_STORE, type DeliveryOption } from "./store";

/**
 * The shop's own details: contact, bank account, delivery prices and the free-delivery limit. They live in Firestore
 * (`settings/store`) and are edited in the admin under "Store settings". The values in src/data/store.ts are only the
 * starting point used until the shop saves its own.
 */
export const SOCIAL_IDS = ["instagram", "facebook", "tiktok", "youtube", "pinterest"] as const;
export type SocialId = (typeof SOCIAL_IDS)[number];
export type SocialProfiles = Record<SocialId, string>;
const NO_SOCIAL: SocialProfiles = { instagram: "", facebook: "", tiktok: "", youtube: "", pinterest: "" };

export interface StoreSettings {
  name: string;
  email: string;
  /** digits only with country code, e.g. 923001234567. Empty hides the WhatsApp buttons. */
  whatsappNumber: string;
  hours: string;
  /** standard delivery is free from this order total */
  freeShippingThreshold: number;
  returnWindowDays: number;
  bank: { bankName: string; accountTitle: string; accountNumber: string; iban: string };
  delivery: DeliveryOption[];
  expressCities: string[];
  /** the shop's own pages on social networks (full https:// addresses). Empty ones are not shown. */
  social: SocialProfiles;
  /** category ids the shop owner has switched off (they disappear from menus and the shop) */
  hiddenCategories: string[];
  /** the made-up star ratings, sample reviews and testimonials of the starter shop are still showing */
  sampleContent: boolean;
  /** the owner has read the shipping, returns, privacy and terms pages and adjusted them to the business (hides the "sample policy" notice) */
  policiesReviewed: boolean;
}

export const DEFAULT_SETTINGS: StoreSettings = {
  name: DEFAULT_STORE.name,
  email: DEFAULT_STORE.email,
  whatsappNumber: DEFAULT_STORE.whatsappNumber,
  hours: DEFAULT_STORE.hours,
  freeShippingThreshold: DEFAULT_STORE.freeShippingThreshold,
  returnWindowDays: DEFAULT_STORE.returnWindowDays,
  bank: { ...DEFAULT_STORE.bank },
  delivery: DEFAULT_DELIVERY.map((d) => ({ ...d })),
  expressCities: [...DEFAULT_EXPRESS_CITIES],
  social: { ...NO_SOCIAL },
  hiddenCategories: [],
  sampleContent: true,
  policiesReviewed: false,
};

/** Saved settings over the defaults, so a missing field never breaks a page. */
export function mergeSettings(saved: Partial<StoreSettings> | null | undefined): StoreSettings {
  if (!saved) return DEFAULT_SETTINGS;
  const delivery = Array.isArray(saved.delivery) && saved.delivery.length ? saved.delivery : DEFAULT_SETTINGS.delivery;
  return {
    ...DEFAULT_SETTINGS,
    ...saved,
    bank: { ...DEFAULT_SETTINGS.bank, ...(saved.bank ?? {}) },
    delivery,
    expressCities: Array.isArray(saved.expressCities) ? saved.expressCities : DEFAULT_SETTINGS.expressCities,
    social: { ...NO_SOCIAL, ...(saved.social ?? {}) },
    hiddenCategories: Array.isArray(saved.hiddenCategories) ? saved.hiddenCategories : [],
    sampleContent: typeof saved.sampleContent === "boolean" ? saved.sampleContent : DEFAULT_SETTINGS.sampleContent,
    policiesReviewed: saved.policiesReviewed === true,
  };
}

/** True while the bank details are still the placeholders that ship with the starter shop. */
export const isSampleBank = (bank: StoreSettings["bank"]): boolean =>
  bank.accountNumber === DEFAULT_SETTINGS.bank.accountNumber && bank.iban === DEFAULT_SETTINGS.bank.iban;

/**
 * Bank transfer is offered when the shop has entered its real account. A live shop that still has the sample details
 * hides it (so nobody is shown a made-up account); the demo shop keeps it so the whole flow can be tried.
 */
export const bankTransferEnabled = (settings: StoreSettings, live: boolean): boolean => !live || !isSampleBank(settings.bank);

/** True while the contact email is still the placeholder address that ships with the starter shop. */
export const isSampleEmail = (email: string): boolean => email.trim().toLowerCase() === DEFAULT_SETTINGS.email;

/**
 * The contact email shoppers are shown. A live shop that still has the placeholder address shows none (a customer would be
 * writing to a mailbox that does not exist, and the contact form still reaches the owner); the demo keeps it so its pages
 * look complete.
 */
export const publicEmail = (settings: Pick<StoreSettings, "email">, live: boolean): string => (live && isSampleEmail(settings.email) ? "" : settings.email);

/** The "sample policy" notice stays on the policy pages until the shop owner confirms they are reviewed (the demo always shows it). */
export const policiesNeedReview = (settings: StoreSettings, live: boolean): boolean => !live || !settings.policiesReviewed;

export const standardDelivery = (s: StoreSettings): DeliveryOption => s.delivery.find((d) => d.id === "standard") ?? s.delivery[0];
export const whatsappLinkFor = (s: Pick<StoreSettings, "whatsappNumber">, text = "Hello ToyTale, I have a question about an order."): string | null =>
  s.whatsappNumber ? `https://wa.me/${s.whatsappNumber}?text=${encodeURIComponent(text)}` : null;
