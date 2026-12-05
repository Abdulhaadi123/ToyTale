import type { Metadata, Viewport } from "next";
import {
  Bricolage_Grotesque,
  Caveat,
  Figtree,
  Instrument_Serif,
} from "next/font/google";
import "./globals.css";
import { BRAND } from "@/data/brand";
import { getSiteUrl } from "@/lib/site";
import { BackendProvider } from "@/components/backend/BackendProvider";
import { ShopDataProvider } from "@/components/backend/CatalogProvider";
import { DemoDataBootstrap } from "@/components/backend/DemoDataBootstrap";
import { SessionBootstrap } from "@/components/backend/SessionBootstrap";
import { WishlistSync } from "@/components/backend/WishlistSync";
import { getCatalog } from "@/server/catalog";
import { getContent } from "@/server/content";
import { isBackendConfigured } from "@/server/firebase/config";
import { getSettings } from "@/server/settings";

const display = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--ff-display",
  axes: ["opsz", "wdth"],
  display: "swap",
});

const sans = Figtree({
  subsets: ["latin"],
  variable: "--ff-sans",
  display: "swap",
});

// Secondary faces load on demand rather than being preloaded on every page.
const serif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--ff-serif",
  display: "swap",
  preload: false,
});

const hand = Caveat({
  subsets: ["latin"],
  variable: "--ff-hand",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: "ToyTale — Toys that start the story",
    template: "%s · ToyTale",
  },
  description: BRAND.description,
  applicationName: "ToyTale",
  keywords: [
    "educational toys",
    "wooden toys",
    "Montessori toys",
    "STEM toys",
    "screen-free toys",
    "toys for kids",
  ],
  openGraph: {
    type: "website",
    siteName: "ToyTale",
    title: "ToyTale — Toys that start the story",
    description: BRAND.description,
  },
  twitter: {
    card: "summary_large_image",
    title: "ToyTale — Toys that start the story",
    description: BRAND.description,
  },
};

export const viewport: Viewport = {
  themeColor: "#f6eddb",
  width: "device-width",
  initialScale: 1,
};

/**
 * Runs before first paint. It
 *  - flags that JS is available (so reveal-on-scroll content can start hidden),
 *  - decides whether the intro loader plays (first visit of the session only,
 *    never for reduced-motion visitors),
 *  - installs a fail-safe so content can never stay hidden if the app fails to boot.
 */
const BOOT_SCRIPT = `(function(){try{var d=document.documentElement;d.classList.add('js');var r=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;var s=false;try{s=sessionStorage.getItem('tt-intro')==='1'}catch(e){}if(r)d.classList.add('reduced');d.setAttribute('data-intro',(r||s||location.pathname!=='/')?'skip':'play');setTimeout(function(){if(!window.__ttReady)d.classList.add('reveal-failsafe')},6000)}catch(e){}})();`;

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const [catalog, settings, content] = await Promise.all([getCatalog(), getSettings(), getContent()]);
  return (
    <html
      lang="en"
      className={`${display.variable} ${sans.variable} ${serif.variable} ${hand.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: BOOT_SCRIPT }} />
        {/* without JavaScript the intro loader could never lift, so never show it */}
        <noscript>
          <style>{".intro-loader{display:none!important}"}</style>
        </noscript>
      </head>
      <body>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <BackendProvider live={isBackendConfigured()}>
          <ShopDataProvider products={catalog.products} categories={catalog.categories.map((c) => ({ ...c, guide: ["", ""] as [string, string] }))} settings={settings} links={content.links}>
            <SessionBootstrap />
            <WishlistSync />
            <DemoDataBootstrap />
            {children}
          </ShopDataProvider>
        </BackendProvider>
        <div className="grain" aria-hidden="true" />
      </body>
    </html>
  );
}
