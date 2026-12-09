import { ResearchResultsPage } from "@/components/ResearchResultsPage";
import { ResearchWorkspace } from "@/components/ResearchWorkspace";
import type { SectionSlug } from "@/lib/sections";

export function SectionPage({ view }: { view: SectionSlug }) {
  if (view === "research-results") return <ResearchResultsPage />;
  return <ResearchWorkspace view={view} />;
}
