// WP returns absolute links pointing at the WP install. Rewrite them so
// internal links stay on this site.

const WP_HOSTS = new Set([
  "old.taylorchasewhite.com",
  "www.old.taylorchasewhite.com",
  "taylorchasewhite.com",
  "www.taylorchasewhite.com",
]);

export function localizeWpLink(link: string): string {
  try {
    const u = new URL(link);
    if (WP_HOSTS.has(u.hostname)) {
      return u.pathname + u.search + u.hash;
    }
    return link;
  } catch {
    return link;
  }
}

/**
 * Rewrites legacy www.old.taylorchasewhite.com (and http://old.) media URLs to
 * the Cloudflare-proxied https://old.taylorchasewhite.com host.
 */
export function normalizeWpAssetUrl(url: string): string {
  try {
    const u = new URL(url);
    if (
      u.hostname === "www.old.taylorchasewhite.com" ||
      (u.hostname === "old.taylorchasewhite.com" && u.protocol === "http:")
    ) {
      u.protocol = "https:";
      u.hostname = "old.taylorchasewhite.com";
      return u.toString();
    }
    return url;
  } catch {
    return url;
  }
}
