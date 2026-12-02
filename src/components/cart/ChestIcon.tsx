"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/cn";

/** The toy chest. The lid swings open as toys approach. */
export function ChestIcon({
  open = false,
  className,
}: {
  open?: boolean;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 64 56"
      className={cn("overflow-visible", className)}
      fill="none"
      aria-hidden="true"
    >
      {/* inside, visible when the lid lifts */}
      <rect x="9" y="23" width="46" height="7" rx="2" fill="#111a30" />
      {/* body */}
      <rect x="6" y="26" width="52" height="27" rx="5" fill="#d8a96d" />
      <rect x="6" y="26" width="52" height="27" rx="5" stroke="#1b2742" strokeOpacity=".18" strokeWidth="1.5" />
      <rect x="15" y="26" width="6" height="27" fill="#c8553d" />
      <rect x="43" y="26" width="6" height="27" fill="#c8553d" />
      <path d="M6 40h52" stroke="#1b2742" strokeOpacity=".1" strokeWidth="1.5" />
      {/* lid */}
      <motion.g
        animate={{ rotate: open ? -22 : 0, y: open ? -2 : 0 }}
        transition={{ type: "spring", stiffness: 320, damping: 17 }}
        style={{ originX: 0, originY: 1 }}
      >
        <path
          d="M6 27v-4C6 14 12 8 21 8h22c9 0 15 6 15 15v4z"
          fill="#c8553d"
        />
        <path
          d="M6 27v-4C6 14 12 8 21 8h22c9 0 15 6 15 15v4z"
          stroke="#1b2742"
          strokeOpacity=".18"
          strokeWidth="1.5"
        />
        <path d="M14 22c2-6 7-9 13-9" stroke="#fff" strokeOpacity=".4" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="32" cy="27" r="3.2" fill="#e3a53b" stroke="#1b2742" strokeOpacity=".25" strokeWidth="1" />
      </motion.g>
    </svg>
  );
}
