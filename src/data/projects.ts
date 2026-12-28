export const projectCategories = ["Product", "Research", "Tools", "Studio", "Client"] as const;

export type ProjectCategory = (typeof projectCategories)[number];
export type ProjectStatus = "Live" | "Prototype";
export type ProjectFilter = "All" | ProjectCategory;

export interface PublicProjectSummary {
  title: string;
  category: ProjectCategory;
  status: ProjectStatus;
  url: string;
  description: string;
}

export interface Project {
  initials: string;
  title: string;
  description: string;
  role: string;
  outcome: string;
  category: ProjectCategory;
  year: number;
  status: ProjectStatus;
  caseStudy: { challenge: string; approach: string; impact: string };
  tags: string[];
  gradient: string;
  url: string;
  image?: string;
  priority?: boolean;
  ctaLabel?: string;
}

// The first six entries mirror the public GitHub pins, in order.
export const projects: Project[] = [
  {
    initials: "CD", title: "Cadence",
    description: "Record and mix audio and MIDI on your Mac. Ask AI Producer to split a track into stems or change the arrangement.",
    role: "Mac app developer",
    outcome: "You can isolate vocals, drums, and bass, then compare your mix with the original recording.",
    category: "Product", year: 2026, status: "Live",
    caseStudy: {
      challenge: "I wanted to remix a recording without moving between a stem splitter and a separate audio editor.",
      approach: "I built stem separation into the timeline alongside a piano roll, mixer, and editable tracks.",
      impact: "Audio stays on the Mac. The original remains in the session so you can undo edits or compare takes.",
    },
    tags: ["Swift", "macOS", "MIDI", "Audio Units"], gradient: "from-slate-800 to-emerald-700",
    url: "https://github.com/Sdefendre/cadence", image: "/project-previews/cadence.webp", ctaLabel: "View on GitHub",
  },
  {
    initials: "TD", title: "Tandem",
    description: "Control your Mac by voice or text. Watch each action, approve sensitive steps, and stop a task at any time.",
    role: "macOS engineer",
    outcome: "A menu bar app shows what the model did and which actions need approval.",
    category: "Product", year: 2026, status: "Live",
    caseStudy: {
      challenge: "A voice command can trigger several actions before you know what happened.",
      approach: "I connected a SwiftUI panel to macOS Accessibility and recorded each action in a visible history.",
      impact: "In a recorded Mac run, Tandem checked which apps were open and reported the result in the panel.",
    },
    tags: ["SwiftUI", "Accessibility", "macOS"], gradient: "from-slate-800 to-emerald-700",
    url: "https://github.com/Sdefendre/tandem", image: "/project-previews/tandem.webp", ctaLabel: "View on GitHub",
  },
  {
    initials: "AI", title: "Apple App Intents Skill",
    description: "Teach coding agents to connect iOS apps to Siri, Shortcuts, and Apple Intelligence.",
    role: "Skill and Swift example author",
    outcome: "Published a working Swift example and tests for app actions, entity queries, and indexing.",
    category: "Tools", year: 2026, status: "Live",
    caseStudy: { challenge: "Developers need to map app actions to Apple's supported Siri and App Schema contracts while keeping existing Shortcuts useful.", approach: "I researched Apple's documentation and WWDC26 sessions, then built a portable agent skill with schema guidance, entity queries, indexing, testing workflows, and a persistent FieldNotes SwiftUI example.", impact: "The public MIT-licensed skill gives teams reusable integration guidance. Siri availability depends on supported schemas, SDKs, and eligible devices; build checks alone do not verify a live Siri experience." },
    tags: ["Swift", "App Intents", "SwiftUI", "Agent Skills"], gradient: "from-indigo-500 to-violet-700", url: "https://sdefendre.github.io/apple-app-intents-skill/", image: "/project-previews/apple-app-intents-site-20261001.jpg", ctaLabel: "Get the skill",
  },
  {
    initials: "JG", title: "JGAR",
    description: "Jacobian-Guided Adaptive Recurrence tests whether a neural network can tell when another step will help.",
    role: "AI researcher",
    outcome: "Three preregistered studies found a measurable internal signal, but no measurable benefit from using it to decide when to stop.",
    category: "Research", year: 2026, status: "Live",
    caseStudy: {
      challenge: "A network can spend extra computation on a problem without improving its answer.",
      approach: "I used Jacobian–vector products to measure sensitivity and tested whether that signal improved a learned stopping rule.",
      impact: "The probe detected changes inside the network. The stopping experiments showed no measurable gain. The paper reports both findings.",
    },
    tags: ["PyTorch", "Adaptive computation"], gradient: "from-slate-800 to-emerald-700",
    url: "https://sdefendre.github.io/jacobian-guided-adaptive-recurrence/", image: "/project-previews/jgar.jpg", ctaLabel: "Read the paper and try the simulator",
  },
  {
    initials: "FV", title: "FreeVoiceTranscribe",
    description: "Hold a key to dictate, go hands-free, or transcribe an audio file. Whisper runs locally on Apple silicon.",
    role: "Mac app developer",
    outcome: "Released an MIT-licensed menu bar app that inserts text into the field where you started speaking.",
    category: "Product", year: 2026, status: "Live",
    caseStudy: { challenge: "Make fast dictation private and practical for Apple Silicon users without a cloud account or always-on microphone.", approach: "Paired a hold-to-talk workflow with on-device Whisper inference, tests, packaging, and a native menu-bar experience.", impact: "Released an MIT-licensed local dictation app that keeps speech processing on-device." },
    tags: ["Python", "Whisper", "macOS", "MLX"], gradient: "from-violet-500 to-purple-700", url: "https://github.com/Sdefendre/freevoicetranscribe", image: "/project-previews/freevoicetranscribe.jpg", ctaLabel: "View on GitHub",
  },
  {
    initials: "LS", title: "LingBot Spatial",
    description: "Watch a 3D scene take shape on a tabletop, then step inside it on Apple Vision Pro.",
    role: "visionOS developer",
    outcome: "The same reconstructed scene works at table scale and in an immersive walkthrough.",
    category: "Product", year: 2026, status: "Prototype",
    caseStudy: {
      challenge: "Camera paths and 3D geometry are difficult to inspect together on a flat screen.",
      approach: "I built a SwiftUI control window and two RealityKit views to explore streaming geometry inspired by LingBot-Map.",
      impact: "The demo lets you compare camera positions and scene details from different viewpoints.",
    },
    tags: ["visionOS", "RealityKit", "SwiftUI"], gradient: "from-slate-800 to-emerald-700",
    url: "https://github.com/Sdefendre/lingbot-vision-pro", image: "/project-previews/lingbot-spatial.webp", ctaLabel: "View on GitHub",
  },
  {
    initials: "MLX", title: "MLX Recurrent Diffusion",
    description: "A masked diffusion experiment with fewer than a million parameters, built for Apple silicon.",
    role: "AI researcher",
    outcome: "The repository includes benchmarks, an MLX implementation, and a PyTorch notebook for Colab.",
    category: "Research", year: 2026, status: "Prototype",
    caseStudy: {
      challenge: "I wanted to study repeated refinement in a model small enough to train on a Mac.",
      approach: "I trained a small model from scratch and tracked how well it recovered masked tokens across repeated steps.",
      impact: "The experiments provide reproducible comparisons across seeds and training runs.",
    },
    tags: ["MLX", "PyTorch", "Python"], gradient: "from-slate-800 to-emerald-700",
    url: "https://github.com/Sdefendre/steve-mlx-recurrent-diffusion", image: "/project-previews/mlx-diffusion.webp", ctaLabel: "View on GitHub",
  },
  {
    initials: "VB", title: "Voice Butler",
    description: "Hear a short spoken summary when Claude Code, Codex, or Gemini CLI finishes a task.",
    role: "Developer tools engineer",
    outcome: "The Mac reads the result aloud without sending the text to a speech service.",
    category: "Tools", year: 2026, status: "Live",
    caseStudy: {
      challenge: "I wanted to hear when a long coding task finished without watching a terminal.",
      approach: "I wrote a stop hook that trims the final reply and sends it to a local speech engine.",
      impact: "A new summary replaces the previous one so two voices never talk over each other.",
    },
    tags: ["Python", "Text to speech", "macOS"], gradient: "from-slate-800 to-emerald-700",
    url: "https://github.com/Sdefendre/voice-butler-skill", ctaLabel: "View on GitHub",
  },
  {
    initials: "SC", title: "Spindle City",
    description: "Explore real streets in Fall River, New Bedford, and Boston on foot or behind the wheel.",
    role: "Game developer",
    outcome: "Players can drive between landmarks and collect a passport stamp in each city.",
    category: "Product", year: 2026, status: "Live",
    caseStudy: {
      challenge: "I wanted to recognize the streets of my hometown in a game anyone could open in a browser.",
      approach: "I built the road network from OpenStreetMap data and added drivable cars, navigation, and a day and night cycle.",
      impact: "The game runs in a browser with keyboard, touch, and controller support.",
    },
    tags: ["Three.js", "OpenStreetMap", "JavaScript"], gradient: "from-slate-800 to-emerald-700",
    url: "https://sdefendre.github.io/spindle-city/", image: "/project-previews/spindle-city.webp", ctaLabel: "Play in your browser",
  },
  {
    initials: "UMB", title: "UMB Campus 3D",
    description: "Turn a class schedule into walking directions at UMass Boston, including step-free routes.",
    role: "Web app developer",
    outcome: "A countdown shows when to leave for the next class and a 3D route leads to the building entrance.",
    category: "Product", year: 2026, status: "Live",
    caseStudy: {
      challenge: "A classroom number alone rarely tells a new student which entrance to use.",
      approach: "I paired on-device schedule parsing with a walking network built from campus map data.",
      impact: "Students can try a demo schedule or load their own without uploading it to a server.",
    },
    tags: ["TypeScript", "Three.js", "OpenStreetMap"], gradient: "from-slate-800 to-emerald-700",
    url: "https://sdefendre.github.io/umb-campus-3d/", image: "/project-previews/umb-campus.webp", ctaLabel: "Try a demo schedule",
  },
  {
    initials: "HV", title: "Houseview",
    description: "Tour three Central Florida homes in 3D, with rooms modeled from listing photos.",
    role: "3D web developer",
    outcome: "Visitors can move between rooms or zoom out to see how the spaces connect.",
    category: "Product", year: 2026, status: "Live",
    caseStudy: {
      challenge: "Listing photos showed individual rooms but made the layout hard to picture.",
      approach: "I reconstructed approximate layouts and furnished each model using the available photos.",
      impact: "A shared viewer lets visitors compare all three homes on a phone or desktop. Dimensions are approximate.",
    },
    tags: ["Three.js", "TypeScript", "Vite"], gradient: "from-slate-800 to-emerald-700",
    url: "https://listing-in-3d.vercel.app/", image: "/project-previews/houseview.webp", ctaLabel: "Tour the homes",
  },
  {
    initials: "TR", title: "Traces",
    description: "Keep Markdown notes on disk, follow links between them in 3D, and edit them with an AI assistant.",
    role: "Desktop engineer",
    outcome: "Built an Electron + Next.js app with CodeMirror editing, React Three Fiber graph views, and vault-aware AI tooling.",
    category: "Product", year: 2026, status: "Prototype",
    caseStudy: { challenge: "Keep a personal knowledge workspace on the machine, and still make note links easy to follow and edit.", approach: "I combined a markdown vault, a graph view, rich editing, and vault-aware AI tools in a desktop app.", impact: "The prototype lets you navigate and edit connected notes without sending the vault to a host." },
    tags: ["Electron", "Next.js", "R3F", "TypeScript"], gradient: "from-indigo-500 to-sky-600", url: "https://sdefendre.github.io/traces-app/", image: "/project-previews/traces.jpg", ctaLabel: "View product site",
  },
  {
    initials: "WW", title: "WealthWise",
    description: "Chart income and spending from a CSV bank statement or explore the bundled sample. No Plaid. No live bank login.",
    role: "Full-stack engineer",
    outcome: "The dashboard parses CSV rows in the browser and charts monthly cash flow.",
    category: "Product", year: 2026, status: "Prototype",
    caseStudy: { challenge: "Review a bank statement on your own machine without handing over a live bank login.", approach: "I built a Next.js dashboard that imports CSV statements, charts them with Recharts, and ships a bundled sample. Login is optional Supabase email auth.", impact: "A public Pages site shows the prototype. The numbers there are the bundled sample CSV, not a live balance." },
    tags: ["Next.js", "TypeScript", "Supabase", "Recharts"], gradient: "from-slate-800 to-emerald-600", url: "https://sdefendre.github.io/Wealthwise/", image: "/project-previews/wealthwise.jpg", ctaLabel: "View product site",
  },
  {
    initials: "DS", title: "Defendre Solutions",
    description: "My software studio builds custom web apps and AI tools for small teams.",
    role: "Founder, product strategist, and full-stack engineer",
    outcome: "The studio site now carries the offer, the work, and a place for clients to start.",
    category: "Studio", year: 2026, status: "Live",
    caseStudy: { challenge: "Small teams could not tell what the studio actually builds or whether it was a fit.", approach: "I wrote the site around custom apps, consulting, and how delivery works.", impact: "There is a public home for services and new client conversations." },
    tags: ["Next.js", "React", "TypeScript"], gradient: "from-slate-600 to-indigo-600", url: "https://defendresolutions.com", image: "/project-previews/defendre-solutions.jpg", ctaLabel: "Visit studio",
  },
  {
    initials: "BR", title: "BraidsbyRose",
    description: "Marketing site and booking flow for a Fall River braiding studio. Services, gallery, policies, and appointment requests in one place.",
    role: "Full-stack web developer",
    outcome: "Replaced ad-hoc scheduling DMs with a live site clients can use to review styles and request bookings.",
    category: "Client", year: 2026, status: "Live",
    caseStudy: { challenge: "Clients had to ask about services and book through DMs.", approach: "I put services, policies, the gallery, and booking requests on one site.", impact: "Clients can pick a style and request an appointment without a back-and-forth in messages." },
    tags: ["Next.js", "React", "TypeScript"], gradient: "from-pink-500 to-rose-600", url: "https://braidsbyrose.com", image: "/project-previews/braidsbyrose.jpg", ctaLabel: "View booking site",
  },
  {
    initials: "VC", title: "Velocity Care LLC",
    description: "Healthcare practice web presence with services overview, provider bio, and contact paths for patients evaluating care.",
    role: "Website architecture and frontend delivery",
    outcome: "Patients can read about care options and get in touch on a live site.",
    category: "Client", year: 2026, status: "Live",
    caseStudy: { challenge: "Prospective patients needed a fast way to understand the practice, its services, and how to seek care.", approach: "I structured the site around services, the provider, and how to contact the practice.", impact: "Patients can evaluate care and reach the practice without calling first." },
    tags: ["Next.js", "Tailwind CSS", "Vercel"], gradient: "from-blue-500 to-cyan-600", url: "https://velocitycarellc.com", image: "/project-previews/velocity-care.jpg", ctaLabel: "Visit healthcare site",
  },
  {
    initials: "CA", title: "Command.AI",
    description: "Veteran-focused product for claim prep, benefits education, and financial readiness. Mission-style planning instead of scattered checklists.",
    role: "Founder and full-stack product engineer",
    outcome: "Shipped a live web app with auth, structured learning paths, and ongoing product iteration for service members in transition.",
    category: "Product", year: 2026, status: "Live",
    caseStudy: { challenge: "Claims, benefits, and money prep for service members lived in scattered checklists.", approach: "I built an authenticated product with learning paths and mission-style next steps.", impact: "Service members can work a live plan instead of hunting through disconnected lists." },
    tags: ["Next.js", "TypeScript", "Convex"], gradient: "from-emerald-500 to-teal-600", url: "https://trycommand.vercel.app", image: "/project-previews/command-ai.jpg", ctaLabel: "Open platform",
  },
];

export function isProjectCategory(value: string): value is ProjectCategory {
  for (const category of projectCategories) {
    if (category === value) return true;
  }
  return false;
}

export function parseProjectFilter(value: string | null | undefined): ProjectFilter {
  if (typeof value === "string" && isProjectCategory(value)) return value;
  return "All";
}

export function filterProjectCatalog<T extends { category: ProjectCategory }>(
  catalog: readonly T[],
  category: ProjectFilter,
): readonly T[] {
  switch (category) {
    case "All":
      return catalog;
    case "Studio":
    case "Client":
    case "Research":
    case "Tools":
    case "Product":
      return catalog.filter((project) => project.category === category);
    default: {
      const _exhaustive: never = category;
      return _exhaustive;
    }
  }
}

function toPublicProjectSummary(project: Project): PublicProjectSummary {
  return {
    title: project.title,
    category: project.category,
    status: project.status,
    url: project.url,
    description: project.description,
  };
}

export function listPublicProjects(
  catalog: readonly Project[],
): PublicProjectSummary[] {
  return catalog.map(toPublicProjectSummary);
}

export function projectsFilterHref(category: ProjectCategory): string {
  return `/projects?category=${category}`;
}
