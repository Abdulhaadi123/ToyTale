import type { ReactNode } from "react";
import Link from "next/link";
import { expandTokens, parseRich, type Inline } from "@/lib/richtext";

function Inlines({ inlines }: { inlines: Inline[] }): ReactNode {
  return inlines.map((n, i) => {
    if (n.kind === "bold") return <strong key={i}>{n.text}</strong>;
    if (n.kind === "text") return n.text;
    if (n.href.startsWith("/") || n.href.startsWith("#")) {
      return (
        <Link key={i} href={n.href}>
          {n.text}
        </Link>
      );
    }
    const external = /^https?:/i.test(n.href);
    return (
      <a key={i} href={n.href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
        {n.text}
      </a>
    );
  });
}

/** Shows text written in the small page format (see src/lib/richtext.ts): paragraphs, bullet lists, bold and links. */
export function RichText({ text, tokens }: { text: string; tokens?: Record<string, string> }) {
  const blocks = parseRich(tokens ? expandTokens(text, tokens) : text);
  return (
    <>
      {blocks.map((b, i) =>
        b.kind === "p" ? (
          <p key={i}>
            <Inlines inlines={b.inlines} />
          </p>
        ) : (
          <ul key={i}>
            {b.items.map((item, j) => (
              <li key={j}>
                <Inlines inlines={item} />
              </li>
            ))}
          </ul>
        )
      )}
    </>
  );
}
