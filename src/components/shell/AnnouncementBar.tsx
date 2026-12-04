import { STORE, whatsappLink } from "@/data/store";
import { formatPKR } from "@/lib/format";
import { TLink } from "./Transition";

/** A slim line above the header with the store's headline promises. */
export function AnnouncementBar() {
  const wa = whatsappLink();
  return (
    <div className="bg-ink text-bone">
      <div className="page-container flex min-h-9 items-center justify-center gap-6 py-2 text-[0.78rem] font-semibold leading-snug sm:justify-between">
        <p className="text-center sm:text-left">
          Free delivery over {formatPKR(STORE.freeShippingThreshold)}
          <span aria-hidden="true" className="mx-2 opacity-40">·</span>
          Cash on delivery across Pakistan
          <span className="hidden md:inline">
            <span aria-hidden="true" className="mx-2 opacity-40">·</span>
            Code <strong className="font-extrabold text-mustard">WELCOME10</strong> for 10% off your first order
          </span>
        </p>
        <nav aria-label="Help" className="hidden items-center gap-5 sm:flex">
          <TLink href="/track-order" className="hover:text-mustard">Track order</TLink>
          <TLink href="/shipping" className="hover:text-mustard">Delivery</TLink>
          {wa && (
            <a href={wa} target="_blank" rel="noopener noreferrer" className="hover:text-mustard">
              WhatsApp
            </a>
          )}
        </nav>
      </div>
    </div>
  );
}
