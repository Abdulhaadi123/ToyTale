import type { Address } from "@/lib/commerce/orders";

/** A delivery address a customer has saved. */
export interface SavedAddress extends Address {
  id: string;
  label: string;
  isDefault: boolean;
}

/** What the account pages show. In demo mode it lives in the browser; with Firebase it is a Firestore document. */
export interface Profile {
  id: string;
  name: string;
  email: string;
  phone: string;
  createdAt: string;
  addresses: SavedAddress[];
  newsletter: boolean;
}

/** Who is signed in, as the browser needs to know it. */
export interface SessionInfo {
  uid: string;
  email: string;
  name: string;
  emailVerified: boolean;
  role: "customer" | "admin";
}
