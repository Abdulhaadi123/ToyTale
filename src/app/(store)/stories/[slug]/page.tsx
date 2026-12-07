import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { STORIES, storyBySlug, type Block } from "@/data/stories";
import { toyById } from "@/data/toys";
import { SHAPE_CLASS } from "@/lib/shapes";
import { ReadingProgress } from "@/components/pages/ReadingProgress";
import { productOf } from "@/data/catalog";
import { ProductCard } from "@/components/product/ProductCard";
import { ShapeGlyph } from "@/components/ui/Shapes";
import { TLink } from "@/components/shell/Transition";

export const dynamicParams = false;

export function generateStaticParams() {
  return STORIES.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const story = storyBySlug(slug);
  if (!story) return {};
  const toy = toyById(story.toyIds[0]);
  return {
    title: story.title,
    description: story.dek,
    alternates: { canonical: `/stories/${story.slug}` },
    openGraph: {
      title: story.title,
      description: story.dek,
      type: "article",
      images: toy ? [{ url: toy.image, width: 1024, height: 1024 }] : undefined,
    },
  };
}

function renderBlock(b: Block, i: number, accent: string, tint: string) {
  switch (b.type) {
    case "p":
      return (
        <p
          key={i}
          className={`mb-6 text-[1.2rem] leading-[1.75] text-ink/90 ${
            i === 0 ? "first-letter:float-left first-letter:mr-3 first-letter:font-display first-letter:text-[5.4rem] first-letter:font-extrabold first-letter:leading-[0.8]" : ""
          }`}
        >
          {b.text}
        </p>
      );
    case "h2":
      return (
        <h2 key={i} className="display-md mb-4 mt-14" data-reveal>
          {b.text}
        </h2>
      );
    case "list":
      return (
        <ul key={i} className="my-6 space-y-3">
          {b.items.map((item) => (
            <li key={item} className="flex gap-3 text-[1.15rem] leading-relaxed">
              <ShapeGlyph kind="circle" className="mt-[0.55em] shrink-0 text-[0.6em]" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      );
    case "quote":
      return (
        <blockquote
          key={i}
          className="story-voice my-14 border-l-[6px] pl-6 text-[clamp(1.9rem,3.6vw,2.7rem)] leading-tight"
          style={{ borderColor: accent }}
          data-reveal
        >
          {b.text}
        </blockquote>
      );
    case "try":
      return (
        <aside key={i} className="my-12 rounded-[2rem] p-7" style={{ backgroundColor: tint }} data-reveal>
          <p className="eyebrow text-ink/85">{b.title}</p>
          <p className="mt-2 text-[1.15rem] leading-relaxed">{b.text}</p>
        </aside>
      );
  }
}

export default async function StoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const story = storyBySlug(slug);
  if (!story) notFound();

  const idx = STORIES.findIndex((s) => s.slug === story.slug);
  const nextStory = STORIES[(idx + 1) % STORIES.length];
  const toys = story.toyIds.map((id) => toyById(id)).filter((t): t is NonNullable<typeof t> => !!t);
  const hero = toys[0];

  return (
    <article>
      <ReadingProgress color={story.accentHex} />
      <header className="pb-[var(--section-y-sm)] pt-[calc(var(--safe-top)+3rem)]" style={{ backgroundColor: story.tintHex }}>
        <div className="page-container grid items-center gap-12 lg:grid-cols-[1.25fr_0.75fr] lg:gap-16">
          <div>
            <p className="eyebrow text-ink/85" data-reveal>
              <TLink href="/stories" className="underline-offset-4 hover:underline">
                Stories
              </TLink>{" "}
              · No. {story.no} · {story.readMins} min read
            </p>
            <h1 className="display-xl mt-5" style={{ fontSize: "clamp(2.6rem, 6.4vw, 6rem)" }} data-reveal="lines">
              {story.title}
            </h1>
            <p className="story-voice mt-6 max-w-2xl text-[clamp(1.6rem,2.6vw,2.2rem)] leading-snug" data-reveal>
              {story.dek}
            </p>
            <p className="eyebrow mt-6 text-ink/85" data-reveal>
              {story.kicker}
            </p>
          </div>
          {hero && (
            <div
              className={`relative mx-auto aspect-[4/5] w-full max-w-sm overflow-hidden border-[6px] border-bone shadow-lift ${SHAPE_CLASS[story.shape]}`}
              style={{ backgroundColor: hero.tintHex }}
              data-reveal="scale"
            >
              <Image src={hero.image} alt={`${hero.name}, photographed`} fill sizes="(min-width: 1024px) 24rem, 80vw" loading="eager" fetchPriority="high" className="object-cover mix-blend-multiply" />
            </div>
          )}
        </div>
      </header>

      <div className="section-y-sm bg-bone px-[var(--gutter)]">
        <div className="mx-auto max-w-[44rem]">
          {story.blocks.map((b, i) => renderBlock(b, i, story.accentHex, story.tintHex))}
        </div>
      </div>

      <section className="section-y bg-paper">
        <div className="page-container">
          <p className="eyebrow text-ink-soft" data-reveal>
            In this story
          </p>
          <h2 className="display-lg mt-3" data-reveal="lines">
            {toys.length > 1 ? "The toys on the floor." : "The toy on the floor."}
          </h2>
          <div className="mt-12 grid items-start gap-x-10 gap-y-16 sm:grid-cols-2 lg:grid-cols-3">
            {toys.map((t) => (
              <ProductCard key={t.id} product={productOf(t)} />
            ))}
          </div>
        </div>
      </section>

      <section className="section-y bg-ink text-bone">
        <div className="page-container">
          <p className="eyebrow text-mustard">Next story · No. {nextStory.no}</p>
          <TLink href={`/stories/${nextStory.slug}`} className="group mt-4 block" data-cursor="Read">
            <span className="display-lg block max-w-[22ch] transition-transform duration-500 ease-out-expo group-hover:translate-x-3">
              {nextStory.title}
            </span>
            <span className="story-voice mt-4 block max-w-xl text-[1.6rem] leading-snug text-sky">{nextStory.dek}</span>
          </TLink>
        </div>
      </section>
    </article>
  );
}
