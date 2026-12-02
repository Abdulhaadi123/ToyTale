"use client";

import React, { useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle2,
  Gift,
  Minus,
  PackageOpen,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { formatToyPrice } from "@/lib/currency";
import { useToyBoxStore } from "@/store/useToyBoxStore";
import { useHydrated } from "@/hooks/useHydrated";

export function ToyBoxDrawer() {
  const hydrated = useHydrated();
  const isDrawerOpen = useToyBoxStore((s) => s.isDrawerOpen);
  const setDrawerOpen = useToyBoxStore((s) => s.setDrawerOpen);
  const items = useToyBoxStore((s) => s.items);
  const currency = useToyBoxStore((s) => s.currency);
  const toggleCurrency = useToyBoxStore((s) => s.toggleCurrency);
  const updateQuantity = useToyBoxStore((s) => s.updateQuantity);
  const removeFromBox = useToyBoxStore((s) => s.removeFromBox);
  const clearBox = useToyBoxStore((s) => s.clearBox);
  const giftWrap = useToyBoxStore((s) => s.giftWrap);
  const setGiftWrap = useToyBoxStore((s) => s.setGiftWrap);
  const giftNote = useToyBoxStore((s) => s.giftNote);
  const setGiftNote = useToyBoxStore((s) => s.setGiftNote);

  const [orderSubmitted, setOrderSubmitted] = useState(false);

  const safeItems = hydrated ? items : [];
  const displayCurrency = hydrated ? currency : "PKR";

  const totalCount = safeItems.reduce((sum, item) => sum + item.quantity, 0);
  const subtotalUSD = safeItems.reduce(
    (sum, item) => sum + item.toy.priceUSD * item.quantity,
    0
  );
  const subtotalPKR = safeItems.reduce(
    (sum, item) => sum + item.toy.pricePKR * item.quantity,
    0
  );

  const hasBundleDiscount = totalCount >= 3;
  const discountUSD = hasBundleDiscount ? Math.round(subtotalUSD * 0.1) : 0;
  const discountPKR = hasBundleDiscount ? Math.round(subtotalPKR * 0.1) : 0;
  const finalUSD = subtotalUSD - discountUSD;
  const finalPKR = subtotalPKR - discountPKR;

  const uniqueSkills = Array.from(
    new Set(safeItems.flatMap((item) => item.toy.skills))
  );

  return (
    <AnimatePresence>
      {isDrawerOpen && (
        <motion.div
          className="fixed inset-0 z-50 flex justify-end bg-[#141923]/55 backdrop-blur-xs"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => {
            setOrderSubmitted(false);
            setDrawerOpen(false);
          }}
        >
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 28, stiffness: 280 }}
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-md flex-col border-l-2 border-[#141923] bg-[#FFF9EF] shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b-2 border-[#141923] bg-white px-5 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#141923] bg-[#FFB800] text-[#141923]">
                  <PackageOpen className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold text-[#141923]">
                    Your ToyTale Crate
                  </h2>
                  <p className="font-mono text-xs text-[#475366]">
                    {totalCount} {totalCount === 1 ? "toy" : "toys"} packed
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={toggleCurrency}
                  className="rounded-full border-2 border-[#141923] bg-[#FFF9EF] px-2.5 py-1 font-mono text-[11px] font-bold text-[#141923]"
                >
                  {displayCurrency}
                </button>
                <button
                  onClick={() => {
                    setOrderSubmitted(false);
                    setDrawerOpen(false);
                  }}
                  aria-label="Close Toy Crate drawer"
                  className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#141923] bg-white text-[#141923] transition hover:bg-[#FFF0CC]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-5">
              {orderSubmitted ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-[#141923] bg-[#3D9970] text-white shadow-[3px_3px_0px_#141923]">
                    <CheckCircle2 className="h-9 w-9" />
                  </div>
                  <h3 className="font-display mt-4 text-2xl font-bold text-[#141923]">
                    Crate Reserved!
                  </h3>
                  <p className="mt-2 max-w-xs text-sm leading-relaxed text-[#475366]">
                    This is your interactive ToyTale prototype checkout. When
                    you launch live, we can connect Shopify, Stripe, or
                    Cash-on-Delivery!
                  </p>
                  <button
                    onClick={() => {
                      clearBox();
                      setOrderSubmitted(false);
                      setDrawerOpen(false);
                    }}
                    className="mt-6 rounded-full border-2 border-[#141923] bg-[#FFB800] px-6 py-2.5 font-display text-sm font-bold text-[#141923] shadow-[3px_3px_0px_#141923]"
                  >
                    Back to Playroom
                  </button>
                </div>
              ) : safeItems.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-[#141923] bg-[#FFB800] text-[#141923] shadow-[3px_3px_0px_#141923]">
                    <PackageOpen className="h-8 w-8" />
                  </div>
                  <h3 className="font-display mt-4 text-xl font-bold text-[#141923]">
                    Your Toy Crate is empty
                  </h3>
                  <p className="mt-2 max-w-xs text-sm text-[#475366]">
                    Play through the worlds and grab any toy photo into the
                    bottom crate—or tap <strong>+ Pack</strong>!
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Bundle Progress Meter */}
                  <div className="rounded-2xl border-2 border-[#141923] bg-[#E8F4EC] p-3.5 shadow-[3px_3px_0px_#141923]">
                    <div className="flex items-center justify-between text-xs font-bold text-[#141923]">
                      <span className="inline-flex items-center gap-1.5">
                        <Gift className="h-4 w-4 text-[#3D9970]" />
                        {hasBundleDiscount
                          ? "10% Playroom Bundle Unlocked!"
                          : `Pack ${3 - totalCount} more ${
                              3 - totalCount === 1 ? "toy" : "toys"
                            } for 10% off`}
                      </span>
                      <span className="font-mono">
                        {Math.min(3, totalCount)}/3
                      </span>
                    </div>
                    <div className="mt-2 h-2.5 overflow-hidden rounded-full border border-[#141923] bg-white">
                      <div
                        className="h-full bg-[#3D9970] transition-all duration-300"
                        style={{
                          width: `${Math.min(100, (totalCount / 3) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>

                  {/* Items */}
                  {safeItems.map(({ toy, quantity }) => (
                    <div
                      key={toy.id}
                      className="flex gap-3.5 rounded-2xl border-2 border-[#141923] bg-white p-3 shadow-[3px_3px_0px_#141923]"
                    >
                      <Image
                        src={toy.image}
                        alt={toy.name}
                        width={80}
                        height={80}
                        className="h-20 w-20 shrink-0 rounded-xl border border-[#141923]/20 bg-[#FAF6EE] object-cover"
                      />

                      <div className="flex flex-1 flex-col justify-between">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span
                              className="font-mono text-[10px] font-bold uppercase tracking-wider"
                              style={{ color: toy.accentHex }}
                            >
                              Ages {toy.ageLabel}
                            </span>
                            <h4 className="font-display text-sm font-bold text-[#141923]">
                              {toy.name}
                            </h4>
                          </div>
                          <button
                            onClick={() => removeFromBox(toy.id)}
                            aria-label={`Remove ${toy.name}`}
                            className="text-[#94A3B8] transition hover:text-[#FF5A36]"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>

                        <div className="mt-2 flex items-center justify-between">
                          <div className="inline-flex items-center gap-2 rounded-full border-2 border-[#141923] bg-[#FFF9EF] px-2 py-0.5">
                            <button
                              onClick={() => updateQuantity(toy.id, -1)}
                              aria-label="Decrease quantity"
                              className="text-[#141923] hover:text-[#FF5A36]"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="min-w-4 text-center font-mono text-xs font-bold">
                              {quantity}
                            </span>
                            <button
                              onClick={() => updateQuantity(toy.id, 1)}
                              aria-label="Increase quantity"
                              className="text-[#141923] hover:text-[#FF5A36]"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>

                          <span className="font-mono text-sm font-bold text-[#141923]">
                            {formatToyPrice(
                              toy.priceUSD * quantity,
                              toy.pricePKR * quantity,
                              displayCurrency
                            )}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}

                  {/* Skills Covered */}
                  <div className="rounded-2xl border-2 border-[#141923] bg-white p-3.5">
                    <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#475366]">
                      Learning Skills in This Crate
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {uniqueSkills.map((skill) => (
                        <span
                          key={skill}
                          className="rounded-full border border-[#141923]/20 bg-[#FFF9EF] px-2.5 py-1 text-xs font-semibold text-[#141923]"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Gift Wrap */}
                  <div className="rounded-2xl border-2 border-[#141923] bg-white p-3.5">
                    <label className="flex cursor-pointer items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#141923]">
                        Include Kraft Story Gift Wrap (Free)
                      </span>
                      <input
                        type="checkbox"
                        checked={giftWrap}
                        onChange={(e) => setGiftWrap(e.target.checked)}
                        className="h-4 w-4 accent-[#FF5A36]"
                      />
                    </label>
                    {giftWrap && (
                      <textarea
                        value={giftNote}
                        onChange={(e) => setGiftNote(e.target.value)}
                        rows={2}
                        placeholder="Write a discovery note for the child..."
                        className="mt-2.5 w-full rounded-xl border-2 border-[#141923]/20 bg-[#FFF9EF] p-2.5 text-xs text-[#141923] focus:border-[#141923] focus:outline-none"
                      />
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            {safeItems.length > 0 && !orderSubmitted && (
              <div className="border-t-2 border-[#141923] bg-white p-5">
                <div className="space-y-1.5 text-xs text-[#475366]">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span className="font-mono font-bold text-[#141923]">
                      {formatToyPrice(subtotalUSD, subtotalPKR, displayCurrency)}
                    </span>
                  </div>
                  {hasBundleDiscount && (
                    <div className="flex justify-between font-bold text-[#3D9970]">
                      <span>Playroom Bundle (10% off)</span>
                      <span className="font-mono">
                        -{formatToyPrice(discountUSD, discountPKR, displayCurrency)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between border-t-2 border-[#141923]/10 pt-2 text-base font-bold text-[#141923]">
                    <span>Total</span>
                    <span className="font-mono">
                      {formatToyPrice(finalUSD, finalPKR, displayCurrency)}
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => setOrderSubmitted(true)}
                  className="mt-4 w-full rounded-full border-2 border-[#141923] bg-[#FF5A36] py-3.5 font-display text-base font-bold text-white shadow-[3px_3px_0px_#141923] transition hover:-translate-y-0.5 active:translate-y-0"
                >
                  Reserve Toy Crate ·{" "}
                  {formatToyPrice(finalUSD, finalPKR, displayCurrency)}
                </button>
              </div>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
