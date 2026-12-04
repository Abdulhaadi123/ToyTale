"use client";

import { MessageCircle } from "lucide-react";
import { useSettings } from "@/components/backend/CatalogProvider";
import { whatsappLinkFor } from "@/data/settings";

/** A floating WhatsApp chat link. Shows only when a WhatsApp number is set in the store settings. */
export function WhatsAppButton() {
  const settings = useSettings();
  const href = whatsappLinkFor(settings, `Hello ${settings.name}, I have a question about a toy.`);
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp"
      className="fixed bottom-4 left-4 z-[54] grid h-14 w-14 place-items-center rounded-full bg-[#25d366] text-white shadow-lift transition-transform hover:scale-110 sm:bottom-6 sm:left-6"
    >
      <MessageCircle className="h-7 w-7" />
    </a>
  );
}
