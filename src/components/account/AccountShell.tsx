"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Heart, LayoutDashboard, LogOut, MapPin, Package, Settings, UserRound } from "lucide-react";
import { cn } from "@/lib/cn";
import { useAccount } from "@/lib/account/useAccount";
import type { Profile } from "@/lib/account/types";
import { TLink } from "@/components/shell/Transition";
import { EmptyState, ghostButton, linkButton } from "@/components/ui/EmptyState";

const NAV = [
  { href: "/account", label: "Overview", icon: UserRound },
  { href: "/account/orders", label: "Orders", icon: Package },
  { href: "/wishlist", label: "Wishlist", icon: Heart },
  { href: "/account/addresses", label: "Addresses", icon: MapPin },
  { href: "/account/settings", label: "Settings", icon: Settings },
] as const;

/** Account pages need a signed-in (demo) profile; everyone else is invited to log in. */
export function AccountShell({ children }: { children: (profile: Profile) => ReactNode }) {
  const { ready, profile, session, actions, live } = useAccount();
  const pathname = usePathname();
  const router = useRouter();

  if (!ready) return <div className="h-96 animate-pulse rounded-[2rem] bg-ink/6" aria-busy="true" />;
  if (!profile) {
    return (
      <EmptyState headingAs="h1" icon={<UserRound />} title="Log in to see your account" text={live ? "Your orders, wishlist and addresses are kept with your account." : "Your orders, wishlist and addresses are kept with your account on this device."}>
        <TLink href={`/login?next=${encodeURIComponent(pathname)}`} className={linkButton}>
          Log in
        </TLink>
        <TLink href="/register" className={ghostButton}>
          Create an account
        </TLink>
        <TLink href="/track-order" className="w-full text-center font-display text-sm font-bold underline underline-offset-4">
          Just want to track an order?
        </TLink>
      </EmptyState>
    );
  }

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-12">
      <nav aria-label="Account" className="lg:sticky lg:top-[calc(var(--chrome-offset)+0.75rem)]">
        <p className="mb-4 hidden px-2 lg:block">
          <span className="block font-display text-lg font-extrabold leading-tight">{profile.name}</span>
          <span className="block truncate text-sm text-ink-soft">{profile.email}</span>
        </p>
        <ul className="no-scrollbar -mx-[var(--gutter)] flex gap-2 overflow-x-auto px-[var(--gutter)] pb-1 lg:mx-0 lg:flex-col lg:gap-1 lg:overflow-visible lg:px-0">
          {NAV.map(({ href, label, icon: Icon }) => {
            const active = href === "/account" ? pathname === href : pathname.startsWith(href);
            return (
              <li key={href} className="shrink-0">
                <TLink href={href} aria-current={active ? "page" : undefined} className={cn("flex h-11 items-center gap-3 rounded-full px-4 font-display text-sm font-bold transition-colors lg:rounded-2xl", active ? "bg-ink text-bone" : "bg-bone hover:bg-ink/8 lg:bg-transparent")}>
                  <Icon className="h-[1.1rem] w-[1.1rem]" /> {label}
                </TLink>
              </li>
            );
          })}
          {live && session?.role === "admin" && (
            <li className="shrink-0">
              <Link href="/admin" className="flex h-11 items-center gap-3 rounded-full bg-mustard/40 px-4 font-display text-sm font-bold transition-colors hover:bg-mustard lg:rounded-2xl">
                <LayoutDashboard className="h-[1.1rem] w-[1.1rem]" /> Admin panel
              </Link>
            </li>
          )}
          <li className="shrink-0">
            <button
              type="button"
              onClick={async () => {
                await actions.logout();
                router.push("/");
              }}
              className="flex h-11 items-center gap-3 rounded-full px-4 font-display text-sm font-bold text-ink-soft transition-colors hover:bg-clay/12 hover:text-clay-deep lg:w-full lg:rounded-2xl"
            >
              <LogOut className="h-[1.1rem] w-[1.1rem]" /> Log out
            </button>
          </li>
        </ul>
      </nav>
      <div className="min-w-0">{children(profile)}</div>
    </div>
  );
}
