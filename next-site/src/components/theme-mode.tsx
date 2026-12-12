"use client";

import { useEffect, useState } from "react";
import { FaTv, FaPaintBrush } from "react-icons/fa";

export const THEME_STORAGE_KEY = "tcw-site-mode";

/**
 * Inline script injected into <head> so the chosen mode is applied before
 * React hydrates. Avoids a flash of the wrong theme on first paint.
 */
export function ThemeModeScript() {
  const code = `(function(){try{var m=localStorage.getItem('${THEME_STORAGE_KEY}');if(m==='vintage'){document.documentElement.setAttribute('data-mode','vintage');}else{document.documentElement.setAttribute('data-mode','modern');}}catch(e){}})();`;
  return <script dangerouslySetInnerHTML={{ __html: code }} />;
}

type Mode = "modern" | "vintage";

function broadcastModeToIframes(mode: Mode) {
  try {
    const frames = document.querySelectorAll("iframe");
    frames.forEach((frame) => {
      frame.contentWindow?.postMessage({ type: "tcw:theme-mode", mode }, "*");
    });
  } catch {
    /* ignore cross-origin restrictions */
  }
}

/**
 * Header button that toggles the site between the modern UI and a
 * pared-down "vintage" 90s/2000s blog UI. Choice persists in
 * localStorage and syncs with embedded app iframes via postMessage.
 */
export function ThemeModeToggle() {
  const [mode, setMode] = useState<Mode>("modern");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const saved =
      (document.documentElement.getAttribute("data-mode") as Mode | null) ??
      "modern";
    setMode(saved);
    setMounted(true);
    broadcastModeToIframes(saved);

    const onMessage = (event: MessageEvent) => {
      if (event.data?.type === "tcw:request-theme-mode" && event.source) {
        const current =
          (document.documentElement.getAttribute("data-mode") as Mode | null) ??
          "modern";
        (event.source as Window).postMessage(
          { type: "tcw:theme-mode", mode: current },
          "*"
        );
      } else if (
        (event.data?.type === "cincinnati-archive:resize" ||
          event.data?.type === "tcw:embed-resize") &&
        typeof event.data.embedId === "string" &&
        typeof event.data.height === "number" &&
        Number.isFinite(event.data.height)
      ) {
        const frame = document.getElementById(event.data.embedId);
        if (frame instanceof HTMLIFrameElement) {
          const clamped = Math.max(320, Math.min(4800, Math.ceil(event.data.height) + 4));
          frame.style.height = `${clamped}px`;
        }
      }
    };

    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  function toggle() {
    const next: Mode = mode === "modern" ? "vintage" : "modern";
    setMode(next);
    document.documentElement.setAttribute("data-mode", next);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      /* ignore */
    }
    broadcastModeToIframes(next);
  }

  // Modern mode shows a paintbrush icon (era-appropriate); vintage mode
  // shows a plain text link, since icon-only buttons weren't a vintage-web
  // pattern.
  const label =
    mode === "modern" ? "Switch to vintage UI" : "Switch to modern UI";

  if (mode === "vintage") {
    return (
      <button
        type="button"
        onClick={toggle}
        aria-label={label}
        title={label}
        suppressHydrationWarning
        className="inline-flex shrink-0 items-center whitespace-nowrap px-2 py-1 text-sm text-primary-700 underline hover:text-accent-600"
      >
        <span aria-hidden>{mounted ? "modern" : "toggle"}</span>
        <span className="sr-only">{label}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
      suppressHydrationWarning
      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-primary-500 transition-colors hover:bg-primary-50 hover:text-accent-600"
    >
      <FaPaintBrush className="h-4 w-4" aria-hidden />
      <span className="sr-only">{mounted ? label : "Toggle UI mode"}</span>
    </button>
  );
}
