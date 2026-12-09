import parse, {
  Element,
  HTMLReactParserOptions,
  domToReact,
} from "html-react-parser";
import Link from "next/link";
import Image from "next/image";
import { localizeWpLink, normalizeWpAssetUrl } from "@/lib/links";
import { isAllowedImageHost } from "@/lib/images";
import {
  BLOCKED_HTML_TAGS,
  isSafeHref,
  isSafeYoutubeEmbed,
  stripDangerousAttributes,
} from "@/lib/sanitize-html";

const options: HTMLReactParserOptions = {
  replace: (node) => {
    if (!(node instanceof Element)) return undefined;

    const tag = node.name.toLowerCase();
    if (BLOCKED_HTML_TAGS.has(tag)) {
      return <></>;
    }

    if (tag === "iframe") {
      const src = node.attribs?.src;
      if (!isSafeYoutubeEmbed(src)) {
        return <></>;
      }
      return (
        <iframe
          src={src}
          title={node.attribs?.title || "Embedded video"}
          className={node.attribs?.class}
          width={node.attribs?.width}
          height={node.attribs?.height}
          loading="lazy"
          referrerPolicy="no-referrer"
          sandbox="allow-scripts allow-same-origin allow-presentation"
          allowFullScreen
        />
      );
    }

    stripDangerousAttributes(node.attribs);

    if (tag === "a" && node.attribs.href) {
      const href = localizeWpLink(node.attribs.href);
      if (!isSafeHref(href)) {
        return <>{domToReact(node.children as never, options)}</>;
      }
      const isInternal = href.startsWith("/");
      if (isInternal) {
        return (
          <Link href={href} className={node.attribs.class}>
            {domToReact(node.children as never, options)}
          </Link>
        );
      }
    }

    if (tag === "img" && node.attribs.src) {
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
