/**
 * The shop's starting details. These are only the DEFAULTS: the live values come from the store settings
 * (src/data/settings.ts), which the shop owner edits in the admin under "Store settings" and which are kept in
 * Firestore. Pages must read the settings, never these constants.
 *
 * DEMO NOTE: the contact email below is a placeholder. Replace it in the admin before launch.
 */
export const DEFAULT_STORE = {
  name: "ToyTale",
  currency: "PKR" as const,
  /** orders at or above this get free standard delivery */
  freeShippingThreshold: 5000,
  returnWindowDays: 7,
  email: "hello@toytale.example",
  /** digits only with country code, e.g. 923001234567. Leave empty to hide WhatsApp buttons. */
  whatsappNumber: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "",
  /** no opening hours are shown on the site; kept empty so older saved settings still load */
  hours: "",
} as const;

export type DeliveryId = "standard" | "express";

export interface DeliveryOption {
  id: DeliveryId;
  label: string;
  eta: string;
  fee: number;
  /** free when the order total is at least this (standard only) */
  freeOver?: number;
  note?: string;
}

export const DEFAULT_DELIVERY: DeliveryOption[] = [
  { id: "standard", label: "Standard delivery", eta: "3–5 working days", fee: 250, freeOver: DEFAULT_STORE.freeShippingThreshold, note: "Across Pakistan" },
  { id: "express", label: "Express delivery", eta: "1–2 working days", fee: 450, note: "Major cities only" },
];

export const DEFAULT_EXPRESS_CITIES = ["Karachi", "Lahore", "Islamabad", "Rawalpindi", "Faisalabad", "Multan"];

/** The shop takes cash on delivery only: no card, no bank transfer and no payment gateway. */
export const PAYMENT_METHODS = [
  {
    id: "cod",
    label: "Cash on delivery",
    blurb: "Pay in cash when your order arrives.",
    detail: "Please keep the exact amount ready. You can check the parcel before paying.",
  },
] as const;
export type PaymentMethodId = (typeof PAYMENT_METHODS)[number]["id"];
