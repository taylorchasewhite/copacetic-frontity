"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  FaBook,
  FaChartLine,
  FaClock,
  FaNewspaper,
  FaSignOutAlt,
  FaUserCircle,
  FaArrowRight,
  FaCreditCard,
  FaEnvelopeOpenText,
} from "react-icons/fa";

interface SsoUser {
  authenticated: boolean;
  email: string;
  displayName: string;
  avatarUrl: string | null;
  expiresAt: string;
}

interface AppTile {
  title: string;
  description: string;
  href: string;
  badge: string;
  external?: boolean;
  icon: React.ComponentType<{ className?: string }>;
}

const APP_TILES: AppTile[] = [
  {
    title: "White Family Journal",
    description: "Voice-first family journal, memories, AI assistant, and scheduled family digests.",
    href: "/journal",
    badge: "Private",
    external: true,
    icon: FaBook,
  },
  {
    title: "Cloud & AI Spend",
    description: "Monthly spend tracking across Azure, Cloudflare, OpenAI, Anthropic, and Neon.",
    href: "/finances/spending/cloud",
    badge: "Private",
    external: true,
    icon: FaChartLine,
  },
  {
    title: "Jobs & Automations",
    description: "Federated schedule control across apps and daily 3462 Linwood Ave property alerts.",
    href: "/jobs",
    badge: "Private",
    external: false,
    icon: FaClock,
  },
  {
    title: "Daily News Briefing",
    description: "Personal voice news briefing, podcast RSS feed, and private editorial controls.",
    href: "/news",
    badge: "Public + Admin",
    external: true,
    icon: FaNewspaper,
  },
];

export function DashboardClient() {
  const [user, setUser] = useState<SsoUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/auth/me", { credentials: "include" })
      .then(async (res) => {
        if (!res.ok) return null;
        return (await res.json()) as SsoUser;
      })
      .then((data) => {
        if (active) {
          setUser(data && data.authenticated ? data : null);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) {
          setUser(null);
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="mx-auto max-w-content py-12">
        <div className="animate-pulse space-y-4">
          <div className="h-8 w-48 rounded bg-primary-200/60" />
          <div className="h-4 w-72 rounded bg-primary-200/40" />
          <div className="grid grid-cols-1 gap-4 pt-4 sm:grid-cols-2">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-32 rounded-xl border border-primary-200/70 bg-white/60" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md py-16 text-center">
        <div className="rounded-2xl border border-primary-200 bg-white p-8 shadow-sm">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary-100 text-primary-600">
            <FaUserCircle className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-primary-900">
            Personal Overview
          </h1>
          <p className="mt-2 text-sm text-primary-600">
            Sign in once with Google to access your private apps across taylorchasewhite.com.
          </p>
          <a
            href="/auth/login?returnUrl=%2Fdashboard"
            className="mt-6 inline-flex items-center justify-center gap-2 rounded-lg bg-primary-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent-600"
          >
            Sign in with Google
            <FaArrowRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-content space-y-10 py-6">
      <header className="flex flex-col justify-between gap-4 border-b border-primary-200 pb-6 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3.5">
          {user.avatarUrl ? (
            <img
              src={user.avatarUrl}
              alt={user.displayName}
              className="h-11 w-11 rounded-full border border-primary-200 object-cover"
            />
          ) : (
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-primary-100 text-sm font-semibold text-primary-700">
              {user.displayName.slice(0, 1).toUpperCase()}
            </div>
          )}
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-primary-900">
              Overview
            </h1>
            <p className="text-sm text-primary-500">
              Signed in as {user.displayName} ({user.email})
            </p>
          </div>
        </div>

        <a
          href="/auth/logout?returnUrl=%2F"
          className="inline-flex items-center gap-2 self-start rounded-lg border border-primary-200 bg-white px-3.5 py-2 text-sm font-medium text-primary-700 transition-colors hover:border-primary-300 hover:bg-primary-50 sm:self-auto"
        >
          <FaSignOutAlt className="h-3.5 w-3.5 text-primary-400" />
          Sign out
        </a>
      </header>

      <section aria-labelledby="apps-heading" className="space-y-4">
        <div className="flex items-baseline justify-between">
          <h2 id="apps-heading" className="text-sm font-semibold uppercase tracking-wider text-primary-500">
            Private Apps &amp; Tools
          </h2>
          <span className="text-xs text-primary-400">Single sign-on active</span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {APP_TILES.map((tile) => {
            const Icon = tile.icon;
            const inner = (
              <div className="group flex h-full flex-col justify-between rounded-xl border border-primary-200 bg-white p-5 transition-all hover:border-accent-400 hover:shadow-sm">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-primary-100 text-primary-700 transition-colors group-hover:bg-accent-50 group-hover:text-accent-600">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="rounded-full bg-primary-100 px-2.5 py-0.5 text-xs font-medium text-primary-600">
                      {tile.badge}
                    </span>
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-primary-900 group-hover:text-accent-600">
                    {tile.title}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-primary-600">
                    {tile.description}
                  </p>
                </div>
                <div className="mt-4 flex items-center gap-1.5 text-xs font-medium text-primary-500 group-hover:text-accent-600">
                  <span>Open {tile.href}</span>
                  <FaArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                </div>
              </div>
            );

            return tile.external ? (
              <a key={tile.href} href={tile.href} className="block">
                {inner}
              </a>
            ) : (
              <Link key={tile.href} href={tile.href} className="block">
                {inner}
              </Link>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="widgets-heading" className="space-y-4">
        <div className="flex items-baseline justify-between">
          <h2 id="widgets-heading" className="text-sm font-semibold uppercase tracking-wider text-primary-500">
            At a Glance
          </h2>
          <span className="text-xs text-primary-400">Widgets coming soon</span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-dashed border-primary-300/80 bg-primary-50/40 p-5">
            <div className="flex items-center gap-2 text-sm font-medium text-primary-700">
              <FaEnvelopeOpenText className="h-4 w-4 text-primary-400" />
              Latest Family Journal Digest
            </div>
            <p className="mt-2 text-xs leading-relaxed text-primary-500">
              Planned widget: surface the newest family journal summary and recent memories directly here.
            </p>
          </div>

          <div className="rounded-xl border border-dashed border-primary-300/80 bg-primary-50/40 p-5">
            <div className="flex items-center gap-2 text-sm font-medium text-primary-700">
              <FaCreditCard className="h-4 w-4 text-primary-400" />
              Monthly Spend Snapshot
            </div>
            <p className="mt-2 text-xs leading-relaxed text-primary-500">
              Planned widget: month-to-date cloud/AI spend and household credit card totals (e.g. Chase).
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
