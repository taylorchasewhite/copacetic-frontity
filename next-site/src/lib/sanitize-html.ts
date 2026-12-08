/**
 * Security helpers for sanitizing WordPress REST HTML before rendering on taylorchasewhite.com.
 * Because taylorchasewhite.com shares an origin with /finances and /spend, untrusted HTML from
 * legacy WordPress (old.taylorchasewhite.com) must never execute scripts on this origin.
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

export const BLOCKED_HTML_TAGS = new Set([
  "script",
  "style",
  "object",
  "embed",
  "applet",
  "form",
  "input",
  "button",
  "textarea",
  "select",
  "option",
  "meta",
  "link",
  "base",
  "svg",
  "math",
  "template",
  "noscript",
]);

export function isSafeHref(url: string | undefined): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return true;
  if (trimmed.startsWith("#")) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:" || parsed.protocol === "mailto:";
  } catch {
    return false;
  }
}

export function isSafeYoutubeEmbed(url: string | undefined): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url.trim());
    return (
      parsed.protocol === "https:" &&
      (parsed.hostname === "www.youtube.com" ||
        parsed.hostname === "youtube.com" ||
        parsed.hostname === "www.youtube-nocookie.com" ||
        parsed.hostname === "player.vimeo.com") &&
      (parsed.pathname.startsWith("/embed/") || parsed.pathname.startsWith("/video/"))
    );
  } catch {
    return false;
  }
}

export function stripDangerousAttributes(attribs: Record<string, string> | undefined): void {
  if (!attribs) return;
  for (const key of Object.keys(attribs)) {
    const lower = key.toLowerCase();
    if (lower.startsWith("on") || lower === "srcdoc" || lower === "formaction") {
      delete attribs[key];
      continue;
    }
    if ((lower === "href" || lower === "src" || lower === "xlink:href" || lower === "action") && !isSafeHref(attribs[key])) {
      delete attribs[key];
    }
  }
}
