"use client";

import { useEffect, useRef } from "react";

interface WpPostScriptProps {
  src?: string;
  type?: string;
  code?: string;
  async?: boolean;
  defer?: boolean;
  charSet?: string;
}

const EXECUTABLE_TYPES = new Set([
  "",
  "text/javascript",
  "application/javascript",
  "application/x-javascript",
  "text/ecmascript",
  "application/ecmascript",
  "module",
]);

/**
 * Executes a WordPress post <script> after React hydration completes so DOM-enhancing
 * post widgets (such as the Salisbury house explorer) run reliably on both initial SSR
 * loads and client-side Next.js <Link> navigations without hydration mismatches.
 */
export function WpPostScript({
  src,
  type,
  code,
  async: isAsync,
  defer,
  charSet,
}: WpPostScriptProps) {
  const hostRef = useRef<HTMLSpanElement | null>(null);
  const executedRef = useRef(false);

  useEffect(() => {
    const normalizedType = (type ?? "").trim().toLowerCase();
    if (!EXECUTABLE_TYPES.has(normalizedType)) return;
    if (executedRef.current) return;
    executedRef.current = true;

    const host = hostRef.current;
    if (!host) return;

    const script = document.createElement("script");
    if (type) script.type = type;
    if (charSet) script.charset = charSet;
    if (isAsync) script.async = true;
    if (defer) script.defer = true;

    if (src) {
      script.src = src;
    } else if (code) {
      script.textContent = code;
    } else {
      return;
    }

    host.appendChild(script);
    return () => {
      script.remove();
      executedRef.current = false;
    };
  }, [src, type, code, isAsync, defer, charSet]);

  return <span ref={hostRef} hidden />;
}
