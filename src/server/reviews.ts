import "server-only";
import { revalidateTag, unstable_cache } from "next/cache";
import * as z from "zod";
import type { ProductDoc } from "@/data/catalog/doc";
import type { Review, ReviewStatus } from "@/data/reviews";
import { CACHE_SECONDS, revalidateCatalog } from "./catalog";
import { db } from "./firebase/admin";
import { ApiError } from "./http";
import { SETTINGS_TAG } from "./settings";

/** A customer's review as it is stored in Firestore (`reviews/{id}`). Reviews wait for the shop owner's approval before anyone sees them. */
export interface ReviewDoc extends Review {
  uid: string | null;
  /** the reviewer has a delivered order that includes this toy */
  verified: boolean;
  createdAt: string;
}

export const REVIEWS_TAG = "reviews";
const reviews = () => db().collection("reviews");

export const reviewInputSchema = z.object({
  productId: z.string().min(1).max(80),
  rating: z.number().int().min(1, "Please choose a star rating.").max(5),
  name: z.string().trim().min(2, "Please add your name.").max(60),
  city: z.string().trim().max(40).optional().transform((v) => v || undefined),
  title: z.string().trim().max(80).optional().transform((v) => v || "My review"),
  body: z.string().trim().min(10, "Please write a sentence or two about the toy.").max(1500),
  /** bots fill this hidden field, people never see it */
  website: z.string().max(200).optional(),
});
export type ReviewInput = z.infer<typeof reviewInputSchema>;

/** The approved reviews of one toy, newest first. Cached until a review is approved, hidden or deleted. */
const readApproved = unstable_cache(
  async (productId: string): Promise<ReviewDoc[]> => {
    const snap = await reviews().where("productId", "==", productId).where("status", "==", "approved").limit(100).get();
    return snap.docs.map((d) => d.data() as ReviewDoc).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },
  ["approved-reviews-v1"],
  { tags: [REVIEWS_TAG], revalidate: CACHE_SECONDS }
);

/** What a product page shows: the approved reviews, without the server's own bookkeeping. */
export async function approvedReviews(productId: string): Promise<Review[]> {
  // A failed read is thrown rather than answered with "no reviews": that empty answer would be cached into the page.
  return (await readApproved(productId)).map(publicReview);
}

const publicReview = ({ uid: _uid, createdAt: _createdAt, ...review }: ReviewDoc): Review => {
  void _uid;
  void _createdAt;
  return review;
};

/** Does this customer have a delivered order that includes the toy? (Reviews from buyers carry a "verified" label.) */
async function boughtIt(uid: string, productId: string): Promise<boolean> {
  const snap = await db().collection("orders").where("uid", "==", uid).limit(200).get();
  return snap.docs.some((d) => {
    const o = d.data() as { status: string; items: { productId: string }[] };
    return o.status === "delivered" && o.items.some((i) => i.productId === productId);
  });
}

export async function submitReview(input: ReviewInput, viewer: { uid: string } | null): Promise<void> {
  if (input.website) return; // a bot: look successful, store nothing
  const product = await db().collection("products").doc(input.productId).get();
  if (!product.exists) throw new ApiError(404, "not-found", "We couldn't find that toy.");
  const ref = reviews().doc();
  const now = new Date().toISOString();
  const doc: ReviewDoc = {
    id: ref.id,
    productId: input.productId,
    author: input.name,
    city: input.city ?? "",
    rating: input.rating,
    title: input.title,
    body: input.body,
    date: now.slice(0, 10),
    helpful: 0,
    status: "pending",
    uid: viewer?.uid ?? null,
    verified: viewer ? await boughtIt(viewer.uid, input.productId) : false,
    createdAt: now,
  };
  await ref.set(doc);
}

/* ---------------------------------------------------------------- admin */

export async function adminListReviews(): Promise<ReviewDoc[]> {
  const snap = await reviews().orderBy("createdAt", "desc").limit(500).get();
  return snap.docs.map((d) => d.data() as ReviewDoc);
}

/**
 * Works out a toy's star rating and review count from its approved reviews and saves them on the product, so cards,
 * search results and the product page all agree. From the first real review on, the toy's numbers are real.
 */
export async function recomputeRating(productId: string): Promise<void> {
  const productRef = db().collection("products").doc(productId);
  const [productSnap, approved] = await Promise.all([productRef.get(), reviews().where("productId", "==", productId).where("status", "==", "approved").get()]);
  if (!productSnap.exists) return;
  const ratings = approved.docs.map((d) => (d.data() as ReviewDoc).rating);
  const count = ratings.length;
  const rating = count ? Math.round((ratings.reduce((a, b) => a + b, 0) / count) * 10) / 10 : 0;
  const product = productSnap.data() as ProductDoc;
  if (product.rating === rating && product.reviews === count && product.ratingReal) return;
  await productRef.update({ rating, reviews: count, ratingReal: true, updatedAt: new Date().toISOString() });
}

export async function setReviewStatus(id: string, status: ReviewStatus): Promise<ReviewDoc> {
  const ref = reviews().doc(id);
  const snap = await ref.get();
  if (!snap.exists) throw new ApiError(404, "not-found", "That review no longer exists.");
  const doc = { ...(snap.data() as ReviewDoc), status };
  await ref.update({ status });
  await recomputeRating(doc.productId);
  revalidateTag(REVIEWS_TAG, { expire: 0 });
  revalidateCatalog();
  return doc;
}

export async function deleteReview(id: string): Promise<void> {
  const ref = reviews().doc(id);
  const snap = await ref.get();
  if (!snap.exists) throw new ApiError(404, "not-found", "That review no longer exists.");
  const { productId } = snap.data() as ReviewDoc;
  await ref.delete();
  await recomputeRating(productId);
  revalidateTag(REVIEWS_TAG, { expire: 0 });
  revalidateCatalog();
}

/**
 * Removes everything that was only there to show how the shop looks: the made-up star ratings on the starter toys and
 * the sample reviews and testimonials. Real customer reviews and their ratings are kept.
 */
export async function removeSampleContent(): Promise<{ products: number }> {
  const firestore = db();
  const snap = await firestore.collection("products").get();
  let changed = 0;
  let batch = firestore.batch();
  let pending = 0;
  for (const d of snap.docs) {
    const p = d.data() as ProductDoc;
    if (p.ratingReal || (!p.rating && !p.reviews)) continue;
    batch.update(d.ref, { rating: 0, reviews: 0, updatedAt: new Date().toISOString() });
    changed += 1;
    pending += 1;
    if (pending === 400) {
      await batch.commit();
      batch = firestore.batch();
      pending = 0;
    }
  }
  if (pending) await batch.commit();
  await firestore.collection("settings").doc("store").set({ sampleContent: false }, { merge: true });
  revalidateTag(SETTINGS_TAG, { expire: 0 });
  revalidateCatalog();
  return { products: changed };
}
