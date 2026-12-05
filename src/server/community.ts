import "server-only";
import { createHash } from "node:crypto";
import * as z from "zod";
import { db } from "./firebase/admin";
import { ApiError } from "./http";

/** The shop's mailing list (`newsletter/{hash of the address}`) and the messages sent from the contact form (`messages/{id}`). */

const hash = (email: string) => createHash("sha256").update(email.trim().toLowerCase()).digest("hex").slice(0, 32);

/* ------------------------------------------------------------ newsletter */

export const newsletterSchema = z.object({
  email: z.string().trim().toLowerCase().max(160).pipe(z.email("Please enter a valid email address.")),
  /** bots fill this hidden field, people never see it */
  website: z.string().max(200).optional(),
});

export interface SubscriberDoc {
  email: string;
  subscribedAt: string;
  source: "footer" | "account";
}

export async function subscribe(email: string, source: SubscriberDoc["source"] = "footer"): Promise<void> {
  const ref = db().collection("newsletter").doc(hash(email));
  // signing up twice keeps the first date
  await db().runTransaction(async (tx) => {
    if ((await tx.get(ref)).exists) return;
    tx.create(ref, { email: email.trim().toLowerCase(), subscribedAt: new Date().toISOString(), source } satisfies SubscriberDoc);
  });
}

export async function unsubscribe(email: string): Promise<void> {
  await db().collection("newsletter").doc(hash(email)).delete();
}

export async function listSubscribers(): Promise<(SubscriberDoc & { id: string })[]> {
  const snap = await db().collection("newsletter").orderBy("subscribedAt", "desc").limit(5000).get();
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as SubscriberDoc) }));
}

export async function removeSubscriber(id: string): Promise<void> {
  const ref = db().collection("newsletter").doc(id);
  if (!(await ref.get()).exists) throw new ApiError(404, "not-found", "That address is not on the list.");
  await ref.delete();
}

/** A spreadsheet-friendly list for the shop owner (opens in Excel and Google Sheets). */
export function subscribersCsv(list: SubscriberDoc[]): string {
  const cell = (s: string) => `"${s.replace(/"/g, '""')}"`;
  return ["email,subscribed,source", ...list.map((s) => [cell(s.email), s.subscribedAt.slice(0, 10), s.source].join(","))].join("\r\n") + "\r\n";
}

/* --------------------------------------------------------------- messages */

export const TOPICS = ["A question about a toy", "Gift ideas", "Something's not right", "Just saying hello"] as const;

export const messageSchema = z.object({
  name: z.string().trim().min(1, "Please add your name.").max(80),
  email: z.string().trim().toLowerCase().max(120).pipe(z.email("That email doesn't look right.")),
  topic: z.enum(TOPICS, "Please pick a topic."),
  message: z.string().trim().min(10, "Please write a little more (10 characters or more).").max(2000),
  website: z.string().max(200).optional(),
});
export type MessageInput = z.infer<typeof messageSchema>;

export interface MessageDoc {
  id: string;
  name: string;
  email: string;
  topic: string;
  message: string;
  createdAt: string;
  status: "new" | "done";
  uid: string | null;
}

export async function saveMessage(input: MessageInput, uid: string | null): Promise<MessageDoc> {
  const ref = db().collection("messages").doc();
  const doc: MessageDoc = { id: ref.id, name: input.name, email: input.email, topic: input.topic, message: input.message, createdAt: new Date().toISOString(), status: "new", uid };
  await ref.set(doc);
  return doc;
}

export async function listMessages(): Promise<MessageDoc[]> {
  const snap = await db().collection("messages").orderBy("createdAt", "desc").limit(500).get();
  return snap.docs.map((d) => d.data() as MessageDoc);
}

export async function setMessageStatus(id: string, status: MessageDoc["status"]): Promise<MessageDoc> {
  const ref = db().collection("messages").doc(id);
  const snap = await ref.get();
  if (!snap.exists) throw new ApiError(404, "not-found", "That message no longer exists.");
  await ref.update({ status });
  return { ...(snap.data() as MessageDoc), status };
}

export async function deleteMessage(id: string): Promise<void> {
  const ref = db().collection("messages").doc(id);
  if (!(await ref.get()).exists) throw new ApiError(404, "not-found", "That message no longer exists.");
  await ref.delete();
}
