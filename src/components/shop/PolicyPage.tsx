import type { ReactNode } from "react";
import { Info } from "lucide-react";
import { PageIntro } from "./PageIntro";

export interface PolicySection {
  id: string;
  title: string;
  body: ReactNode;
}

/** A readable long-form page (shipping, returns, privacy, terms) with a contents list. */
export function PolicyPage({ title, eyebrow, intro, sections, sample = true, live = false, crumb }: { title: string; eyebrow: string; intro: string; sections: PolicySection[]; sample?: boolean; live?: boolean; crumb: string }) {
  return (
    <>
      <PageIntro eyebrow={eyebrow} title={title} intro={intro} crumbs={[{ label: "Home", href: "/" }, { label: crumb }]} />
      <section className="page-container section-y-sm grid gap-12 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-20">
        <nav aria-label="On this page" className="hidden lg:block">
          <ul className="sticky top-[calc(var(--chrome-offset)+0.75rem)] space-y-2.5 text-[0.95rem] font-semibold">
            {sections.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="text-ink-soft underline-offset-4 hover:text-ink hover:underline">
                  {s.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="min-w-0 max-w-[46rem]">
          {sample && (
            <p className="mb-10 flex gap-3.5 rounded-2xl bg-mustard/30 p-5 text-[0.93rem] leading-relaxed" role="note">
              <Info className="mt-0.5 h-5 w-5 shrink-0" />
              <span>
                <strong>Sample policy.</strong>{" "}
                {live
                  ? "This is standard starting text for an online toy shop, and the shop owner has not confirmed it yet. It should be reviewed and adjusted to the real business."
                  : "This text describes how the demo store is set up so every page is complete. Have it reviewed, and adjusted to your real business, before you take real orders."}
              </span>
            </p>
          )}
          <div className="space-y-12">
            {sections.map((s) => (
              <section key={s.id} id={s.id} className="scroll-mt-40" aria-labelledby={`${s.id}-h`}>
                <h2 id={`${s.id}-h`} className="display-sm">
                  {s.title}
                </h2>
                <div className="mt-4 space-y-4 text-[1.02rem] leading-[1.75] text-ink/85 [&_a]:font-semibold [&_a]:underline [&_a]:underline-offset-4 [&_li]:pl-1 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-6">{s.body}</div>
              </section>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
