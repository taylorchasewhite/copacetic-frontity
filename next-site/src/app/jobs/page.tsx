import type { Metadata } from "next";
import { JobsDashboard } from "@/components/jobs/JobsDashboard";

export const metadata: Metadata = {
  title: "Jobs & Automations",
  description: "Scheduled automations and property watchers across taylorchasewhite.com.",
  robots: { index: false, follow: false },
};

export default function JobsPage() {
  return <JobsDashboard />;
}
