import { MessageCircle } from "lucide-react";
import { whatsappLink } from "@/data/store";

/** A floating WhatsApp chat link. Renders only when NEXT_PUBLIC_WHATSAPP_NUMBER is set. */
export function WhatsAppButton() {
  const href = whatsappLink("Hello ToyTale, I have a question about a toy.");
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
