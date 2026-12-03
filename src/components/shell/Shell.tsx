import type { ReactNode } from "react";
import { ToyBoxProvider } from "@/components/cart/ToyBoxProvider";
import { ToyBoxDock } from "@/components/cart/ToyBoxDock";
import { ToyBoxDrawer } from "@/components/cart/ToyBoxDrawer";
import { QuickLookProvider } from "@/components/product/QuickLook";
import { Cursor } from "./Cursor";
import { Loader } from "./Loader";
import { MenuOverlay } from "./MenuOverlay";
import { RevealManager } from "./RevealManager";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";
import { SmoothScroll } from "./SmoothScroll";
import { TransitionProvider } from "./Transition";

/** Everything that stays put while pages change. */
export function Shell({ children }: { children: ReactNode }) {
  return (
    <TransitionProvider>
      <ToyBoxProvider>
        <QuickLookProvider>
          <SmoothScroll />
          <Loader />
          <SiteHeader />
          <MenuOverlay />
          <main id="main">{children}</main>
          <SiteFooter />
          <ToyBoxDock />
          <ToyBoxDrawer />
          <Cursor />
          <RevealManager />
        </QuickLookProvider>
      </ToyBoxProvider>
    </TransitionProvider>
  );
}
