export const sections = [
  { slug: "dashboard", label: "Research dashboard", group: "Workspace" },
  { slug: "theory", label: "Causal set theory", group: "Foundations" },
  { slug: "simulator", label: "Spacetime simulator", group: "Experiments" },
  { slug: "causal-graph", label: "Causal graph", group: "Experiments" },
  { slug: "dimension-estimator", label: "Dimension estimator", group: "Experiments" },
  { slug: "geodesics", label: "Longest chains", group: "Experiments" },
  { slug: "thickness-lab", label: "Thickness laboratory", group: "Research" },
  { slug: "monte-carlo", label: "Monte Carlo", group: "Research" },
  { slug: "scaling-analysis", label: "Scaling analysis", group: "Research" },
  { slug: "machine-learning", label: "Machine learning", group: "Research" },
  { slug: "research-papers", label: "Research papers", group: "Library" },
  { slug: "research-results", label: "Research results", group: "Library" },
  { slug: "about", label: "About", group: "Library" },
] as const;

export type SectionSlug = (typeof sections)[number]["slug"];
