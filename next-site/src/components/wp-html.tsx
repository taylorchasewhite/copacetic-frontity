import parse, {
  Element,
  HTMLReactParserOptions,
  Text,
  domToReact,
} from "html-react-parser";
import Link from "next/link";
import Image from "next/image";
import { localizeWpLink, normalizeWpAssetUrl } from "@/lib/links";
import { isAllowedImageHost } from "@/lib/images";
import {
  BLOCKED_HTML_TAGS,
  isSafeHref,
  stripUnsafeUrlAttributes,
} from "@/lib/sanitize-html";
import { WpPostScript } from "@/components/wp-post-script";

function extractRawText(node: Element): string {
  const parts: string[] = [];
  for (const child of node.children ?? []) {
    if (child instanceof Text) {
      parts.push(child.data);
    } else if (child instanceof Element) {
      // Legacy wpautop occasionally wraps lines inside <script> with <br />
      if (child.name.toLowerCase() === "br") {
        parts.push("\n");
      } else {
        parts.push(extractRawText(child));
      }
    }
  }
  return parts.join("");
}

const options: HTMLReactParserOptions = {
  replace: (node) => {
    if (!(node instanceof Element)) return undefined;

    const tag = node.name.toLowerCase();
    if (BLOCKED_HTML_TAGS.has(tag)) {
      return <></>;
    }

    stripUnsafeUrlAttributes(node.attribs);

    if (tag === "style") {
      const css = extractRawText(node);
      if (!css.trim()) return <></>;
      return <style dangerouslySetInnerHTML={{ __html: css }} />;
    }

    if (tag === "script") {
      const rawSrc = node.attribs?.src;
      const src = rawSrc ? normalizeWpAssetUrl(rawSrc) : undefined;
      if (src && !isSafeHref(src)) return <></>;
      const code = src ? undefined : extractRawText(node);
      return (
        <WpPostScript
          src={src}
          type={node.attribs?.type}
          code={code}
          async={node.attribs ? "async" in node.attribs : false}
          defer={node.attribs ? "defer" in node.attribs : false}
          charSet={node.attribs?.charset}
        />
      );
    }

    if (tag === "iframe" && node.attribs?.src) {
      const normalized = normalizeWpAssetUrl(node.attribs.src);
      if (!isSafeHref(normalized)) {
        return <></>;
      }
      node.attribs.src = normalized;
      // Drop inline onload handlers (React rejects string event handlers)
      for (const k of Object.keys(node.attribs)) {
        if (k.toLowerCase().startsWith("on")) {
          delete node.attribs[k];
        }
      }
      return undefined;
    }

    if (tag === "object" && node.attribs?.data) {
      const normalized = normalizeWpAssetUrl(node.attribs.data);
      if (!isSafeHref(normalized)) {
        return <></>;
      }
      node.attribs.data = normalized;
      return undefined;
    }

    // React throws if string on* attributes (like onclick="...") reach JSX props
    if (node.attribs) {
      for (const k of Object.keys(node.attribs)) {
        if (k.toLowerCase().startsWith("on")) {
          delete node.attribs[k];
        }
      }
    }

    if (tag === "a" && node.attribs?.href) {
      const href = localizeWpLink(node.attribs.href);
      if (!isSafeHref(href)) {
        return <>{domToReact(node.children as never, options)}</>;
      }
      const isInternal = href.startsWith("/") && !href.startsWith("//");
      if (isInternal) {
        return (
          <Link href={href} className={node.attribs.class}>
            {domToReact(node.children as never, options)}
          </Link>
        );
      }
      node.attribs.href = href;
      return undefined;
    }

    if (tag === "img" && node.attribs?.src) {
      const { alt = "", width, height } = node.attribs;
      const src = normalizeWpAssetUrl(node.attribs.src);
      if (!isSafeHref(src)) {
        return <></>;
      }

      if (!isAllowedImageHost(src)) {
        // eslint-disable-next-line @next/next/no-img-element
        return (
          <img
            src={src}
            alt={alt}
            width={width}
            height={height}
            className={node.attribs.class}
            loading="lazy"
            decoding="async"
          />
        );
      }

      const w = Number(width) || 1200;
      const h = Number(height) || 800;
      return (
        <Image
          src={src}
          alt={alt}
          width={w}
          height={h}
          className={node.attribs.class}
          sizes="(max-width: 768px) 100vw, 800px"
        />
      );
    }

    return undefined;
  },
};

export function WpHtml({ html }: { html: string }) {
  return <>{parse(html, options)}</>;
}
