"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Heart, Menu as MenuIcon, Search, ShoppingBag, User, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { formatPKR } from "@/lib/format";
import { useCartPricing } from "@/lib/commerce/live";
import { useHydrated } from "@/hooks/useHydrated";
import { useAccountStore } from "@/store/useAccountStore";
import { useCartStore } from "@/store/useCartStore";
import { useUIStore } from "@/store/useUIStore";
import { useWishlistStore } from "@/store/useShopperStore";
import { LogoMark, Wordmark } from "@/components/ui/Logo";
import { MegaMenu } from "./MegaMenu";
import { SearchBox } from "./SearchBox";
import { TLink } from "./Transition";

const NAV = [
  { href: "/shop?sort=newest", label: "New arrivals" },
  { href: "/shop?sale=1", label: "Offers" },
  { href: "/collections", label: "Collections" },
  { href: "/shop?purpose=stem-coding,science-discovery", label: "STEM & science" },
  { href: "/story", label: "Our story" },
] as const;

function IconLink({
  href,
  label,
  count,
  children,
  className,
}: {
  href: string;
  label: string;
  count?: number;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <TLink href={href} aria-label={label} className={cn("relative grid h-11 w-11 place-items-center rounded-full transition-colors hover:bg-ink/8", className)}>
      {children}
      {!!count && count > 0 && (
        <span className="absolute right-0.5 top-0.5 grid h-[1.15rem] min-w-[1.15rem] place-items-center rounded-full bg-clay px-1 font-display text-[0.65rem] font-extrabold text-bone ring-2 ring-bone">
          {count > 99 ? "99+" : count}
        </span>
      )}
    </TLink>
  );
}

/** The store header: logo, search, account, wishlist, cart and the menu. Sticky, with the category row tucked away on scroll. */
export function SiteHeader() {
  const pathname = usePathname();
  const hydrated = useHydrated();
  const menuOpen = useUIStore((s) => s.menuOpen);
  const setMenuOpen = useUIStore((s) => s.setMenuOpen);
  const searchOpen = useUIStore((s) => s.searchOpen);
  const setSearchOpen = useUIStore((s) => s.setSearchOpen);
  const setDrawerOpen = useCartStore((s) => s.setDrawerOpen);
  const totals = useCartPricing();
  const wishCount = useWishlistStore((s) => s.ids.length);
  const sessionEmail = useAccountStore((s) => s.sessionEmail);
  const profile = useAccountStore((s) => (s.sessionEmail ? s.profiles[s.sessionEmail] : undefined));
  const [scrolled, setScrolled] = useState(false);
  const [deep, setDeep] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 6);
      setDeep(y > 140);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setSearchOpen(false);
  }, [pathname, setSearchOpen]);

  const loggedIn = hydrated && !!sessionEmail && !!profile;
  const cartHref = pathname === "/cart" ? "/cart" : undefined;

  return (
    <header className={cn("sticky top-0 z-[65] bg-bone/95 backdrop-blur-md transition-shadow duration-300", scrolled || menuOpen ? "shadow-[0_10px_30px_-18px_rgba(17,26,48,0.35)]" : "shadow-none")}>
      <div className="page-container flex h-[4.25rem] items-center gap-3 sm:gap-5 lg:gap-8">
        <TLink href="/" className="flex shrink-0 items-center gap-2.5 rounded-full" aria-label="ToyTale — home" data-cursor="Home">
          <LogoMark className="h-8" />
          <Wordmark className="hidden min-[380px]:inline" />
        </TLink>

        <SearchBox className="hidden max-w-2xl flex-1 md:block" />

        <div className="ml-auto flex items-center gap-0.5 sm:gap-1">
          <button
            type="button"
            onClick={() => setSearchOpen(!searchOpen)}
            aria-label={searchOpen ? "Close search" : "Search"}
            aria-expanded={searchOpen}
            className="grid h-11 w-11 place-items-center rounded-full transition-colors hover:bg-ink/8 md:hidden"
          >
            {searchOpen ? <X className="h-5 w-5" /> : <Search className="h-5 w-5" />}
          </button>

          <IconLink href={loggedIn ? "/account" : "/login"} label={loggedIn ? `Your account, ${profile?.name}` : "Log in or create an account"} className="max-sm:hidden">
            {loggedIn && profile ? (
              <span className="grid h-8 w-8 place-items-center rounded-full bg-ink font-display text-sm font-extrabold text-bone">{profile.name.trim()[0]?.toUpperCase()}</span>
            ) : (
              <User className="h-5 w-5" />
            )}
          </IconLink>

          <IconLink href="/wishlist" label={`Wishlist, ${hydrated ? wishCount : 0} saved`} count={hydrated ? wishCount : 0}>
            <Heart className="h-5 w-5" />
          </IconLink>

          {cartHref ? (
            <TLink href={cartHref} aria-label={`Cart, ${totals.itemCount} items`} className="relative flex h-11 items-center gap-2 rounded-full pl-3 pr-3 transition-colors hover:bg-ink/8 lg:pr-4">
              <ShoppingBag className="h-5 w-5" />
              <CartCount count={totals.itemCount} />
              <span className="hidden font-display text-sm font-bold lg:inline">{totals.itemCount ? formatPKR(totals.subtotal) : "Cart"}</span>
            </TLink>
          ) : (
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label={`Open cart, ${totals.itemCount} ${totals.itemCount === 1 ? "item" : "items"}`}
              className="relative flex h-11 items-center gap-2 rounded-full pl-3 pr-3 transition-colors hover:bg-ink/8 lg:pr-4"
            >
              <ShoppingBag className="h-5 w-5" />
              <CartCount count={totals.itemCount} />
              <span className="hidden font-display text-sm font-bold lg:inline">{totals.itemCount ? formatPKR(totals.subtotal) : "Cart"}</span>
            </button>
          )}

          <button
            id="menu-button"
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-expanded={menuOpen}
            aria-controls="site-menu"
            className="ml-1 inline-flex h-11 items-center gap-2 rounded-full bg-ink px-4 font-display text-sm font-bold text-bone transition-transform hover:scale-[1.03] active:scale-95"
          >
            <span className="hidden sm:inline">{menuOpen ? "Close" : "Menu"}</span>
            <span className="sm:hidden sr-only">{menuOpen ? "Close menu" : "Open menu"}</span>
            {menuOpen ? <X className="h-4 w-4" /> : <MenuIcon className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* phone search row */}
      {searchOpen && (
        <div className="page-container pb-3 md:hidden">
          <SearchBox autoFocus onDone={() => setSearchOpen(false)} />
        </div>
      )}

      {/* category row (desktop): folds away once you scroll so it never costs reading space */}
      <div className={cn("relative hidden border-t border-ink/8 transition-[max-height,opacity] duration-300 lg:block", deep || menuOpen ? "pointer-events-none max-h-0 overflow-hidden border-transparent opacity-0" : "max-h-14 opacity-100")}>
        <nav aria-label="Shop" className="page-container flex h-[3.25rem] items-center gap-1">
          <MegaMenu />
          <TLink href="/shop" className="inline-flex h-11 items-center rounded-full px-4 font-display text-[0.95rem] font-bold transition-colors hover:bg-ink/6">
            Shop all
          </TLink>
          {NAV.map((n) => (
            <TLink key={n.href} href={n.href} className="inline-flex h-11 items-center rounded-full px-4 font-display text-[0.95rem] font-bold transition-colors hover:bg-ink/6">
              {n.label}
            </TLink>
          ))}
        </nav>
      </div>
    </header>
  );
}

function CartCount({ count }: { count: number }) {
  if (!count) return null;
  return (
    <span className="absolute left-6 top-1 grid h-[1.15rem] min-w-[1.15rem] place-items-center rounded-full bg-clay px-1 font-display text-[0.65rem] font-extrabold text-bone ring-2 ring-bone">
      {count > 99 ? "99+" : count}
    </span>
  );
}
