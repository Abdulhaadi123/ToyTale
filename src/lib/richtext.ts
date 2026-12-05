/**
 * A small, safe text format for the pages the shop owner writes in the admin (policies, FAQ answers).
 *
 *   A blank line starts a new paragraph.
 *   Lines that start with "- " make a bulleted list.
 *   **bold**  and  [link text](https://example.com)  work inside a line.
 *   {{returnDays}}  and other words in double curly brackets are filled in from the store settings.
 *
 * Nothing here ever produces HTML: the pieces are rendered as React text, so a pasted <script> is just visible text,
 * and links are only accepted when they go to a web address, an email, a phone number or a page on this site.
 */

export type Inline = { kind: "text"; text: string } | { kind: "bold"; text: string } | { kind: "link"; text: string; href: string };
export type Block = { kind: "p"; inlines: Inline[] } | { kind: "ul"; items: Inline[][] };

const TOKEN = /\{\{\s*([a-zA-Z][a-zA-Z0-9]*)\s*\}\}/g;

/** Replaces {{name}} with the value of that setting. A name that does not exist becomes empty, so an old word never shows up as raw text. */
export function expandTokens(text: string, tokens: Record<string, string>): string {
  return text.replace(TOKEN, (_all, name: string) => tokens[name] ?? "");
}

/** The names used in a text, for the editor to warn about one that does not exist. */
export function tokensIn(text: string): string[] {
  return [...new Set([...text.matchAll(TOKEN)].map((m) => m[1]))];
}

/** A link target that is safe to put in a page: a web address, an email, a phone number, or somewhere on this site. */
export function safeHref(href: string): string | null {
  const h = href.trim();
  if (/^(https?:\/\/|mailto:|tel:)/i.test(h)) return h;
  if (/^\/(?!\/)/.test(h) || /^#[\w-]*$/.test(h)) return h;
  return null;
}

const INLINE = /\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;

export function parseInline(text: string): Inline[] {
  const out: Inline[] = [];
  let last = 0;
  for (const m of text.matchAll(INLINE)) {
    if (m.index > last) out.push({ kind: "text", text: text.slice(last, m.index) });
    if (m[1] !== undefined) out.push({ kind: "bold", text: m[1] });
    else {
      const href = safeHref(m[3]);
      out.push(href ? { kind: "link", text: m[2], href } : { kind: "text", text: m[2] });
    }
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ kind: "text", text: text.slice(last) });
  return out;
}

export function parseRich(text: string): Block[] {
  const blocks: Block[] = [];
  let para: string[] = [];
  let list: string[] = [];
  const endPara = () => {
    if (para.length) blocks.push({ kind: "p", inlines: parseInline(para.join(" ")) });
    para = [];
  };
  const endList = () => {
    if (list.length) blocks.push({ kind: "ul", items: list.map(parseInline) });
    list = [];
  };
  for (const raw of text.replace(/\r\n?/g, "\n").split("\n")) {
    const line = raw.trim();
    if (!line) {
      endPara();
      endList();
    } else if (/^[-*](\s|$)/.test(line)) {
      endPara();
      const item = line.replace(/^[-*]\s*/, "");
      if (item) list.push(item); // a bullet that came out empty (an unused placeholder) is dropped
    } else {
      endList();
      para.push(line);
    }
  }
  endPara();
  endList();
  return blocks;
}

/** The text with the formatting marks taken out (for search engines and short summaries). */
export function plainText(text: string): string {
  return parseRich(text)
    .map((b) => (b.kind === "p" ? b.inlines.map((i) => i.text).join("") : b.items.map((it) => it.map((i) => i.text).join("")).join(" ")))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}
