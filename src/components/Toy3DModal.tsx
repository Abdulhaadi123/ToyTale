"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Box, Layers, Plus, X } from "lucide-react";
import { useToyBoxStore } from "@/store/useToyBoxStore";
import { formatToyPrice } from "@/lib/currency";
import { useDragDrop } from "./DragDropProvider";
import { Toy3DScene } from "./Toy3DScene";

export function Toy3DModal() {
  const inspectingToy = useToyBoxStore((s) => s.inspectingToy);
  const setInspectingToy = useToyBoxStore((s) => s.setInspectingToy);
  const currency = useToyBoxStore((s) => s.currency);
  const { quickAddToy } = useDragDrop();
  const [exploded, setExploded] = useState(false);

  return (
    <AnimatePresence>
      {inspectingToy && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#11151C]/70 p-4 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => {
            setExploded(false);
            setInspectingToy(null);
          }}
        >
          <motion.div
            className="relative grid w-full max-w-3xl overflow-hidden rounded-3xl border border-white/10 bg-[#FAF6EE] shadow-2xl md:grid-cols-2"
            initial={{ scale: 0.94, y: 18, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.95, y: 12, opacity: 0 }}
            transition={{ type: "spring", damping: 24, stiffness: 260 }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => {
                setExploded(false);
                setInspectingToy(null);
              }}
              aria-label="Close 3D inspector"
              className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#141923] shadow-sm transition hover:scale-105"
            >
              <X className="h-4 w-4" />
            </button>

            {/* Interactive 3D Viewport */}
            <div className="relative flex h-72 flex-col justify-between bg-[#11151C] p-4 text-white md:h-[430px]">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-widest text-[#94A3B8]">
                  <Box className="h-3.5 w-3.5 text-[#D96B43]" />
                  Drag to orbit 360°
                </span>
              </div>

              <div className="h-full w-full cursor-grab active:cursor-grabbing">
                <Toy3DScene
                  variant={inspectingToy.toy3DVariant}
                  exploded={exploded}
                />
              </div>

              <div className="flex justify-center">
                <button
                  onClick={() => setExploded((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 font-mono text-[11px] uppercase tracking-wider text-white transition hover:bg-white/20"
                >
                  <Layers className="h-3.5 w-3.5 text-[#F3A83B]" />
                  {exploded ? "Assemble Parts" : "Explode Parts"}
                </button>
              </div>
            </div>

            {/* Toy Editorial Details */}
            <div className="flex flex-col justify-between p-6 md:p-8">
              <div>
                <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-[#5A6577]">
                  <span style={{ color: inspectingToy.accentHex }}>
                    {inspectingToy.edition}
                  </span>
                  <span>/</span>
                  <span>Ages {inspectingToy.ageLabel}</span>
                </div>

                <h3 className="font-display mt-3 text-2xl font-bold text-[#141923]">
                  {inspectingToy.name}
                </h3>

                <p className="mt-3 text-sm leading-relaxed text-[#475366]">
                  {inspectingToy.storyLine}
                </p>

                <div className="mt-5 border-t border-[#141923]/10 pt-4">
                  <span className="font-mono text-[10px] uppercase tracking-widest text-[#9A6330]">
                    Playroom Prompt
                  </span>
                  <p className="mt-1 text-xs leading-relaxed text-[#2C374B]">
                    {inspectingToy.playPrompt}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 font-mono text-[11px] text-[#5A6577]">
                  <span>{inspectingToy.piecesLabel}</span>
                  <span>·</span>
                  <span>{inspectingToy.skills.join(" / ")}</span>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-[#141923]/10 pt-4">
                <div>
                  <span className="block font-mono text-[10px] uppercase tracking-wider text-[#5A6577]">
                    {inspectingToy.material}
                  </span>
                  <span className="font-mono text-xl font-bold text-[#141923]">
                    {formatToyPrice(
                      inspectingToy.priceUSD,
                      inspectingToy.pricePKR,
                      currency
                    )}
                  </span>
                </div>

                <button
                  onClick={(e) => {
                    quickAddToy(inspectingToy, e.clientX, e.clientY);
                    setExploded(false);
                    setInspectingToy(null);
                  }}
                  className="inline-flex items-center gap-2 rounded-full bg-[#D96B43] px-5 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-[#C35A34] active:scale-95"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Pack Toy
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
