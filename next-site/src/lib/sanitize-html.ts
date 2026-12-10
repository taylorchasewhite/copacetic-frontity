/**
 * Security helpers for WordPress REST HTML rendered on taylorchasewhite.com.
 *
 * WordPress (old.taylorchasewhite.com) is single-author and firewalled to US-only traffic
 * via Cloudflare WAF + Bluehost origin-verification header. Titles/categories/excerpts are
 * converted to safe plain text, while post bodies preserve author-authored stylesheets,
 * interactive controls, SVGs, embeds, and post scripts while rejecting dangerous URL schemes
 * and document-hijacking tags (<base>, <meta>, <applet>).
 */

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  ndash: "\u2013",
  mdash: "\u2014",
  lsquo: "\u2018",
  rsquo: "\u2019",
  ldquo: "\u201C",
  rdquo: "\u201D",
  hellip: "\u2026",
  copy: "\u00A9",
};

/**
 * Strips all HTML tags and decodes common HTML entities so WordPress titles,
 * category names, and excerpts render safely as plain React text nodes.
 */
export function wpHtmlToText(html: string): string {
  if (!html) return "";
  const stripped = html
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]*>/g, "");

  return stripped.replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+);/g, (match, code: string) => {
    if (code.startsWith("#x") || code.startsWith("#X")) {
      const cp = Number.parseInt(code.slice(2), 16);
      return Number.isFinite(cp) ? String.fromCodePoint(cp) : match;
    }
    if (code.startsWith("#")) {
      const cp = Number.parseInt(code.slice(1), 10);
      return Number.isFinite(cp) ? String.fromCodePoint(cp) : match;
    }
    return NAMED_ENTITIES[code.toLowerCase()] ?? match;
  });
}

export const BLOCKED_HTML_TAGS = new Set(["base", "meta", "applet"]);

export function isSafeHref(url: string | undefined): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return true;
  if (trimmed.startsWith("#")) return true;
  if (trimmed.startsWith("//")) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:" || parsed.protocol === "mailto:";
  } catch {
    return false;
  }
}

export function stripUnsafeUrlAttributes(attribs: Record<string, string> | undefined): void {
  if (!attribs) return;
  for (const key of Object.keys(attribs)) {
    const lower = key.toLowerCase();
    if (lower === "srcdoc" || lower === "formaction") {
      delete attribs[key];
      continue;
    }
    if ((lower === "href" || lower === "src" || lower === "xlink:href" || lower === "data" || lower === "action") && !isSafeHref(attribs[key])) {
      delete attribs[key];
    }
  }
}
