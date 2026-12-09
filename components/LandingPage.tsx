import Link from "next/link";
import {
  ArrowDownRight,
  ArrowRight,
  Atom,
  GitBranch,
  Layers3,
  Waypoints,
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";

const pathways = [
  {
    href: "/simulator",
    number: "01",
    icon: Atom,
    title: "Sprinkle a spacetime interval",
    description:
      "Generate a seeded Poisson process in a flat 1+1D Alexandrov interval and inspect its realized event count.",
  },
  {
    href: "/causal-graph",
    number: "02",
    icon: GitBranch,
    title: "Explore causal order",
    description:
      "Compute strict timelike precedence and its transitive reduction from the Python research API.",
  },
  {
    href: "/dimension-estimator",
    number: "03",
    icon: Waypoints,
    title: "Estimate dimension",
    description:
      "Invert the Myrheim–Meyer relation fraction for one finite sprinkling and see when the estimate is undefined.",
  },
];

export function LandingPage() {
  return (
    <main className="landing-page">
      <header className="landing-header">
        <Link className="brand" href="/">
          <span className="brand-mark"><Atom size={19} /></span>
          <span>CAUSALSET<span className="brand-light"> LAB</span><small>INDEPENDENT RESEARCH PROTOTYPE</small></span>
        </Link>
        <nav className="landing-nav" aria-label="Main navigation">
          <Link href="/theory">Theory</Link>
          <Link href="/research-papers">References</Link>
          <ThemeToggle />
          <Button asChild className="landing-nav-button">
            <Link href="/dashboard">Open workspace <ArrowRight size={14} /></Link>
          </Button>
        </nav>
      </header>

      <section className="landing-hero">
        <div className="hero-copy">
          <p className="eyebrow"><span className="hero-status" /> COMPUTATIONAL CAUSAL SET RESEARCH</p>
          <h1>Spacetime, explored through <span>causal order.</span></h1>
          <p className="hero-intro">
            An open, reproducible environment for studying finite causal sets.
            Run the scientific calculation in Python; explore its real output in
            the browser.
          </p>
          <div className="hero-actions">
            <Button asChild className="primary-button">
              <Link href="/dashboard">Enter research dashboard <ArrowRight size={15} /></Link>
            </Button>
            <Link href="/theory" className="secondary-link">Explore the methodology <ArrowDownRight size={15} /></Link>
          </div>
          <p className="scope-line">MVP scope: flat 1+1D Minkowski spacetime · seeded Poisson sprinkling</p>
        </div>
        <div className="hero-visual" aria-label="Schematic depiction of a causal interval">
          <div className="hero-visual-grid" />
          <div className="light-cone cone-left" />
          <div className="light-cone cone-right" />
          <div className="worldline" />
          <div className="spacetime-point p1" />
          <div className="spacetime-point p2" />
          <div className="spacetime-point p3" />
          <div className="spacetime-point p4" />
          <div className="spacetime-point p5" />
          <div className="spacetime-point p6" />
          <div className="visual-axis axis-t">TIME t</div>
          <div className="visual-axis axis-x">SPACE x</div>
          <div className="visual-label label-source">SOURCE</div>
          <div className="visual-label label-target">TARGET</div>
          <div className="visual-caption">CAUSAL DIAMOND · 1+1D</div>
        </div>
      </section>

      <section className="landing-pathways">
        <div className="section-heading">
          <div><p className="eyebrow">A TRANSPARENT RESEARCH WORKFLOW</p><h2>Start with the order.</h2></div>
          <Link href="/dashboard" className="text-link">View the workspace <ArrowRight size={14} /></Link>
        </div>
        <div className="pathway-grid">
          {pathways.map((item) => {
            const Icon = item.icon;
            return (
              <Link className="panel pathway-card" href={item.href} key={item.number}>
                <div className="pathway-top"><span>{item.number} / 03</span><Icon size={18} /></div>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
                <span className="pathway-open">Open experiment <ArrowRight size={13} /></span>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="landing-principles">
        <Layers3 size={19} />
        <p><strong>Scientific honesty is part of the interface.</strong> Undefined estimates are labeled; the 1+1D thickness workflow is limited to the sourced definition; no trained model or unsupported result is simulated.</p>
        <Link href="/research-results">Load a local result <ArrowRight size={14} /></Link>
      </section>
      <footer className="landing-footer">
        <span>CAUSALSET LAB · INDEPENDENT COMPUTATIONAL PROTOTYPE</span>
        <Link href="/about">About this project</Link>
      </footer>
    </main>
  );
}
