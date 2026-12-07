import type { ReactNode } from "react";
import { AssistantLauncher } from "@/components/assistant/AssistantLauncher";
import { CartDock } from "@/components/cart/CartDock";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { ToyBoxProvider } from "@/components/cart/ToyBoxProvider";
import { QuickLookProvider } from "@/components/product/QuickLook";
import { CompareBar } from "./CompareBar";
import { Loader } from "./Loader";
import { LazyMenuOverlay } from "./LazyMenuOverlay";
import { MainFrame } from "./MainFrame";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";
import { StoryEffects } from "./StoryEffects";
import { Toaster } from "./Toaster";
import { TransitionProvider } from "./Transition";
import { WhatsAppButton } from "./WhatsAppButton";

/** Everything that stays put while store pages change. */
export function Shell({ children }: { children: ReactNode }) {
  return (
    <TransitionProvider>
      <ToyBoxProvider>
        <QuickLookProvider>
          <Loader />
          <SiteHeader />
          <LazyMenuOverlay />
          <MainFrame>{children}</MainFrame>
          <SiteFooter />
          <CartDock />
          <AssistantLauncher />
          <CartDrawer />
          <CompareBar />
          <WhatsAppButton />
          <Toaster />
          <StoryEffects />
        </QuickLookProvider>
      </ToyBoxProvider>
    </TransitionProvider>
  );
}
