"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Boxes, ExternalLink, FileText, Inbox, Layers, LayoutDashboard, LogOut, MessageSquareText, Package, RotateCcw, Search, Settings, ShoppingCart, Tags, TicketPercent, Users } from "lucide-react";
import { cn } from "@/lib/cn";
import { useAdminStore } from "@/store/useAdminStore";
import { useOrdersStore } from "@/store/useOrdersStore";
import { useHydrated } from "@/hooks/useHydrated";
import { useAccount } from "@/lib/account/useAccount";
import { useCatalog } from "@/components/backend/CatalogProvider";
import { BACKEND_CONNECTED, connectedNow, notConnectedYet } from "@/lib/backend-status";
import { LogoMark, Wordmark } from "@/components/ui/Logo";
import { Dialog, SmallButton } from "./ui";

const NAV = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/orders", label: "Orders", icon: ShoppingCart },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/inventory", label: "Inventory", icon: Boxes },
  { href: "/admin/categories", label: "Categories", icon: Tags },
  { href: "/admin/collections", label: "Collections", icon: Layers },
  { href: "/admin/customers", label: "Customers", icon: Users },
  { href: "/admin/coupons", label: "Coupons", icon: TicketPercent },
  { href: "/admin/reviews", label: "Reviews", icon: MessageSquareText },
  { href: "/admin/messages", label: "Messages", icon: Inbox },
  { href: "/admin/searches", label: "Searches", icon: Search },
  { href: "/admin/content", label: "Pages & text", icon: FileText },
  { href: "/admin/settings", label: "Settings", icon: Settings },
] as const;

/** The admin chrome: a sidebar on desktop, a scrolling tab bar on phones, and a clear "demo" banner. */
export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const hydrated = useHydrated();
  const [confirm, setConfirm] = useState(false);
  const resetAdmin = useAdminStore((s) => s.resetDemoData);
  const { live, session, actions } = useAccount();
  const catalog = useCatalog();
  const sideNav = useRef<HTMLElement>(null);
  // on a short window the menu scrolls inside the sidebar: keep the page you are on in view when you move between pages
  useEffect(() => {
    const nav = sideNav.current;
    const here = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!nav || !here) return;
    const top = here.offsetTop;
    const bottom = top + here.offsetHeight;
    if (top < nav.scrollTop) nav.scrollTop = Math.max(0, top - 8);
    else if (bottom > nav.scrollTop + nav.clientHeight) nav.scrollTop = bottom - nav.clientHeight + 8;
  }, [pathname]);
  // after the shop owner saves something, fetch the shop's products and settings again so the whole site is up to date
  useEffect(() => {
    let timer: number | undefined;
    const onChange = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => router.refresh(), 400);
    };
    window.addEventListener("tt-shop-changed", onChange);
    return () => {
      window.removeEventListener("tt-shop-changed", onChange);
      window.clearTimeout(timer);
    };
  }, [router]);
  const pending = live ? notConnectedYet(BACKEND_CONNECTED) : [];
  const signOut = async () => {
    await actions.logout();
    router.push("/login?next=/admin");
  };

  const reset = () => {
    resetAdmin();
    useOrdersStore.getState().reset(catalog.products);
    setConfirm(false);
  };

  const link = (href: string, label: string, Icon: (typeof NAV)[number]["icon"], mobile = false) => {
    const active = href === "/admin" ? pathname === href : pathname.startsWith(href);
    return (
      <Link
        key={href}
        href={href}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex items-center gap-3 rounded-2xl font-display text-sm font-bold transition-colors",
          mobile ? "h-10 shrink-0 rounded-full px-4" : "h-10 shrink-0 px-4",
          active ? "bg-bone text-ink" : mobile ? "bg-ink/8 hover:bg-ink/15" : "text-bone/80 hover:bg-bone/10 hover:text-bone"
        )}
      >
        <Icon className="h-[1.1rem] w-[1.1rem]" /> {label}
      </Link>
    );
  };

  return (
    <div data-admin-shell className="min-h-screen bg-paper text-ink lg:grid lg:grid-cols-[16.5rem_minmax(0,1fr)]">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-ink focus:px-5 focus:py-3 focus:text-bone">
        Skip to content
      </a>
      <aside className="hidden bg-ink text-bone lg:block">
        {/*
          Fixed to the window, not sticky: it cannot move or shimmer while the page scrolls. On a short window the menu
          scrolls inside it, and the "View the store" and log-out buttons stay pinned at the bottom, always in reach.
        */}
        <div className="fixed inset-y-0 left-0 flex w-[16.5rem] flex-col bg-ink px-4 pb-4 pt-5">
          <Link href="/admin" className="mb-5 flex shrink-0 items-center gap-3 px-3" aria-label="ToyTale admin home">
            <LogoMark className="h-9" />
            <span>
              <Wordmark className="!text-[1.3rem] text-bone" />
              <span className="mt-1 block text-[0.7rem] font-extrabold uppercase tracking-[0.18em] text-mustard">{live ? "Admin" : "Admin demo"}</span>
            </span>
          </Link>
          <nav
            ref={sideNav}
            aria-label="Admin"
            className="relative -mx-1 flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto overscroll-contain px-1 [scrollbar-color:rgb(255_255_255/0.28)_transparent] [scrollbar-width:thin]"
          >
            {NAV.map((n) => link(n.href, n.label, n.icon))}
          </nav>
          <div className="shrink-0 space-y-1 border-t border-bone/15 pt-3">
            <Link href="/" className="flex h-10 items-center gap-3 rounded-2xl px-4 font-display text-sm font-bold text-bone/80 hover:bg-bone/10 hover:text-bone">
              <ExternalLink className="h-[1.1rem] w-[1.1rem]" /> View the store
            </Link>
            {live ? (
              <>
                {session && <p className="truncate px-4 text-xs text-bone/60">Signed in as {session.email}</p>}
                <button type="button" onClick={signOut} className="flex h-10 w-full items-center gap-3 rounded-2xl px-4 font-display text-sm font-bold text-bone/80 hover:bg-bone/10 hover:text-bone">
                  <LogOut className="h-[1.1rem] w-[1.1rem]" /> Log out
                </button>
              </>
            ) : (
              <button type="button" onClick={() => setConfirm(true)} className="flex h-10 w-full items-center gap-3 rounded-2xl px-4 font-display text-sm font-bold text-bone/80 hover:bg-bone/10 hover:text-bone">
                <RotateCcw className="h-[1.1rem] w-[1.1rem]" /> Reset demo data
              </button>
            )}
          </div>
        </div>
      </aside>

      <div className="min-w-0">
        <header>
          <div className="border-b border-ink/10 bg-mustard/30 px-4 py-2.5 text-center text-[0.82rem] font-semibold sm:px-8" role="note">
            {!live
              ? "Demo admin: there is no login and nothing here is connected to a database. Changes are saved in this browser only."
              : pending.length
                ? `Connected to Firebase: ${connectedNow(BACKEND_CONNECTED).join(", ")}. Still using this browser's demo data: ${pending.join(", ")}.`
                : "Connected to Firebase. Everything you change here is saved to your database and goes live straight away."}
          </div>
          <div className="border-b border-ink/10 bg-bone px-4 py-3 lg:hidden">
            <div className="mb-3 flex items-center justify-between gap-3">
              <Link href="/admin" className="flex items-center gap-2.5" aria-label="ToyTale admin home">
                <LogoMark className="h-7" />
                <span className="font-display font-extrabold">Admin</span>
              </Link>
              <div className="flex gap-2">
                <Link href="/" className="inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-sm font-bold ring-1 ring-ink/20">
                  <ExternalLink className="h-4 w-4" /> Store
                </Link>
                {live ? (
                  <button type="button" onClick={signOut} aria-label="Log out" className="grid h-9 w-9 place-items-center rounded-full ring-1 ring-ink/20">
                    <LogOut className="h-4 w-4" />
                  </button>
                ) : (
                  <button type="button" onClick={() => setConfirm(true)} aria-label="Reset demo data" className="grid h-9 w-9 place-items-center rounded-full ring-1 ring-ink/20">
                    <RotateCcw className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
            <nav aria-label="Admin" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
              {NAV.map((n) => link(n.href, n.label, n.icon, true))}
            </nav>
          </div>
        </header>
        <main id="main" className="px-4 py-8 sm:px-8 lg:px-10 lg:py-10" aria-busy={!hydrated || undefined}>
          {/* everything here reads the browser's saved data, so wait until the browser has loaded it */}
          {hydrated ? children : <div className="h-[28rem] animate-pulse rounded-[2rem] bg-ink/6" />}
        </main>
      </div>

      <Dialog open={confirm} onClose={() => setConfirm(false)} title="Reset the demo data?">
        <p className="text-[0.95rem] leading-relaxed text-ink-soft">
          This clears every change made in this browser: edited and added products, stock levels, coupons, review decisions, and all orders you placed (the sample orders come back). Your cart, wishlist and account stay.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <SmallButton tone="danger" onClick={reset}>
            Yes, reset everything
          </SmallButton>
          <SmallButton onClick={() => setConfirm(false)}>Keep my changes</SmallButton>
        </div>
      </Dialog>
    </div>
  );
}
