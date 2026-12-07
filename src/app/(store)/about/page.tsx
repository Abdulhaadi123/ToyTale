import type { Metadata } from "next";
import Image from "next/image";
import { ArrowRight, Brush, GraduationCap, Play, Sparkles, Sprout } from "lucide-react";
import { AGE_CHAPTERS, TOY_CATALOG } from "@/data/toys";
import { ABOUT_CHAPTERS } from "@/data/about";
import { HONESTY_NOTE, PRINCIPLES } from "@/data/brand";
import { AGE_BANDS, BRANDS, CATEGORIES, PAL, PRODUCTS, productsInCategory, productsInCollection, type ProductSummary } from "@/data/catalog";
import { BRAND } from "@/data/brand";
import { sortProducts } from "@/lib/commerce/filters";
import { getSiteUrl } from "@/lib/site";
import { SHAPE_CLASS } from "@/lib/shapes";
import { cn } from "@/lib/cn";
import type { ArtKind, Palette } from "@/components/product/art/kinds";
import { ProductArt } from "@/components/product/art";
import { ProductCard } from "@/components/product/ProductCard";
import { AboutChapter } from "@/components/about/AboutChapter";
import { AboutHero } from "@/components/about/AboutHero";
import { PlayStoryButton, StoryModeProvider } from "@/components/about/StoryModeProvider";
import { StoryRail } from "@/components/story/StoryRail";
import { TLink } from "@/components/shell/Transition";
import { HandNote } from "@/components/ui/HandNote";

export const metadata: Metadata = {
  title: "About ToyTale · Our story",
  description:
    "ToyTale is an online toy store built on one idea: a toy is an opening line, and the child writes the rest. Read the story in chapters, or play it in story mode.",
  alternates: { canonical: "/about" },
};

const N = ABOUT_CHAPTERS.length;
const COLLECTION_FOR: Record<string, string> = { "0-3": "the-littles", "3-8": "the-builders", "8+": "the-inventors" };

const PILLARS = [
  {
    icon: Sparkles,
    title: "Imagination",
    text: "An open-ended toy leaves room for a child's own ideas. The same set of arches can be a bridge, a bed for a bear or the moon, and nobody has to press a button to begin.",
    href: "/category/pretend-play",
    cta: "Shop pretend play",
    tint: "#f5dc9a",
  },
  {
    icon: GraduationCap,
    title: "Learning",
    text: "We look for toys that turn big ideas such as counting, cause and effect or how a circuit works into something a child can hold, test and try again.",
    href: "/category/educational-toys",
    cta: "Shop educational toys",
    tint: "#cfe0ee",
  },
  {
    icon: Brush,
    title: "Creativity",
    text: "Paint, clay, music and building all say the same thing: make something that was not there before. We choose tools simple enough to start and rich enough to keep going.",
    href: "/category/creative-art-toys",
    cta: "Shop creative toys",
    tint: "#f1c1b0",
  },
  {
    icon: Sprout,
    title: "Childhood development",
    text: "Play is how children practise grasping, balancing, sharing and talking. We describe what a toy makes room for, such as fine motor skills or problem solving, and we never promise outcomes.",
    href: "/category/learning-development",
    cta: "Shop development toys",
    tint: "#bcd3c2",
  },
] as const;

function Tag({ n, children, light }: { n: number; children: React.ReactNode; light?: boolean }) {
  return (
    <p className={cn("eyebrow flex items-center gap-3", light ? "text-bone/80" : "text-ink/85")} data-reveal>
      <span className={cn("grid h-8 min-w-8 place-items-center rounded-full px-2 font-display text-[0.8rem] font-extrabold tracking-normal", light ? "bg-mustard text-ink" : "bg-ink text-bone")}>{String(n).padStart(2, "0")}</span>
      {children}
    </p>
  );
}

/** A paper circle with one big illustration on it, bobbing gently, with a scribbled note. */
function ArtStage({ art, palette, note, noteClass }: { art: ArtKind; palette: Palette; note?: string; noteClass?: string }) {
  return (
    <div className="relative mx-auto w-full max-w-[32rem]" data-reveal="scale">
      <div aria-hidden="true" className="absolute inset-[4%] rounded-full bg-bone/60 shadow-paper" />
      <div className="relative aspect-square p-[13%]" style={{ animation: "bob 9s ease-in-out infinite" }}>
        <ProductArt art={art} palette={palette} />
      </div>
      {note && (
        <HandNote arrow="down-left" className={cn("absolute text-clay-deep", noteClass ?? "-right-2 top-2 sm:right-0")}>
          {note}
        </HandNote>
      )}
    </div>
  );
}

/** Connects the chapter to the shop: a few real toys that belong to the idea. */
function ShopStrip({ eyebrow, title, href, cta, products, dark }: { eyebrow: string; title: string; href: string; cta: string; products: ProductSummary[]; dark?: boolean }) {
  const list = products.slice(0, 4);
  return (
    <div className="page-container pb-[var(--section-y)]">
      <div className={cn("flex flex-wrap items-end justify-between gap-x-8 gap-y-3 border-t pt-10", dark ? "border-bone/20" : "border-ink/15")}>
        <div>
          <p className={cn("eyebrow", dark ? "text-bone/80" : "text-ink/85")}>{eyebrow}</p>
          <h3 className="display-sm mt-2" style={{ ["--fs" as string]: "clamp(1.4rem, 2.2vw, 1.9rem)" }}>{title}</h3>
        </div>
        <TLink href={href} className="group inline-flex items-center gap-2 font-display font-bold underline-offset-4 hover:underline">
          {cta} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
        </TLink>
      </div>
      <ul className="mt-9 grid grid-cols-2 gap-x-4 gap-y-12 lg:grid-cols-4 lg:gap-x-6">
        {list.map((p) => (
          <li key={p.id} className="min-w-0">
            <ProductCard product={p} list={list.map((x) => x.id)} />
          </li>
        ))}
      </ul>
    </div>
  );
}

const popular = (list: ProductSummary[]) => sortProducts(list.filter((p) => p.stock > 0), "popular");

export default function AboutPage() {
  const site = getSiteUrl();
  const woodenToys = popular(productsInCategory("wooden-toys"));
  const screenFree = productsInCollection("screen-free-weekend").filter((p) => p.stock > 0);
  const together = popular([...productsInCategory("board-games"), ...productsInCategory("pretend-play")]);
  const facts = [
    { n: PRODUCTS.length, label: "toys on the shelf" },
    { n: CATEGORIES.length, label: "categories" },
    { n: AGE_BANDS.length, label: "age stages, 0 to 14+" },
    { n: BRANDS.length, label: "brands" },
  ];
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    name: "About ToyTale",
    url: `${site}/about`,
    description: BRAND.description,
    isPartOf: { "@type": "WebSite", name: BRAND.name, url: site },
  };

  return (
    <StoryModeProvider>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <StoryRail chapters={ABOUT_CHAPTERS} label="About chapters" hideUntilActive />
      <AboutHero />

      {/* ============================================================ 01 · the idea */}
      <AboutChapter n={1} total={N} label={ABOUT_CHAPTERS[0]} color="#f5dc9a">
        <div className="page-container grid items-center gap-14 pt-[var(--section-y)] lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-24" style={{ paddingBottom: "var(--section-y-sm)" }}>
          <div>
            <Tag n={1}>The idea</Tag>
            <h2 className="display-xl mt-6 max-w-[11ch]" data-reveal="lines">
              A toy is an opening line.
            </h2>
            <p className="story-voice mt-8 max-w-[34ch] text-[clamp(1.5rem,2.4vw,2.2rem)] leading-snug text-ink-soft" data-reveal>
              It starts a sentence and trusts the child to finish it.
            </p>
            <p className="body-lg mt-6 max-w-[50ch] text-ink/80" data-reveal>
              A good toy does not tell the whole story. The same five arches are a bridge on Monday, a bed for a bear on Tuesday and the moon by Friday. We build our shelf around toys that leave that kind of room, so play can keep finding new jobs long after the box is open.
            </p>
            <blockquote className="mt-10 max-w-[30ch] border-l-4 border-clay pl-6 font-display text-[clamp(1.3rem,2vw,1.7rem)] font-bold leading-snug" data-reveal>
              The toy is the first line. The child writes the rest.
            </blockquote>
          </div>
          <ArtStage art="rings" palette={PAL.sunrise} note="a bridge, then a bed, then the moon" />
        </div>
        <ShopStrip eyebrow="Toys with room to grow" title="Open-ended favourites" href="/category/wooden-toys" cta="Shop wooden toys" products={woodenToys} />
      </AboutChapter>

      {/* ============================================================ 02 · the floor */}
      <AboutChapter n={2} total={N} label={ABOUT_CHAPTERS[1]} color="#cfe0ee">
        <div className="page-container grid items-center gap-14 pt-[var(--section-y)] lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-24" style={{ paddingBottom: "var(--section-y-sm)" }}>
          <div className="order-last lg:order-first">
            <ArtStage art="train" palette={PAL.ocean} note="all aboard the rug" noteClass="-left-2 top-0 sm:left-0" />
          </div>
          <div>
            <Tag n={2}>The floor</Tag>
            <h2 className="display-xl mt-6 max-w-[11ch]" data-reveal="lines">
              The floor is the page.
            </h2>
            <p className="story-voice mt-8 max-w-[34ch] text-[clamp(1.5rem,2.4vw,2.2rem)] leading-snug text-ink-soft" data-reveal>
              The rug is a launchpad. The sofa is the moon.
            </p>
            <p className="body-lg mt-6 max-w-[50ch] text-ink/80" data-reveal>
              Most of what we sell works with hands, not screens. When a toy does need batteries for a motor or a light, we say so on its page, and none of them do the playing for the child. The best afternoons are the ones where a rainy day becomes an expedition.
            </p>
            <ul className="mt-8 flex flex-wrap gap-3" data-reveal>
              {["Hands-on", "Screen-free first", "Batteries always listed"].map((t) => (
                <li key={t} className="rounded-full bg-bone/80 px-5 py-2.5 font-display text-sm font-bold shadow-paper">
                  {t}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <ShopStrip eyebrow="A weekend away from the screen" title="Screen-free picks" href="/collections/screen-free-weekend" cta="Shop the collection" products={screenFree} />
      </AboutChapter>

      {/* ============================================================ 03 · together */}
      <AboutChapter n={3} total={N} label={ABOUT_CHAPTERS[2]} color="#bcd3c2">
        <div className="page-container grid items-center gap-14 pt-[var(--section-y)] lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-24" style={{ paddingBottom: "var(--section-y-sm)" }}>
          <div>
            <Tag n={3}>Together</Tag>
            <h2 className="display-xl mt-6 max-w-[11ch]" data-reveal="lines">
              The grown-up gets a turn.
            </h2>
            <p className="story-voice mt-8 max-w-[34ch] text-[clamp(1.5rem,2.4vw,2.2rem)] leading-snug text-ink-soft" data-reveal>
              The best play happens side by side.
            </p>
            <p className="body-lg mt-6 max-w-[50ch] text-ink/80" data-reveal>
              So we look for toys with room for two: a board game whose rules a six-year-old can teach you, a play kitchen with a second pair of hands, a set big enough to share. If a toy makes a grown-up want to sit down and have a go, it has earned its place on the shelf.
            </p>
          </div>
          <ArtStage art="boardgame" palette={PAL.mint} note="your move" noteClass="-right-2 top-2 sm:right-0" />
        </div>
        <ShopStrip eyebrow="Room for two" title="Games and pretend play" href="/category/board-games" cta="Shop board games" products={together} />
      </AboutChapter>

      {/* ============================================================ 04 · what a toy makes room for */}
      <AboutChapter n={4} total={N} label={ABOUT_CHAPTERS[3]} color="#ebdfc4" className="section-y">
        <div className="page-container">
          <Tag n={4}>What a toy makes room for</Tag>
          <h2 className="display-xl mt-6 max-w-[15ch]" data-reveal="lines">
            Four things a good toy makes room for.
          </h2>
          <p className="body-lg mt-6 max-w-[56ch] text-ink/75" data-reveal>
            We do not promise what a child will learn. We describe what a toy makes room for, and leave the rest to the child.
          </p>
          <ul className="mt-14 grid gap-5 sm:grid-cols-2 lg:gap-6" data-reveal="stagger">
            {PILLARS.map(({ icon: Icon, title, text, href, cta, tint }) => (
              <li key={title} className="flex flex-col rounded-[2.2rem] p-8 shadow-paper ring-1 ring-ink/5 sm:p-10" style={{ backgroundColor: tint }}>
                <span className="grid h-14 w-14 place-items-center rounded-full bg-bone shadow-paper">
                  <Icon className="h-7 w-7 text-clay" />
                </span>
                <h3 className="display-md mt-7">{title}</h3>
                <p className="mt-4 flex-1 text-[1.02rem] leading-relaxed text-ink/80">{text}</p>
                <TLink href={href} className="group mt-7 inline-flex items-center gap-2 font-display font-bold underline-offset-4 hover:underline">
                  {cta} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </TLink>
              </li>
            ))}
          </ul>
        </div>
      </AboutChapter>

      {/* ============================================================ 05 · three chapters of childhood */}
      <AboutChapter n={5} total={N} label={ABOUT_CHAPTERS[4]} color="#fbf7ee" className="section-y">
        <div className="page-container">
          <Tag n={5}>Three chapters of childhood</Tag>
          <h2 className="display-xl mt-6 max-w-[13ch]" data-reveal="lines">
            The shelf grows up with them.
          </h2>
          <p className="body-lg mt-6 max-w-[56ch] text-ink/75" data-reveal>
            Our collections follow a child from first grasp to first circuit. Each one has a few characters who live in the toys, and a storybook where you can meet them.
          </p>
          <div className="mt-14 space-y-6 lg:space-y-8">
            {AGE_CHAPTERS.map((c) => {
              const members = TOY_CATALOG.filter((t) => t.ageGroup === c.id);
              return (
                <div key={c.id} className="grid gap-10 rounded-[3rem] p-8 shadow-lift sm:p-12 lg:grid-cols-[1.2fr_1fr] lg:gap-14" style={{ backgroundColor: c.tintHex }} data-reveal>
                  <div className="flex flex-col justify-between gap-8">
                    <div>
                      <p className="eyebrow text-ink/85">
                        Chapter {c.number} · {c.kicker}
                      </p>
                      <h3 className="display-xl mt-3" style={{ fontSize: "clamp(2.6rem, 6vw, 5.4rem)" }}>
                        {c.collection}
                      </h3>
                      <p className="story-voice mt-3 text-[1.8rem] leading-tight">{c.title}</p>
                    </div>
                    <div>
                      <p className="max-w-lg text-[1.1rem] leading-relaxed text-ink/80">{c.description}</p>
                      <TLink href={`/collections/${COLLECTION_FOR[c.id]}`} className="group mt-6 inline-flex h-12 items-center gap-2 rounded-full bg-ink px-6 font-display font-bold text-bone transition-transform hover:scale-105">
                        Shop {c.collection} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                      </TLink>
                    </div>
                  </div>
                  <ul className="flex flex-wrap content-center items-center justify-start gap-5 lg:justify-end">
                    {members.map((t) => (
                      <li key={t.id}>
                        <TLink href={`/product/${t.slug}`} className="group block w-40 text-center">
                          <span className={`relative mx-auto block aspect-square w-36 overflow-hidden border-[5px] border-bone shadow-lift transition-transform duration-500 ease-spring group-hover:-translate-y-1 group-hover:rotate-2 ${SHAPE_CLASS[t.shape]}`} style={{ backgroundColor: t.tintHex }}>
                            <Image src={t.image} alt="" fill sizes="150px" className="object-cover mix-blend-multiply" />
                          </span>
                          <span className="mt-3 block font-display text-xl font-extrabold">{t.character.name}</span>
                          <span className="story-voice block text-lg leading-tight text-ink/85">{t.character.role}</span>
                        </TLink>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
          <div className="mt-10 flex flex-wrap gap-3.5" data-reveal>
            <TLink href="/characters" className="inline-flex h-12 items-center gap-2 rounded-full bg-ink px-6 font-display font-bold text-bone transition-transform hover:scale-105">
              Meet the whole cast
            </TLink>
            <TLink href="/story" className="inline-flex h-12 items-center gap-2 rounded-full px-6 font-display font-bold ring-2 ring-ink/25 transition-colors hover:bg-ink hover:text-bone hover:ring-ink">
              Open the storybook
            </TLink>
          </div>
        </div>
      </AboutChapter>

      {/* ============================================================ 06 · how we choose */}
      <AboutChapter n={6} total={N} label={ABOUT_CHAPTERS[5]} color="#1b2742" className="section-y text-bone">
        <div className="page-container grid gap-14 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-24">
          <div className="lg:sticky lg:top-[calc(var(--chrome-offset)+1rem)] lg:self-start">
            <Tag n={6} light>
              How we choose
            </Tag>
            <h2 className="display-xl mt-6 max-w-[14ch]" data-reveal="lines">
              Four questions every toy has to answer.
            </h2>
            <p className="story-voice mt-8 max-w-[30ch] text-[clamp(1.4rem,2.1vw,1.9rem)] leading-snug text-sky" data-reveal>
              A toy earns its place on the shelf by passing these.
            </p>
          </div>
          <ol className="divide-y divide-bone/15 border-y border-bone/15">
            {PRINCIPLES.map((p) => (
              <li key={p.n} className="grid gap-4 py-9 sm:grid-cols-[5rem_1fr]" data-reveal>
                <span className="font-display text-[2.6rem] font-extrabold leading-none text-mustard">{p.n}</span>
                <div>
                  <h3 className="font-display text-[1.45rem] font-extrabold leading-snug">{p.title}</h3>
                  <p className="mt-3 max-w-[52ch] text-[1.05rem] leading-relaxed text-bone/75">{p.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </AboutChapter>

      {/* ============================================================ 07 · a promise */}
      <AboutChapter n={7} total={N} label={ABOUT_CHAPTERS[6]} color="#f1c1b0" className="section-y">
        <div className="page-container">
          <Tag n={7}>A promise about promises</Tag>
          <h2 className="display-xl mt-6 max-w-[12ch]" data-reveal="lines">
            No badge we can&rsquo;t back up.
          </h2>
          <p className="story-voice mt-8 max-w-[38ch] text-[clamp(1.5rem,2.4vw,2.2rem)] leading-snug text-ink/80" data-reveal>
            {HONESTY_NOTE}
          </p>
          <dl className="mt-14 grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4" data-reveal="stagger">
            {facts.map((f) => (
              <div key={f.label} className="rounded-[2rem] bg-bone/80 p-6 shadow-paper sm:p-8">
                <dt className="order-last mt-2 text-[0.95rem] text-ink-soft">{f.label}</dt>
                <dd className="font-display text-[clamp(2.4rem,4.4vw,3.8rem)] font-extrabold leading-none tracking-tight">{f.n}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-sm text-ink-soft">What is on the shelf today, counted from the catalogue.</p>

          <div className="mt-16 overflow-hidden rounded-[3rem] bg-ink p-9 text-bone sm:p-14" data-reveal>
            <p className="eyebrow text-mustard">Ready to play?</p>
            <h3 className="display-lg mt-4 max-w-[14ch]" style={{ ["--fs" as string]: "clamp(2rem, 4vw, 3.4rem)" }}>
              Find the first line for someone you love.
            </h3>
            <div className="mt-9 flex flex-wrap gap-3.5">
              <TLink href="/shop" className="inline-flex h-14 items-center gap-2.5 rounded-full bg-mustard px-8 font-display font-bold text-ink transition-transform hover:scale-105">
                Shop the toys <ArrowRight className="h-5 w-5" />
              </TLink>
              <PlayStoryButton className="inline-flex h-14 items-center gap-2.5 rounded-full px-8 font-display font-bold ring-2 ring-bone/35 transition-colors hover:bg-bone hover:text-ink">
                <Play className="h-4 w-4 fill-current" /> Play story mode
              </PlayStoryButton>
              <TLink href="/contact" className="inline-flex h-14 items-center rounded-full px-8 font-display font-bold ring-2 ring-bone/35 transition-colors hover:bg-bone hover:text-ink">
                Ask us something
              </TLink>
            </div>
          </div>
        </div>
      </AboutChapter>
    </StoryModeProvider>
  );
}
