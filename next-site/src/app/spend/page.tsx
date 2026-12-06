import type { Metadata } from "next";
import { SpendDashboard } from "@/components/spend/SpendDashboard";

export const metadata: Metadata = {
  title: "Spend",
  description: "Personal Cloud & AI Spend Dashboard.",
  robots: { index: false, follow: false },
};

export default function SpendPage() {
  return <SpendDashboard />;
}
