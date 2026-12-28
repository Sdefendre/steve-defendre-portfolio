export interface AboutProofPoint {
  label: string;
  value: string;
}

export type AboutPrincipleTitle =
  | "Start with the outcome"
  | "Ship the next usable version"
  | "Own it after launch";

export interface AboutPrinciple {
  title: AboutPrincipleTitle;
  description: string;
}

export interface AboutCapability {
  name: string;
  description: string;
  skills: readonly string[];
}

export interface AboutFacts {
  name: string;
  headline: string;
  summary: string;
  studioName: string;
  studioUrl: string;
  proofPoints: readonly AboutProofPoint[];
  principles: readonly AboutPrinciple[];
  capabilities: readonly AboutCapability[];
}

// Facts already shown on /about. get-about must not invent biography.
export const aboutFacts: AboutFacts = {
  name: "Steve Defendre",
  headline: "Software engineer and AI researcher",
  summary:
    "I’m Steve Defendre, an Army veteran and founder of Defendre Solutions. I build Mac and visionOS apps and study how neural networks decide when to stop computing.",
  studioName: "Defendre Solutions",
  studioUrl: "https://defendresolutions.com",
  proofPoints: [
    {
      label: "Studio",
      value: "Founder of Defendre Solutions",
    },
    {
      label: "What I ship",
      value: "Mac apps, visionOS demos, and developer tools",
    },
    {
      label: "Based in",
      value: "Fall River, MA",
    },
  ],
  principles: [
    {
      title: "Start with the outcome",
      description:
        "I begin with the job the software has to do, who uses it, and which decision it should make easier.",
    },
    {
      title: "Ship the next usable version",
      description:
        "I start with one complete task, like dictating a note into the app you already have open. Then I watch where people get stuck.",
    },
    {
      title: "Own it after launch",
      description:
        "I maintain the software after launch and use bug reports to decide what needs work next.",
    },
  ],
  capabilities: [
    {
      name: "Mac and visionOS",
      description: "Audio editing, voice control, and 3D scenes on Apple hardware.",
      skills: ["Swift", "SwiftUI", "RealityKit", "Accessibility"],
    },
    {
      name: "AI research",
      description: "Experiments on adaptive computation and small diffusion models.",
      skills: ["MLX", "PyTorch", "Whisper"],
    },
    {
      name: "Interface",
      description: "React and Next.js UIs where the next click is obvious.",
      skills: ["React", "Next.js", "Tailwind CSS"],
    },
    {
      name: "Systems",
      description: "TypeScript backends and APIs that match how the work runs.",
      skills: ["TypeScript", "Node.js", "REST APIs", "GraphQL"],
    },
    {
      name: "Delivery",
      description: "Git, Docker, and AWS so a release still ships after the first launch.",
      skills: ["Git", "Docker", "AWS"],
    },
    {
      name: "Infrastructure",
      description: "PostgreSQL and Python when the data and jobs have to last.",
      skills: ["PostgreSQL", "Python"],
    },
  ],
};
