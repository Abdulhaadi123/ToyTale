import type { Metadata } from "next";
import { Shell } from "@/components/shell/Shell";
import { TLink } from "@/components/shell/Transition";
import { ShapeGlyph } from "@/components/ui/Shapes";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <Shell>
    <div className="relative grid min-h-[70svh] place-items-center overflow-hidden bg-paper px-5 py-32 text-center">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <ShapeGlyph kind="arch" className="absolute left-[8%] top-[22%] h-24 w-24 -rotate-12 text-clay" />
        <ShapeGlyph kind="circle" className="absolute right-[12%] top-[30%] h-16 w-16 text-mustard" />
        <ShapeGlyph kind="square" className="absolute bottom-[22%] left-[16%] h-14 w-14 rotate-12 text-sage" />
        <ShapeGlyph kind="triangle" className="absolute bottom-[26%] right-[14%] h-20 w-20 -rotate-6 text-sky-deep" />
        <ShapeGlyph kind="star" className="absolute left-[46%] top-[12%] h-10 w-10 text-mustard" />
      </div>
      <div className="relative">
        <p className="eyebrow text-clay-deep">Error 404 · page not found</p>
        <h1 className="display-xxl mt-4">Lost the plot.</h1>
        <p className="story-voice mx-auto mt-6 max-w-lg text-[clamp(1.6rem,2.6vw,2.2rem)] leading-snug">
          That page wandered off the floor and hasn&rsquo;t come back. Happens to the best toys.
        </p>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
          <TLink href="/shop" className="inline-flex h-14 items-center rounded-full bg-clay px-8 font-display text-base font-bold text-bone shadow-[0_6px_0_0_var(--color-clay-deep)] transition-all duration-200 hover:translate-y-[3px] hover:shadow-[0_3px_0_0_var(--color-clay-deep)]">
            Back to the shop
          </TLink>
          <TLink href="/" className="inline-flex h-14 items-center rounded-full px-8 font-display text-base font-bold ring-2 ring-ink/25 transition-colors hover:bg-ink hover:text-bone hover:ring-ink">
            Go home
          </TLink>
        </div>
      </div>
    </div>
    </Shell>
  );
}
