import { Suspense } from "react";
import ProjectExplorer from "@/components/ProjectExplorer";
import { projectCategories, projects } from "@/data/projects";
import { createPageMetadata } from "@/lib/site-metadata";

export const metadata = createPageMetadata({
  title: "Projects | Steve Defendre",
  description:
    "Explore Steve Defendre’s Mac and visionOS apps, AI research, developer tools, 3D maps, and client work.",
  canonical: "/projects",
});

export default function Projects() {
  return (
    <Suspense>
      <ProjectExplorer projects={projects} categories={projectCategories} />
    </Suspense>
  );
}
