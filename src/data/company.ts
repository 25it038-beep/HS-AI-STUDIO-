import { products, type ProductDetail } from "@/data/products";

export type ProductFilterCategory =
  | "All"
  | "AI Products"
  | "Developer Tools"
  | "Productivity"
  | "Security"
  | "Research & Experimental Projects";

export type ProductDisplayStatus =
  | "Live"
  | "Beta"
  | "Experimental"
  | "In Development";

export const COMPANY_INFO = {
  name: "HS AI Solutions",
  tagline: "Have a Problem? We Find the Solution.",
  slogan: "Intelligence That Powers Possibility.",
  philosophy: "Every problem deserves an intelligent solution.",
  positioning: "Independent AI & Technology Company",
  heroDescription:
    "We identify real-world challenges and transform them into practical software, intelligent AI systems and innovative technology solutions.",
  email: "harshanseliyan28@gmail.com",
  linkedin: "https://www.linkedin.com/in/harshan-seliyan-b-s-5339b4282",
  github: "https://github.com/25it038-beep",
  portfolio: "https://hs-prot-ho2y.vercel.app/#contact",
} as const;

export const INTRO_PRINCIPLES = [
  {
    number: "01",
    title: "Think Beyond the Problem",
    description:
      "Surface symptoms rarely tell the whole story. We study workflows, constraints, and edge cases first so we solve the root challenge rather than wrapping it in hype.",
  },
  {
    number: "02",
    title: "Engineer With Purpose",
    description:
      "Every architectural decision—local vs. cloud inference, desktop vs. CLI, automation vs. human approval—serves reliability, privacy, and everyday usability.",
  },
  {
    number: "03",
    title: "Build for Real Impact",
    description:
      "Technology matters when people can install it, run it on real hardware, and save meaningful time. We ship working systems and refine them through direct use.",
  },
] as const;

export const APPROACH_STAGES = [
  {
    number: "01",
    stage: "Problem",
    headline: "Frame the real constraint",
    description:
      "Identify friction in daily workflows, privacy boundaries, hardware limits, or repetitive manual processes worth solving.",
  },
  {
    number: "02",
    stage: "Research",
    headline: "Study models and trade-offs",
    description:
      "Evaluate architectures, local runtimes, cloud APIs, automation layers, and failure modes before writing production code.",
  },
  {
    number: "03",
    stage: "Engineering",
    headline: "Build dependable systems",
    description:
      "Develop modular desktop applications, command-line tools, web platforms, and agent pipelines with clear security boundaries.",
  },
  {
    number: "04",
    stage: "Solution",
    headline: "Deliver usable interfaces",
    description:
      "Package complex capability behind calm, practical interfaces—whether a floating notch, a standalone installer, or a single terminal command.",
  },
  {
    number: "05",
    stage: "Impact",
    headline: "Measure, learn, and refine",
    description:
      "Observe how real users interact with each release, close rough edges, and iterate continuously based on honest feedback.",
  },
] as const;

export const TECHNOLOGY_FOCUS = [
  {
    number: "01",
    title: "Artificial Intelligence",
    description:
      "Local GGUF inference, multimodal vision-language workflows, multi-model routing, and grounded retrieval systems built for practical daily use.",
  },
  {
    number: "02",
    title: "Software Engineering",
    description:
      "Native Windows desktop software, responsive web applications, resilient API layers, and self-contained packaging with minimal setup friction.",
  },
  {
    number: "03",
    title: "Developer Technologies",
    description:
      "Terminal-native AI assistants, one-command installers, OpenAI-compatible local endpoints, and code-focused workflows built for speed.",
  },
  {
    number: "04",
    title: "Intelligent Automation",
    description:
      "Desktop and browser task orchestration with explicit risk-classified approvals, verification steps, and emergency stop controls.",
  },
  {
    number: "05",
    title: "Research & Development",
    description:
      "Experimentation across knowledge distillation, ephemeral RAM execution, on-device speech pipelines, and interactive 3D/web simulations.",
  },
  {
    number: "06",
    title: "Digital Innovation",
    description:
      "Privacy-first browsing, digital career archives, adaptive learning platforms, and phishing detection tools aimed at everyday challenges.",
  },
] as const;

export const ABOUT_VALUES = [
  {
    number: "01",
    title: "Problem-first thinking",
    description:
      "We start with a concrete human or technical challenge—not a trend or a benchmark screenshot.",
  },
  {
    number: "02",
    title: "Engineering excellence",
    description:
      "Clean architecture, transparent trade-offs, local credential protection, and software that runs predictably.",
  },
  {
    number: "03",
    title: "Continuous learning",
    description:
      "Every prototype, CLI experiment, and desktop release feeds lessons directly into the next iteration.",
  },
  {
    number: "04",
    title: "Responsible innovation",
    description:
      "Privacy-aware defaults, clear human-in-the-loop approvals for automation, and honest communication about limitations.",
  },
  {
    number: "05",
    title: "Open collaboration",
    description:
      "Meaningful software grows stronger when engineers, researchers, designers, and founders exchange ideas openly.",
  },
  {
    number: "06",
    title: "User-focused development",
    description:
      "Low-setup installers, readable interfaces, and practical defaults designed for real hardware and real workflows.",
  },
] as const;

export const ENGINEERING_PROCESS_DETAIL = [
  {
    step: "01",
    title: "Challenge Identification",
    detail:
      "Every project begins by pinpointing a specific bottleneck—whether running AI privately on modest hardware, catching malicious links before a click, or reducing repetitive desktop work.",
  },
  {
    step: "02",
    title: "Technical Research & Scoping",
    detail:
      "We compare local runtimes, quantization formats, cloud model fallbacks, and native UI stacks to understand what is genuinely reliable and maintainable.",
  },
  {
    step: "03",
    title: "Architecture & System Design",
    detail:
      "We define clear boundaries around credentials, memory usage, tool execution permissions, and cross-platform packaging before assembling interfaces.",
  },
  {
    step: "04",
    title: "Implementation & Packaging",
    detail:
      "Software is built across desktop, web, and CLI layers with reproducible installers, checksum verification where supported, and minimal external dependencies.",
  },
  {
    step: "05",
    title: "Verification & Testing",
    detail:
      "We test cold-start behavior, fallback paths, input validation, and hardware constraints to ensure applications behave transparently rather than failing silently.",
  },
  {
    step: "06",
    title: "Continuous Improvement",
    detail:
      "Releases remain living systems. Feedback, edge cases, and emerging models guide incremental improvements instead of static one-off demos.",
  },
] as const;

export interface SolutionCategory {
  id: string;
  number: string;
  title: string;
  summary: string;
  problemsAddressed: string[];
  technicalApproach: string;
  applications: string[];
  productIds: string[];
}

export const SOLUTION_CATEGORIES: SolutionCategory[] = [
  {
    id: "ai-machine-intelligence",
    number: "01",
    title: "AI & Machine Intelligence",
    summary:
      "Practical language, multimodal vision, and voice systems engineered to run locally on personal hardware or flexibly across multi-provider APIs.",
    problemsAddressed: [
      "Privacy exposure when sensitive documents or prompts leave local devices.",
      "High setup barriers requiring Docker, complex Python environments, or expensive GPUs.",
      "Single-model lock-in when different tasks demand different reasoning strengths.",
    ],
    technicalApproach:
      "Quantized GGUF runtimes with dynamic GPU/CPU layer offloading, OpenAI-compatible local API endpoints, knowledge distillation for modest hardware, and multi-model routing workspaces.",
    applications: [
      "Offline document and visual invoice analysis with structured extraction.",
      "Voice-first desktop assistance powered by local Whisper STT and Kokoro TTS.",
      "Side-by-side comparison and routing across multiple AI models.",
    ],
    productIds: ["neuro-code", "neuro", "gravity-llm", "galaxy-vision", "electron", "hsbot"],
  },
  {
    id: "software-application-development",
    number: "02",
    title: "Software & Application Development",
    summary:
      "Standalone desktop software and full-stack web platforms built to turn complex AI workflows into approachable everyday products.",
    problemsAddressed: [
      "Fragmented tools that scatter notes, credentials, presentations, and study materials.",
      "Heavy cloud dependencies that slow down daily knowledge work.",
      "Cluttered interfaces that bury useful capabilities under technical complexity.",
    ],
    technicalApproach:
      "Modular TypeScript, React, Next.js, FastAPI, and Electron architectures paired with structured data pipelines, retrieval-augmented generation, and streamlined Windows installers.",
    applications: [
      "Structured presentation planning and export-ready slide generation.",
      "Personal digital identity archives with skill-gap and career matching.",
      "Adaptive learning workspaces with roadmaps, quizzes, and concept graphs.",
    ],
    productIds: ["lumina", "ledger", "academia", "neuro"],
  },
  {
    id: "developer-tools-platforms",
    number: "03",
    title: "Developer Tools & Platforms",
    summary:
      "Terminal-native assistants, local coding companions, and low-friction installers designed to stay inside an engineer's natural workflow.",
    problemsAddressed: [
      "Constant context-switching between editors, terminals, and browser chat tabs.",
      "Sending proprietary source code to external cloud services during debugging.",
      "Tedious multi-step setup scripts just to test or run a local AI tool.",
    ],
    technicalApproach:
      "In-process C/C++ llama.cpp execution, ephemeral RAM execution modes, Windows PowerShell and Linux Bash one-line launchers, and hardware-bound credential encryption.",
    applications: [
      "Air-gapped code generation, refactoring, and architecture reviews.",
      "Zero-trace terminal reasoning on Linux and Tails OS environments.",
      "Lightweight local coding companions and sandboxed script validation.",
    ],
    productIds: ["neuro-code", "july-llm", "domcode-llm", "hs-code"],
  },
  {
    id: "intelligent-automation",
    number: "04",
    title: "Intelligent Automation",
    summary:
      "Privacy-aware browser and desktop automation systems designed around transparent planning, approval controls, and safer web interaction.",
    problemsAddressed: [
      "Repetitive multi-step desktop and browser tasks that interrupt focused work.",
      "Excessive tracking, fingerprinting, and intrusive scripts during web research.",
      "Risk of clicking deceptive phishing emails or malicious links.",
    ],
    technicalApproach:
      "Playwright browser automation and CUA desktop drivers guarded by risk-classified approvals and emergency stop hotkeys, isolated stealth browser sessions, and URL/content threat scoring.",
    applications: [
      "Guided desktop workflows triggered from a compact floating screen notch.",
      "Tracker-isolated research browsing and repetitive web workflow automation.",
      "Pre-click verification of suspicious URLs, domains, and emails.",
    ],
    productIds: ["neuro", "pendulum", "phishing-defence"],
  },
  {
    id: "research-experimental",
    number: "05",
    title: "Research & Experimental Technologies",
    summary:
      "Exploratory engineering across lightweight offline distillation, ephemeral memory architectures, and interactive browser-based 3D and terminal experiences.",
    problemsAddressed: [
      "Understanding how far compact models can stretch on everyday 4GB–8GB machines.",
      "Reducing persistent disk artifacts for privacy-sensitive terminal workflows.",
      "Exploring expressive, interactive interfaces for AI and web applications.",
    ],
    technicalApproach:
      "Iterative prototyping across WebGL/Three.js, knowledge distillation, sandboxed execution runtimes, and interactive terminal storytelling tools released openly for evaluation.",
    applications: [
      "Testing local model behavior on constrained laptops and workstations.",
      "Interactive CLI showcases and real-time browser simulations.",
      "Evaluating early-stage desktop companion concepts before full release.",
    ],
    productIds: ["electron", "july-llm", "hs-code"],
  },
];

export const FEATURED_PRODUCT_IDS = [
  "neuro-code",
  "neuro",
  "july-llm",
  "gravity-llm",
  "galaxy-vision",
  "phishing-defence",
  "lumina",
] as const;

export const PRODUCT_FILTER_CATEGORIES: ProductFilterCategory[] = [
  "All",
  "AI Products",
  "Developer Tools",
  "Productivity",
  "Security",
  "Research & Experimental Projects",
];

const PRODUCT_CATEGORY_MAP: Record<string, ProductFilterCategory[]> = {
  "neuro-code": ["Developer Tools", "AI Products"],
  neuro: ["AI Products", "Productivity"],
  "july-llm": ["Developer Tools", "AI Products", "Research & Experimental Projects"],
  "gravity-llm": ["AI Products", "Developer Tools"],
  "domcode-llm": ["Developer Tools", "AI Products"],
  "galaxy-vision": ["AI Products"],
  electron: ["AI Products", "Research & Experimental Projects"],
  pendulum: ["Security", "Productivity"],
  lumina: ["Productivity", "AI Products"],
  hsbot: ["AI Products", "Productivity"],
  ledger: ["Productivity", "AI Products"],
  "phishing-defence": ["Security", "AI Products"],
  "hs-code": ["Developer Tools", "Research & Experimental Projects"],
  academia: ["Productivity", "AI Products"],
};

const PRODUCT_PRIMARY_LABEL: Record<string, Exclude<ProductFilterCategory, "All">> = {
  "neuro-code": "Developer Tools",
  neuro: "AI Products",
  "july-llm": "Developer Tools",
  "gravity-llm": "AI Products",
  "domcode-llm": "Developer Tools",
  "galaxy-vision": "AI Products",
  electron: "Research & Experimental Projects",
  pendulum: "Security",
  lumina: "Productivity",
  hsbot: "AI Products",
  ledger: "Productivity",
  "phishing-defence": "Security",
  "hs-code": "Research & Experimental Projects",
  academia: "Productivity",
};

export function getProductFilterCategories(productId: string): ProductFilterCategory[] {
  return PRODUCT_CATEGORY_MAP[productId] ?? ["AI Products"];
}

export function getProductPrimaryCategory(productId: string): string {
  return PRODUCT_PRIMARY_LABEL[productId] ?? "AI Products";
}

export function getProductDisplayStatus(product: ProductDetail): ProductDisplayStatus {
  if (product.status === "development") return "In Development";
  if (product.id === "electron") return "Experimental";
  return "Live";
}

export function getFeaturedProducts(): ProductDetail[] {
  return FEATURED_PRODUCT_IDS.map((id) => products.find((p) => p.id === id)).filter(
    (p): p is ProductDetail => Boolean(p)
  );
}

export function getProductsByIds(ids: string[]): ProductDetail[] {
  return ids
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is ProductDetail => Boolean(p));
}

export const INTERACTIVE_LABS = [
  {
    title: "Endless Journey v2",
    category: "Interactive CLI",
    description:
      "A cinematic terminal storytelling experience launched directly through Windows PowerShell or explored on the web.",
    href: "/journey",
    cta: "Open Experience",
  },
  {
    title: "NEURO ARCADE",
    category: "Interactive Lab",
    description:
      "Browser-based arcade experiments exploring real-time controls and visual responsiveness.",
    href: "/neuro-arcade",
    cta: "Launch Arcade",
  },
  {
    title: "Battle Chess",
    category: "3D Simulation",
    description:
      "Interactive 3D chess environment built with procedural Three.js rendering and custom spatial interaction.",
    href: "/battle-chess",
    cta: "Open Simulation",
  },
  {
    title: "NEURO RACING",
    category: "Interactive Lab",
    description:
      "Real-world city circuit racing showcase and download hub built alongside the HS AI Solutions ecosystem.",
    href: "/neuro-racing",
    cta: "Explore Racing",
  },
] as const;

export const COLLABORATION_CATEGORIES = [
  {
    number: "01",
    title: "Student Founders",
    audience: "For students building startups, platforms, and technical initiatives.",
    sharedInterests:
      "Turning early campus or personal observations into working software products and practical prototypes.",
    opportunities:
      "Technical feedback sessions, shared architecture thinking, prototype reviews, and collaborative product experiments.",
  },
  {
    number: "02",
    title: "Developers & Engineers",
    audience: "For engineers who enjoy building reliable software systems end to end.",
    sharedInterests:
      "Desktop applications, CLI tooling, local LLM runtimes, web platforms, automation safety, and clean packaging.",
    opportunities:
      "Contributing to open tools, co-building experimental features, performance tuning, and cross-platform testing.",
  },
  {
    number: "03",
    title: "AI Researchers",
    audience: "For people exploring machine learning, LLMs, vision-language models, and intelligent systems.",
    sharedInterests:
      "Quantization trade-offs, local inference reliability, multimodal reasoning, retrieval quality, and evaluation.",
    opportunities:
      "Joint experiments, benchmarking workflows on real consumer hardware, and testing research concepts inside working apps.",
  },
  {
    number: "04",
    title: "Designers & Product Builders",
    audience: "For thinkers focused on product clarity, usability, and interaction craft.",
    sharedInterests:
      "Making capable AI systems feel calm, understandable, and fast rather than overwhelming or noisy.",
    opportunities:
      "Interface design reviews, workflow mapping, accessibility improvements, and product storytelling.",
  },
  {
    number: "05",
    title: "Startup & Industry Partnerships",
    audience: "For organizations exploring focused technical collaboration or problem discovery.",
    sharedInterests:
      "Identifying practical bottlenecks where custom tooling, local AI, or intelligent automation can be tested responsibly.",
    opportunities:
      "Exploratory technical conversations, proof-of-concept scoping, and shared learning around real operational challenges.",
  },
] as const;

export const CONTACT_ENQUIRY_TYPES = [
  {
    number: "01",
    title: "General Enquiries",
    description:
      "Questions about HS AI Solutions, our philosophy, existing applications, or how our tools work.",
    value: "General Enquiry",
  },
  {
    number: "02",
    title: "Project Discussions",
    description:
      "Share a real-world problem, technical bottleneck, or workflow idea you would like to think through together.",
    value: "Project Discussion",
  },
  {
    number: "03",
    title: "Collaboration Enquiries",
    description:
      "Connect as a developer, researcher, designer, or student founder interested in building meaningful tools.",
    value: "Collaboration Enquiry",
  },
  {
    number: "04",
    title: "Partnership Opportunities",
    description:
      "Reach out regarding startup collaborations, shared research initiatives, or technical exploration.",
    value: "Partnership Opportunity",
  },
] as const;
