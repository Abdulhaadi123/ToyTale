"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, LayoutDashboard, Menu as MenuIcon, Search, User, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { formatPKR } from "@/lib/format";
import { useCartPricing } from "@/lib/commerce/live";
import { useHydrated } from "@/hooks/useHydrated";
import { useAccount } from "@/lib/account/useAccount";
import { useCartStore } from "@/store/useCartStore";
import { useUIStore } from "@/store/useUIStore";
import { useWishlistStore } from "@/store/useShopperStore";
import { ChestIcon } from "@/components/cart/ChestIcon";
import { LogoMark, Wordmark } from "@/components/ui/Logo";
import { MegaMenu } from "./MegaMenu";
import { SearchBox } from "./SearchBox";
import { TLink } from "./Transition";

const NAV = [
  { href: "/collections", label: "Collections" },
  { href: "/shop?sale=1", label: "Offers" },
  { href: "/world", label: "Play room" },
  { href: "/story", label: "Our story" },
] as const;

function IconLink({ href, label, count, children, className }: { href: string; label: string; count?: number; children: React.ReactNode; className?: string }) {
  return (
    <TLink href={href} aria-label={label} className={cn("relative grid h-10 w-10 place-items-center rounded-full transition-colors hover:bg-ink/8", className)}>
      {children}
      {!!count && count > 0 && (
        <span className="absolute -right-0.5 -top-0.5 grid h-[1.1rem] min-w-[1.1rem] place-items-center rounded-full bg-clay px-1 font-display text-[0.62rem] font-extrabold text-bone ring-2 ring-bone">
          {count > 99 ? "99+" : count}
        </span>
      )}
    </TLink>
  );
}

/**
 * The floating pill: logo, the way into the shop and the playground, search, account, wishlist and the cart
 * chest. It slides away while you read downwards and comes back on any upward scroll.
 */
export function SiteHeader() {
  const pathname = usePathname();
  const headerRef = useRef<HTMLElement>(null);
  const hydrated = useHydrated();
  const menuOpen = useUIStore((s) => s.menuOpen);
  const setMenuOpen = useUIStore((s) => s.setMenuOpen);
  const searchOpen = useUIStore((s) => s.searchOpen);
  const setSearchOpen = useUIStore((s) => s.setSearchOpen);
  const setDrawerOpen = useCartStore((s) => s.setDrawerOpen);
  const totals = useCartPricing();
  const wishCount = useWishlistStore((s) => s.ids.length);
  const { ready: accountReady, profile, session, live } = useAccount();

  // Slide away while reading downward, come back on any upward scroll.
  useEffect(() => {
    let last = window.scrollY;
    let hidden = false;
    const onScroll = () => {
      const y = window.scrollY;
      const dy = y - last;
      if (Math.abs(dy) < 6) return;
      const st = useUIStore.getState();
      const shouldHide = dy > 0 && y > 260 && !st.menuOpen && !st.searchOpen;
      if (shouldHide !== hidden) {
        hidden = shouldHide;
        headerRef.current?.setAttribute("data-hidden", String(shouldHide));
        // sticky UI elsewhere (filters, toolbars) follows the header up and down
        document.documentElement.setAttribute("data-chrome", shouldHide ? "hidden" : "shown");
      }
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      document.documentElement.removeAttribute("data-chrome");
    };
  }, []);

  useEffect(() => {
    setSearchOpen(false);
  }, [pathname, setSearchOpen]);

  const loggedIn = accountReady && !!profile;
  // the shop owner has one place to go, the admin panel; the customer account pages are not for them
  const isAdmin = accountReady && live && session?.role === "admin";
  const count = hydrated ? totals.itemCount : 0;
  const onCartPage = pathname === "/cart";

  const cartInner = (
    <>
      <ChestIcon className="h-6 w-7" />
      <span className="hidden whitespace-nowrap sm:inline">{count ? formatPKR(totals.subtotal) : "Cart"}</span>
      <span className={cn("grid h-6 min-w-6 place-items-center rounded-full px-1.5 text-xs transition-colors", count > 0 ? "bg-clay text-bone" : "bg-ink/12 text-ink/70")}>{count}</span>
    </>
  );
  const cartClass = "group relative flex h-10 items-center gap-2 rounded-full bg-mustard pl-2.5 pr-3 font-display text-sm font-bold text-ink transition-transform duration-300 ease-spring hover:scale-105";

  return (
    <header
      ref={headerRef}
      className="fixed inset-x-0 top-0 z-[65] px-3 pt-3 transition-transform duration-500 ease-out-expo data-[hidden=true]:-translate-y-[140%] sm:px-5 sm:pt-4"
    >
      <div
        className={cn(
          "mx-auto flex max-w-[calc(var(--content-max)+var(--gutter)*2)] items-center justify-between gap-2 rounded-full py-2 pl-4 pr-2 shadow-paper ring-1 ring-ink/10 backdrop-blur-md transition-colors duration-500 sm:pl-5",
          menuOpen ? "bg-bone" : "bg-bone/90"
        )}
      >
        <TLink href="/" className="flex shrink-0 items-center gap-2.5 rounded-full" aria-label="ToyTale — home" data-cursor="Home">
          <LogoMark className="h-8" />
          <Wordmark className="hidden min-[380px]:inline" />
        </TLink>

        {/* The tabs need about 1190px of header (measured with Home added). Below xl the
            menu button carries them, as it does on a phone, instead of wrapping labels. */}
        <nav aria-label="Main" className="hidden min-w-0 items-center gap-0.5 xl:flex">
          <TLink
            href="/"
            aria-current={pathname === "/" ? "page" : undefined}
            className={cn("inline-flex h-10 items-center rounded-full px-3.5 font-display text-[0.92rem] font-bold transition-colors hover:bg-ink/6", pathname === "/" && "bg-ink/6")}
            data-cursor="Home"
          >
            Home
          </TLink>
          <MegaMenu />
          <TLink href="/shop" className="inline-flex h-10 items-center rounded-full px-3.5 font-display text-[0.92rem] font-bold transition-colors hover:bg-ink/6" data-cursor="Shop">
            Shop all
          </TLink>
          {NAV.map((n) => (
            <TLink key={n.href} href={n.href} className="inline-flex h-10 items-center rounded-full px-3.5 font-display text-[0.92rem] font-bold transition-colors hover:bg-ink/6">
              {n.label}
            </TLink>
          ))}
        </nav>

        <div className="flex items-center gap-0.5 sm:gap-1">
          <button
            type="button"
            onClick={() => setSearchOpen(!searchOpen)}
            aria-label={searchOpen ? "Close search" : "Search toys"}
            aria-expanded={searchOpen}
            className="grid h-10 w-10 place-items-center rounded-full transition-colors hover:bg-ink/8"
          >
            {searchOpen ? <X className="h-5 w-5" /> : <Search className="h-5 w-5" />}
          </button>

          {isAdmin ? (
            // a plain link: the admin panel is outside the shop's page-turn
            <Link href="/admin" aria-label="Admin panel" title="Admin panel" className="relative grid h-10 w-10 place-items-center rounded-full transition-colors hover:bg-ink/8 max-sm:hidden">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-mustard text-ink">
                <LayoutDashboard className="h-4 w-4" />
              </span>
            </Link>
          ) : (
            <IconLink href={loggedIn ? "/account" : "/login"} label={loggedIn ? `Your account, ${profile?.name}` : "Log in or create an account"} className="max-sm:hidden">
              {loggedIn && profile ? (
                <span className="grid h-8 w-8 place-items-center rounded-full bg-ink font-display text-sm font-extrabold text-bone">{profile.name.trim()[0]?.toUpperCase()}</span>
              ) : (
                <User className="h-5 w-5" />
              )}
            </IconLink>
          )}

          <IconLink href="/wishlist" label={`Wishlist, ${hydrated ? wishCount : 0} saved`} count={hydrated ? wishCount : 0} className="max-sm:hidden">
            <Heart className="h-5 w-5" />
          </IconLink>

          {onCartPage ? (
            <TLink href="/cart" aria-label={`Cart, ${count} items`} className={cn(cartClass, "ml-1")}>
              {cartInner}
            </TLink>
          ) : (
            <button type="button" onClick={() => setDrawerOpen(true)} aria-label={`Open cart, ${count} ${count === 1 ? "item" : "items"}`} className={cn(cartClass, "ml-1")} data-cursor="Open">
              {cartInner}
            </button>
          )}

          <button
            id="menu-button"
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-expanded={menuOpen}
            aria-controls="site-menu"
            className="ml-1 inline-flex h-10 items-center gap-2 rounded-full bg-ink px-4 font-display text-sm font-bold text-bone transition-transform hover:scale-[1.03] active:scale-95"
            data-cursor="Menu"
          >
            <span className="hidden sm:inline">{menuOpen ? "Close" : "Menu"}</span>
            <span className="sr-only sm:hidden">{menuOpen ? "Close menu" : "Open menu"}</span>
            {menuOpen ? <X className="h-4 w-4" /> : <MenuIcon className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* search: drops out under the pill */}
      {searchOpen && (
        <div className="mx-auto mt-2 max-w-[calc(var(--content-max)+var(--gutter)*2)]">
          <div className="mx-auto max-w-2xl rounded-[2rem] bg-bone p-3 shadow-lift ring-1 ring-ink/10">
            <SearchBox autoFocus onDone={() => setSearchOpen(false)} />
          </div>
        </div>
      )}
    </header>
  );
}
