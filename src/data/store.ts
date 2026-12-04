/**
 * The shop's starting details. These are only the DEFAULTS: the live values come from the store settings
 * (src/data/settings.ts), which the shop owner edits in the admin under "Store settings" and which are kept in
 * Firestore. Pages must read the settings, never these constants.
 *
 * DEMO NOTE: the contact email and the bank details below are placeholders. Replace them in the admin before launch.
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
  hours: "Mon – Sat, 10am – 6pm PKT",
  bank: {
    bankName: "Your bank name",
    accountTitle: "ToyTale (sample)",
    accountNumber: "0000-0000000-00",
    iban: "PK00 XXXX 0000 0000 0000 0000",
  },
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

export const PAYMENT_METHODS = [
  {
    id: "cod",
    label: "Cash on delivery",
    blurb: "Pay in cash when your order arrives.",
    detail: "Please keep the exact amount ready. You can check the parcel before paying.",
  },
  {
    id: "bank-transfer",
    label: "Bank transfer",
    blurb: "Pay by bank transfer, then share the receipt.",
    detail: "We show the account details on the next page. Your order is confirmed once the transfer is received.",
  },
] as const;
export type PaymentMethodId = (typeof PAYMENT_METHODS)[number]["id"];
