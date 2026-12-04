import type { ReactNode } from "react";
import { CartDock } from "@/components/cart/CartDock";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { ToyBoxProvider } from "@/components/cart/ToyBoxProvider";
import { QuickLookProvider } from "@/components/product/QuickLook";
import { AnnouncementBar } from "./AnnouncementBar";
import { CompareBar } from "./CompareBar";
import { Cursor } from "./Cursor";
import { Loader } from "./Loader";
import { MenuOverlay } from "./MenuOverlay";
import { RevealManager } from "./RevealManager";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";
import { SmoothScroll } from "./SmoothScroll";
import { Toaster } from "./Toaster";
import { TransitionProvider } from "./Transition";
import { WhatsAppButton } from "./WhatsAppButton";

/** Everything that stays put while store pages change. */
export function Shell({ children }: { children: ReactNode }) {
  return (
    <TransitionProvider>
      <ToyBoxProvider>
        <QuickLookProvider>
          <SmoothScroll />
          <Loader />
          <AnnouncementBar />
          <SiteHeader />
          <MenuOverlay />
          <main id="main">{children}</main>
          <SiteFooter />
          <CartDock />
          <CartDrawer />
          <CompareBar />
          <WhatsAppButton />
          <Toaster />
          <Cursor />
          <RevealManager />
        </QuickLookProvider>
      </ToyBoxProvider>
    </TransitionProvider>
  );
}
