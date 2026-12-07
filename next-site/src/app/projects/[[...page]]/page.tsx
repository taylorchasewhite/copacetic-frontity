import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArchiveView } from "@/components/archive-view";
import { getCategoryBySlug, getPosts } from "@/lib/wp";
import { patternForSeed } from "@/lib/patterns";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Projects",
  description: "Posts about projects I've built and worked on.",
};

interface Props {
  params: Promise<{ page?: string[] }>;
}

function parsePage(pageSeg?: string[]): number | null {
  if (!pageSeg || pageSeg.length === 0) return 1;
  if (pageSeg.length !== 2 || pageSeg[0] !== "page") return null;
  const n = Number(pageSeg[1]);
  if (!Number.isInteger(n) || n < 2) return null;
  return n;
}

export default async function ProjectsPage({ params }: Props) {
  const { page: pageSeg } = await params;
  const page = parsePage(pageSeg);
  if (page === null) notFound();

  const category = await getCategoryBySlug("project");
  const result = category
    ? await getPosts({ category: category.id, page, perPage: 12 })
    : { items: [], total: 0, totalPages: 1, page, perPage: 12 };

  if (page > 1 && page > result.totalPages) notFound();

  return (
    <ArchiveView
      title="Projects"
      subtitle="Things I've built"
      result={result}
      basePath="/projects"
      pattern={patternForSeed("projects")}
    />
  );
}
