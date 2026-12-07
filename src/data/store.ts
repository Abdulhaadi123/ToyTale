/**
 * Store settings. Everything a shop owner would normally change lives here, so the
 * pages never hard-code prices, policies or contact details.
 *
 * DEMO NOTE: the contact email and the bank details below are placeholders. Replace
 * them before launch. Nothing in this phase talks to a real bank, courier or gateway.
 */
export const STORE = {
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

export const DELIVERY_OPTIONS: DeliveryOption[] = [
  { id: "standard", label: "Standard delivery", eta: "3–5 working days", fee: 250, freeOver: STORE.freeShippingThreshold, note: "Across Pakistan" },
  { id: "express", label: "Express delivery", eta: "1–2 working days", fee: 450, note: "Major cities only" },
];

export const EXPRESS_CITIES = ["Karachi", "Lahore", "Islamabad", "Rawalpindi", "Faisalabad", "Multan"];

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

export const whatsappLink = (text = "Hello ToyTale, I have a question about an order."): string | null =>
  STORE.whatsappNumber ? `https://wa.me/${STORE.whatsappNumber}?text=${encodeURIComponent(text)}` : null;
