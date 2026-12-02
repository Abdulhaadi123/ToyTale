"use client";

import React from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Gift } from "lucide-react";
import { formatToyPrice } from "@/lib/currency";
import { useToyBoxStore } from "@/store/useToyBoxStore";
import { useHydrated } from "@/hooks/useHydrated";
import { useDragDrop } from "./DragDropProvider";

export function ToyBoxDock() {
  const hydrated = useHydrated();
  const items = useToyBoxStore((s) => s.items);
  const currency = useToyBoxStore((s) => s.currency);
  const setDrawerOpen = useToyBoxStore((s) => s.setDrawerOpen);

  const {
    dropZoneRef,
    activeDragToy,
    isHoveringDropZone,
    boxBounceKey,
    recentDroppedToy,
  } = useDragDrop();

  const safeItems = hydrated ? items : [];
  const totalCount = safeItems.reduce((sum, item) => sum + item.quantity, 0);
  const subtotalUSD = safeItems.reduce(
    (sum, item) => sum + item.toy.priceUSD * item.quantity,
    0
  );
  const subtotalPKR = safeItems.reduce(
    (sum, item) => sum + item.toy.pricePKR * item.quantity,
    0
  );
  const hasBundle = totalCount >= 3;
  const finalUSD = hasBundle ? Math.round(subtotalUSD * 0.9) : subtotalUSD;
  const finalPKR = hasBundle ? Math.round(subtotalPKR * 0.9) : subtotalPKR;
  const displayCurrency = hydrated ? currency : "PKR";

  const isDragging = Boolean(activeDragToy);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-40 flex flex-col items-center px-3 sm:bottom-5">
      <AnimatePresence>
        {recentDroppedToy && !isDragging && (
          <motion.div
            key={`toast-${boxBounceKey}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="mb-2 rounded-full border-2 border-[#141923] bg-[#FFB800] px-4 py-1 font-display text-xs font-bold text-[#141923] shadow-[2px_2px_0px_#141923]"
          >
            Added {recentDroppedToy.name} to Toy Crate!
          </motion.div>
        )}
      </AnimatePresence>

      {/* Tactile Playroom Toy Crate Dock */}
      <motion.div
        ref={dropZoneRef}
        key={`crate-${boxBounceKey}`}
        initial={false}
        animate={{
          scale: isHoveringDropZone ? 1.08 : isDragging ? 1.04 : [1, 1.04, 1],
          y: isHoveringDropZone ? -8 : 0,
        }}
        transition={{ type: "spring", stiffness: 360, damping: 24 }}
        onClick={() => setDrawerOpen(true)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setDrawerOpen(true);
          }
        }}
        aria-label={`Open Toy Crate with ${totalCount} items`}
        className={`pointer-events-auto flex cursor-pointer items-center gap-3.5 rounded-full border-2 border-[#141923] px-4 py-2.5 shadow-[4px_4px_0px_#141923] transition-colors ${
          isHoveringDropZone
            ? "bg-[#FFB800] text-[#141923]"
            : isDragging
            ? "border-dashed bg-[#FFF9EF] text-[#141923]"
            : "bg-white text-[#141923]"
        }`}
      >
        {/* Animated Toy Chest Icon */}
        <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-[#141923] bg-[#FFF9EF]">
          <svg viewBox="0 0 40 40" className="h-6 w-6" fill="none">
            <motion.g
              style={{ originX: "8px", originY: "17px" }}
              animate={{
                rotate: isHoveringDropZone ? -32 : isDragging ? -16 : 0,
              }}
              transition={{ type: "spring", stiffness: 320, damping: 18 }}
            >
              <path
                d="M7 16C7 12.5 10 10 13.5 10H26.5C30 10 33 12.5 33 16V18H7V16Z"
                fill="#FF5A36"
                stroke="#141923"
                strokeWidth="1.5"
              />
            </motion.g>
            <rect
              x="7"
              y="18"
              width="26"
              height="14"
              rx="3"
              fill="#E8B986"
              stroke="#141923"
              strokeWidth="1.5"
            />
            <rect x="17" y="16" width="6" height="5" rx="1.2" fill="#141923" />
          </svg>
          {totalCount > 0 && (
            <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full border border-[#141923] bg-[#FF5A36] px-1 font-mono text-[10px] font-bold text-white">
              {totalCount}
            </span>
          )}
        </div>

        {/* Status Copy */}
        <div className="pr-1">
          {isHoveringDropZone ? (
            <span className="font-display text-sm font-bold text-[#141923]">
              Release to drop into Crate!
            </span>
          ) : isDragging ? (
            <span className="font-display text-sm font-bold text-[#FF5A36]">
              Drop toy right here ↓
            </span>
          ) : (
            <div className="flex items-center gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-display text-sm font-bold">
                    {totalCount === 0
                      ? "Your Toy Crate is empty"
                      : `${totalCount} ${
                          totalCount === 1 ? "Toy" : "Toys"
                        } in Crate`}
                  </p>
                  {hasBundle && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#3D9970] px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                      <Gift className="h-3 w-3" />
                      10% OFF
                    </span>
                  )}
                </div>
                <p className="text-[11px] font-medium text-[#475366]">
                  {totalCount === 0
                    ? "Grab any toy photo & drop here"
                    : totalCount < 3
                    ? `Pack ${3 - totalCount} more for 10% Bundle Magic`
                    : `Total: ${formatToyPrice(
                        finalUSD,
                        finalPKR,
                        displayCurrency
                      )}`}
                </p>
              </div>

              {safeItems.length > 0 && (
                <div className="hidden -space-x-1.5 sm:flex">
                  {safeItems.slice(0, 3).map((item) => (
                    <Image
                      key={item.toy.id}
                      src={item.toy.image}
                      alt={item.toy.name}
                      width={28}
                      height={28}
                      className="h-7 w-7 rounded-full border-2 border-[#141923] bg-[#FAF6EE] object-cover"
                    />
                  ))}
                </div>
              )}

              <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#141923] bg-[#FFB800]">
                <ArrowRight className="h-4 w-4 text-[#141923]" />
              </span>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
