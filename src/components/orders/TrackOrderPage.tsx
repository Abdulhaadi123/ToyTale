"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { useBackendLive } from "@/components/backend/BackendProvider";
import { Search } from "lucide-react";
import { useOrdersStore } from "@/store/useOrdersStore";
import { orderService } from "@/lib/services";
import type { Order } from "@/lib/commerce/orders";
import { Field, Notice, PrimaryButton } from "@/components/ui/Form";
import { OrderDetail } from "./OrderDetail";

/** Look an order up by its number and the email or phone used at checkout. */
export function TrackOrderPage() {
  const params = useSearchParams();
  const [number, setNumber] = useState(params.get("order") ?? "");
  const [contact, setContact] = useState("");
  const [busy, setBusy] = useState(false);
  const live = useBackendLive();
  const [foundId, setFoundId] = useState<string | null>(null);
  // with Firebase on the order comes from the server and is kept only here, in memory
  const [serverOrder, setServerOrder] = useState<Order | null>(null);
  const [error, setError] = useState("");
  // in the demo, always show the live copy so a status change in the admin appears here too
  const demoOrder: Order | undefined = useOrdersStore((s) => s.orders.find((o) => o.id === foundId));
  const order = live ? (serverOrder ?? undefined) : demoOrder;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!number.trim() || !contact.trim()) {
      setError("Please enter your order number and the email or phone number you used.");
      return;
    }
    setBusy(true);
    setError("");
    setFoundId(null);
    setServerOrder(null);
    try {
      const found = await orderService.track(number, contact);
      if (!found) setError("We could not find an order with those details. Check the number and use the same email or phone as at checkout.");
      else if (live) setServerOrder(found);
      else setFoundId(found.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const trySample = () => {
    const sample = useOrdersStore.getState().orders.find((o) => o.source === "sample" && o.status === "shipped") ?? useOrdersStore.getState().orders.find((o) => o.source === "sample");
    if (!sample) return;
    setNumber(sample.number);
    setContact(sample.customer.email);
    setError("");
  };

  return (
    <div className="mx-auto max-w-5xl">
      <form onSubmit={submit} noValidate className="rounded-[2rem] bg-bone p-6 shadow-paper ring-1 ring-ink/5 sm:p-8">
        <div className="grid gap-5 md:grid-cols-[1fr_1fr_auto] md:items-end">
          <Field label="Order number" placeholder="TT-100240" value={number} onChange={(e) => setNumber(e.target.value)} autoComplete="off" />
          <Field label="Email or mobile number" placeholder="you@example.com" value={contact} onChange={(e) => setContact(e.target.value)} autoComplete="email" />
          <PrimaryButton type="submit" busy={busy} className="w-full md:w-auto">
            <Search className="h-4 w-4" /> Track
          </PrimaryButton>
        </div>
        {error && <p className="mt-4 text-sm font-semibold text-clay-deep" role="alert">{error}</p>}
        <p className="mt-5 text-sm text-ink-soft">
          Your order number is on the confirmation page and in your account.
          {!live && (
            <>
              {" "}
              <button type="button" onClick={trySample} className="font-semibold text-ink underline underline-offset-4">
                Fill in a sample order
              </button>{" "}
              to try the demo.
            </>
          )}
        </p>
      </form>

      {order ? (
        <div className="mt-8">
          <OrderDetail order={order} contact={live ? contact : undefined} onChange={live ? setServerOrder : undefined} />
        </div>
      ) : (
        !error && !live && <Notice tone="info" className="mt-8">Orders are kept in this browser in the demo store. Place one from the shop, or fill in a sample order above.</Notice>
      )}
    </div>
  );
}
