// WP returns absolute links pointing at the WP install. Rewrite them so
// internal blog links stay on this site while legacy uploads/demos point at
// the Cloudflare-proxied https://old.taylorchasewhite.com host.

const WP_HOSTS = new Set([
  "old.taylorchasewhite.com",
  "www.old.taylorchasewhite.com",
  "taylorchasewhite.com",
  "www.taylorchasewhite.com",
]);

const WP_STATIC_PREFIXES = [
  "/wp-content/",
  "/wp-includes/",
  "/d3/",
  "/c3/",
  "/pages/",
  "/documents/",
  "/scripts/",
  "/js/",
  "/css/",
  "/csv/",
];

export function isWpStaticAssetPath(pathname: string): boolean {
  const lower = pathname.toLowerCase();
  return WP_STATIC_PREFIXES.some((prefix) => lower.startsWith(prefix));
}

export function localizeWpLink(link: string): string {
  try {
    const u = new URL(link);
    if (WP_HOSTS.has(u.hostname)) {
      if (isWpStaticAssetPath(u.pathname)) {
        u.protocol = "https:";
        u.hostname = "old.taylorchasewhite.com";
        return u.toString();
      }
      return u.pathname + u.search + u.hash;
    }
    return link;
  } catch {
    if (isWpStaticAssetPath(link)) {
      return `https://old.taylorchasewhite.com${link}`;
    }
    return link;
  }
}

/**
 * Rewrites legacy www.old.taylorchasewhite.com, http://old., and Bluehost-hosted
 * root-relative asset/demo paths (/wp-content/, /d3/, /c3/, /js/, /scripts/, etc.)
 * to the Cloudflare-proxied https://old.taylorchasewhite.com host.
 */
export function normalizeWpAssetUrl(url: string): string {
  const trimmed = url.trim();
  if (trimmed.startsWith("//")) {
    return `https:${trimmed}`;
  }
  if (trimmed.startsWith("/") && !trimmed.startsWith("//") && isWpStaticAssetPath(trimmed)) {
    return `https://old.taylorchasewhite.com${trimmed}`;
  }
  try {
    const u = new URL(trimmed);
    if (
      u.hostname === "www.old.taylorchasewhite.com" ||
      (u.hostname === "old.taylorchasewhite.com" && u.protocol === "http:")
    ) {
      u.protocol = "https:";
      u.hostname = "old.taylorchasewhite.com";
      return u.toString();
    }
    return trimmed;
  } catch {
    return trimmed;
  }
}
