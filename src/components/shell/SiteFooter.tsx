"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { SOCIALS } from "@/data/brand";
import { isStoryRoute } from "@/data/nav";
import { useBackendLive } from "@/components/backend/BackendProvider";
import { useSettings } from "@/components/backend/CatalogProvider";
import { whatsappLinkFor } from "@/data/settings";
import { CATEGORIES } from "@/data/catalog";
import { useFinePointer, useReducedMotion } from "@/hooks/useMediaQuery";
import { NewsletterForm } from "./NewsletterForm";
import { LogoMark, Wordmark } from "@/components/ui/Logo";
import { TLink } from "./Transition";

/** Big wordmark whose letters swell toward the pointer (variable font axes). */
function FooterWordmark() {
  const ref = useRef<HTMLDivElement>(null);
  const fine = useFinePointer();
  const reduce = useReducedMotion();

  useEffect(() => {
    const root = ref.current;
    if (!root || !fine || reduce) return;
    const letters = Array.from(root.querySelectorAll<HTMLElement>("[data-l]"));
    let raf = 0;
    let px = -9999;
    let py = -9999;

    const apply = () => {
      raf = 0;
      for (const l of letters) {
        const r = l.getBoundingClientRect();
        const dx = px - (r.left + r.width / 2);
        const dy = py - (r.top + r.height / 2);
        const t = Math.max(0, 1 - Math.hypot(dx, dy) / 340);
        l.style.fontVariationSettings = `"wght" ${Math.round(420 + 380 * t)}, "wdth" ${Math.round(76 + 24 * t)}`;
        l.style.transform = `translateY(${(-18 * t).toFixed(1)}px) rotate(${((dx / 90) * t * -1).toFixed(2)}deg)`;
      }
    };
    const onMove = (e: PointerEvent) => {
      px = e.clientX;
      py = e.clientY;
      if (!raf) raf = requestAnimationFrame(apply);
    };
    const onLeave = () => {
      px = py = -9999;
      if (!raf) raf = requestAnimationFrame(apply);
    };
    root.addEventListener("pointermove", onMove);
    root.addEventListener("pointerleave", onLeave);
    return () => {
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", onLeave);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [fine, reduce]);

  const word = "ToyTale";
  return (
    <div
      ref={ref}
      className="select-none overflow-x-clip whitespace-nowrap pb-[0.2em] pt-[0.12em] text-center font-display font-extrabold leading-[0.95] text-bone"
      style={{ fontSize: "clamp(4.5rem, 18vw, 18rem)", letterSpacing: "-0.04em" }}
      aria-hidden="true"
    >
      {word.split("").map((ch, i) => (
        <span
          key={i}
          data-l
          className={`inline-block transition-[font-variation-settings,transform] duration-300 ease-out ${
            i === 3 ? "text-mustard" : ""
          }`}
          style={{ fontVariationSettings: '"wght" 420, "wdth" 76' }}
        >
          {ch}
        </span>
      ))}
    </div>
  );
}

const SHOP_LINKS = [
  { href: "/shop", label: "Shop all toys" },
  { href: "/shop?sort=newest", label: "New arrivals" },
  { href: "/shop?sale=1", label: "Offers" },
  { href: "/collections", label: "Collections" },
  { href: "/category/gifts-collections", label: "Gift sets" },
] as const;

const CARE_LINKS = [
  { href: "/track-order", label: "Track your order" },
  { href: "/shipping", label: "Shipping & delivery" },
  { href: "/returns", label: "Returns & refunds" },
  { href: "/faq", label: "FAQ" },
  { href: "/contact", label: "Contact us" },
] as const;

const COMPANY_LINKS = [
  { href: "/about", label: "About us" },
  { href: "/story", label: "Our story" },
  { href: "/world", label: "The Play Room" },
  { href: "/characters", label: "The Cast" },
  { href: "/gallery", label: "Picture Book" },
  { href: "/stories", label: "Play guides" },
  { href: "/account", label: "My account" },
] as const;

const TOP_CATEGORIES = CATEGORIES.slice(0, 8);

function LinkColumn({ title, links }: { title: string; links: readonly { href: string; label: string }[] }) {
  return (
    <nav aria-label={title}>
      <h3 className="eyebrow text-mustard">{title}</h3>
      <ul className="mt-6 space-y-3.5">
        {links.map((l) => (
          <li key={l.href}>
            <TLink href={l.href} className="font-display text-[1rem] font-semibold text-bone/80 underline-offset-4 transition-colors hover:text-mustard hover:underline">
              {l.label}
            </TLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** The store footer: newsletter, shop links, customer care, company, payment methods and the legal line. */
export function SiteFooter() {
  const pathname = usePathname();
  const settings = useSettings();
  const live = useBackendLive();
  const wa = whatsappLinkFor(settings);
  // Only real profiles are shown. Until URLs are set in src/data/brand.ts there is nothing to list.
  const socials = SOCIALS.filter((s) => s.url);
  const story = isStoryRoute(pathname);

  return (
    <footer className="relative overflow-x-clip bg-ink-deep pb-28 text-bone">
      <div className="page-container pt-[var(--section-y-sm)]">
        <div className="grid items-center gap-8 rounded-[2.5rem] bg-bone/8 p-8 sm:p-12 lg:grid-cols-[1.05fr_1fr] lg:gap-16">
          <div>
            <p className="eyebrow mb-4 text-mustard">The playroom list</p>
            <h2 className="display-md max-w-[20ch]" style={{ ["--fs" as string]: "clamp(1.7rem, 1.2rem + 1.6vw, 2.5rem)" }}>
              New toys, play ideas and offers, now and then.
            </h2>
          </div>
          <NewsletterForm />
        </div>

        <div className="grid gap-14 pb-14 pt-[var(--section-y-sm)] lg:grid-cols-[1.25fr_2fr] lg:gap-20">
          <div>
            <TLink href="/" className="inline-flex items-center gap-3 rounded-full" aria-label="ToyTale — home" data-cursor="Home">
              <LogoMark className="h-10" />
              <Wordmark className="text-bone" style={{ fontSize: "2rem" }} />
            </TLink>
            <p className="body mt-6 max-w-[26rem] text-pretty text-bone/70">
              Educational, STEM, Montessori and wooden toys for ages 0 to 14, delivered across Pakistan. Pay by cash on delivery or bank transfer.
            </p>
            <ul className="mt-6 space-y-2 text-[0.95rem] text-bone/75">
              <li>
                <a href={`mailto:${settings.email}`} className="underline-offset-4 hover:text-mustard hover:underline">
                  {settings.email}
                </a>
              </li>
              <li>{settings.hours}</li>
              {wa && (
                <li>
                  <a href={wa} target="_blank" rel="noopener noreferrer" className="underline-offset-4 hover:text-mustard hover:underline">
                    Chat on WhatsApp
                  </a>
                </li>
              )}
            </ul>
            {socials.length > 0 && (
              <ul className="mt-6 flex flex-wrap gap-2.5" aria-label="Follow ToyTale">
                {socials.map((s) => (
                  <li key={s.id}>
                    <a href={s.url ?? undefined} target="_blank" rel="noopener noreferrer" className="inline-flex rounded-full bg-bone/10 px-4 py-2 font-display text-sm font-bold transition-colors hover:bg-bone hover:text-ink">
                      {s.label}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="grid grid-cols-2 gap-x-8 gap-y-12 sm:grid-cols-4">
            <LinkColumn title="Shop" links={SHOP_LINKS} />
            <nav aria-label="Categories">
              <h3 className="eyebrow text-mustard">Categories</h3>
              <ul className="mt-6 space-y-3.5">
                {TOP_CATEGORIES.map((c) => (
                  <li key={c.id}>
                    <TLink href={`/category/${c.id}`} className="font-display text-[1rem] font-semibold text-bone/80 underline-offset-4 transition-colors hover:text-mustard hover:underline">
                      {c.name}
                    </TLink>
                  </li>
                ))}
              </ul>
            </nav>
            <LinkColumn title="Customer care" links={CARE_LINKS} />
            <LinkColumn title="Company" links={COMPANY_LINKS} />
          </div>
        </div>

        {story && <FooterWordmark />}

        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4 border-t border-bone/12 pt-6">
          <ul className="flex flex-wrap items-center gap-2" aria-label="Payment methods">
            <li className="rounded-full bg-bone/10 px-3.5 py-1.5 text-xs font-bold">Cash on delivery</li>
            <li className="rounded-full bg-bone/10 px-3.5 py-1.5 text-xs font-bold">Bank transfer</li>
            <li className="rounded-full bg-bone/10 px-3.5 py-1.5 text-xs font-bold">All prices in PKR</li>
          </ul>
          <ul className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-bone/65">
            <li>
              <TLink href="/privacy" className="hover:text-mustard">Privacy policy</TLink>
            </li>
            <li>
              <TLink href="/terms" className="hover:text-mustard">Terms &amp; conditions</TLink>
            </li>
            <li>
              <TLink href="/returns" className="hover:text-mustard">Returns</TLink>
            </li>
          </ul>
        </div>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-x-8 gap-y-2 text-sm text-bone/50">
          <p>
            © <span suppressHydrationWarning>{new Date().getFullYear()}</span> ToyTale. All rights reserved.
          </p>
          <p>{live ? "Prices in Pakistani rupees. Pay by cash on delivery or bank transfer." : "Demo storefront: products, prices, reviews and orders are sample data kept in your browser. Nothing is charged."}</p>
        </div>
      </div>
    </footer>
  );
}
