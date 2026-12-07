import { expandTokens } from "@/lib/richtext";
import { PAYMENT_METHODS } from "./store";
import { bankTransferEnabled, publicEmail, standardDelivery, type StoreSettings } from "./settings";

/**
 * The words on the pages a shop owner changes: the home page opening, the FAQ, the policy pages, the footer links and
 * the popular searches. They are kept in Firestore (`content/{key}`) and edited in the admin under "Pages & text".
 * The wording that ships with the shop (src/data/content-defaults.ts) is used until the owner saves their own.
 */

export interface FaqItem {
  q: string;
  /** an item whose answer is empty once the {{placeholders}} are filled in is not shown */
  a: string;
}
export interface FaqGroup {
  title: string;
  items: FaqItem[];
}

export const POLICY_IDS = ["shipping", "returns", "privacy", "terms"] as const;
export type PolicyId = (typeof POLICY_IDS)[number];

export interface PolicySection {
  id: string;
  title: string;
  body: string;
}
export interface PolicyContent {
  intro: string;
  sections: PolicySection[];
}

export interface LinkItem {
  label: string;
  href: string;
}

export interface HeroContent {
  eyebrow: string;
  title: string;
  subtitle: string;
  primaryLabel: string;
  primaryHref: string;
  /** the second button scrolls to "shop by age" */
  secondaryLabel: string;
  /** three short points under the buttons */
  chips: string[];
  /** up to three toys shown on the hills (product ids) */
  picks: string[];
}

export interface FeaturedContent {
  eyebrow: string;
  title: string;
  buttonLabel: string;
  /** the toys in the sideways-scrolling row (product ids) */
  productIds: string[];
}

export interface LinksContent {
  shop: LinkItem[];
  care: LinkItem[];
  company: LinkItem[];
  /** suggestions shown when the search box is opened */
  popularSearches: string[];
  footerBlurb: string;
}

export interface SiteContent {
  hero: HeroContent;
  featured: FeaturedContent;
  links: LinksContent;
  faq: FaqGroup[];
  policies: Record<PolicyId, PolicyContent>;
}

/** The keys under which each part is stored in Firestore (`content/{key}`). */
export const CONTENT_KEYS = ["hero", "featured", "links", "faq", "policy-shipping", "policy-returns", "policy-privacy", "policy-terms"] as const;
export type ContentKey = (typeof CONTENT_KEYS)[number];

export const isContentKey = (key: string): key is ContentKey => (CONTENT_KEYS as readonly string[]).includes(key);

/** One part of the content, by its storage key. */
export function contentValue(content: SiteContent, key: ContentKey): unknown {
  if (key === "hero") return content.hero;
  if (key === "featured") return content.featured;
  if (key === "links") return content.links;
  if (key === "faq") return content.faq;
  return content.policies[key.slice("policy-".length) as PolicyId];
}

/** A copy of the content with one part replaced. */
export function withContent(content: SiteContent, key: ContentKey, value: unknown): SiteContent {
  if (key === "hero") return { ...content, hero: value as HeroContent };
  if (key === "featured") return { ...content, featured: value as FeaturedContent };
  if (key === "links") return { ...content, links: value as LinksContent };
  if (key === "faq") return { ...content, faq: value as FaqGroup[] };
  return { ...content, policies: { ...content.policies, [key.slice("policy-".length) as PolicyId]: value as PolicyContent } };
}

/* ------------------------------------------------------------ placeholders */

const rs = (n: number) => `Rs ${n.toLocaleString("en-PK")}`;
const sentenceList = (items: string[], word: "and" | "or" = "and") => (items.length <= 1 ? items.join("") : `${items.slice(0, -1).join(", ")} ${word} ${items[items.length - 1]}`);

/**
 * The words in {{double curly brackets}} that texts may use. They are filled in from the store settings, so a price or a
 * number of days written once in Settings is right on every page and never has to be typed again.
 */
export function contentTokens(s: StoreSettings, live: boolean): Record<string, string> {
  const std = standardDelivery(s);
  const exp = s.delivery.find((d) => d.id === "express");
  const methods = PAYMENT_METHODS.filter((m) => m.id !== "bank-transfer" || bankTransferEnabled(s, live));
  const bank = bankTransferEnabled(s, live);
  // a live shop that still has the placeholder address shows none; the sentences that name it then point to the contact page
  const email = publicEmail(s, live);
  const freeOver = s.freeShippingThreshold > 0 ? rs(s.freeShippingThreshold) : "";
  const cities = s.expressCities.join(", ");
  const standardPrice = `${std.label} is ${rs(std.fee)}${freeOver ? `, and free on orders of ${freeOver} or more` : ""}.`;
  return {
    storeName: s.name,
    email,
    contactWays: email ? `[${email}](mailto:${email}) or through the [contact page](/contact)` : "us through the [contact page](/contact)",
    hours: s.hours,
    whatsapp: s.whatsappNumber ? `+${s.whatsappNumber}` : "",
    returnDays: String(s.returnWindowDays),
    freeOver,
    freeOverClause: freeOver ? `, free delivery over ${freeOver}` : "",
    standardName: std.label,
    standardFee: rs(std.fee),
    standardDays: std.eta,
    expressName: exp?.label ?? "",
    expressFee: exp ? rs(exp.fee) : "",
    expressDays: exp?.eta ?? "",
    expressCities: cities,
    expressAvailability: exp && cities ? `${exp.label} is available in ${cities}.` : "",
    deliveryTimes: exp ? `${std.label} takes ${std.eta}. ${exp.label} takes ${exp.eta} in the cities listed above.` : `${std.label} takes ${std.eta}.`,
    deliveryPrices: `${standardPrice}${exp ? ` ${exp.label} is ${rs(exp.fee)}.` : ""}`,
    deliveryList: [
      `- **${std.label}:** ${std.eta}. ${rs(std.fee)}${freeOver ? `, or free on orders of ${freeOver} or more` : ""}.`,
      ...(exp ? [`- **${exp.label}:** ${exp.eta}. ${rs(exp.fee)}.${cities ? ` Available in ${cities}.` : ""}`] : []),
    ].join("\n"),
    paymentNames: sentenceList(methods.map((m) => m.label.toLowerCase())),
    paymentNamesOr: sentenceList(methods.map((m) => m.label.toLowerCase()), "or"),
    paymentList: methods.map((m) => `- **${m.label}:** ${m.blurb} ${m.detail}`).join("\n"),
    bankTransferHow: bank
      ? "Choose “Bank transfer” at checkout. You will see our account details and your order number to use as the reference. We confirm and pack the order once the transfer is received."
      : "",
    // a refund sentence about bank-transfer orders only makes sense while the shop takes them
    bankRefundNote: bank ? " Bank transfer orders are refunded to the account the payment came from." : "",
  };
}

/** The FAQ as visitors see it: placeholders filled in, and any question whose answer came out empty (a payment method the shop does not offer) left out. */
export function fillFaq(groups: FaqGroup[], tokens: Record<string, string>): FaqGroup[] {
  return groups
    .map((g) => ({
      title: expandTokens(g.title, tokens).trim(),
      items: g.items.map((i) => ({ q: expandTokens(i.q, tokens).trim(), a: expandTokens(i.a, tokens).trim() })).filter((i) => i.q && i.a),
    }))
    .filter((g) => g.title && g.items.length);
}

/** What each placeholder stands for, shown next to the editors. */
export const TOKEN_HELP: { name: string; label: string }[] = [
  { name: "storeName", label: "The shop's name" },
  { name: "email", label: "The shop's email address" },
  { name: "contactWays", label: "How to reach the shop: the email address and the contact page (only the contact page until an email is set)" },
  { name: "hours", label: "Opening hours" },
  { name: "whatsapp", label: "The WhatsApp number" },
  { name: "returnDays", label: "Days to return a toy" },
  { name: "freeOver", label: "The order total that gets free delivery" },
  { name: "standardName", label: "Name of the standard delivery" },
  { name: "standardFee", label: "Price of standard delivery" },
  { name: "standardDays", label: "How long standard delivery takes" },
  { name: "expressName", label: "Name of the express delivery" },
  { name: "expressFee", label: "Price of express delivery" },
  { name: "expressDays", label: "How long express delivery takes" },
  { name: "expressCities", label: "Cities with express delivery" },
  { name: "deliveryList", label: "The delivery options as a bulleted list" },
  { name: "paymentNames", label: "The payment methods, in a sentence (cash on delivery and bank transfer)" },
  { name: "paymentNamesOr", label: "The payment methods with “or” (cash on delivery or bank transfer)" },
  { name: "paymentList", label: "The payment methods as a bulleted list" },
];
