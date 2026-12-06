import type { Metadata } from "next";
import { NewsBriefing } from "@/components/news/NewsBriefing";

export const metadata: Metadata = {
  title: "News",
  description: "Daily voice news briefing & curated feed covering AI, logistics & freight, innovation, markets, and geopolitics.",
  alternates: {
    types: {
      "application/rss+xml": [{ url: "/news/rss.xml", title: "Taylor Chase White — Daily News Briefing" }],
    },
  },
};

export default function NewsPage() {
  return <NewsBriefing />;
}
