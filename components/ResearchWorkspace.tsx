"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Activity, ArrowUpRight, CircleHelp, FlaskConical, Play, RotateCcw } from "lucide-react";
import { z } from "zod";
import { api, ApiError } from "@/lib/api";
import { sections, type SectionSlug } from "@/lib/sections";
import type {
  ApiPath,
  ApiRequestPayload,
  ApiResponse,
  Point,
} from "@/lib/types";
import { ResearchChart } from "@/components/ResearchChart";
import { ScalingChart } from "@/components/ScalingChart";
import { Equation } from "@/components/Equation";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";

export type WorkspaceView = Exclude<SectionSlug, "research-results">;

const formSchema = z.object({
  expected_points: z.number().int().min(2).max(300),
  seed: z.number().int().min(0).max(4_294_967_295),
  duration: z.number().positive().max(10),
});

const scalingSchema = z.array(z.number().int().min(10).max(100)).min(3).max(6)
  .refine((values) => values.every((value, index) => index === 0 || values[index - 1]! < value), {
    message: "Scaling sizes must be unique and strictly increasing.",
  });

const descriptions: Record<WorkspaceView, { eyebrow: string; title: string; intro: string }> = {
  dashboard: { eyebrow: "WORKSPACE / OVERVIEW", title: "Causal-set research, made inspectable.", intro: "Run reproducible finite sprinklings and examine the order structure they induce." },
  simulator: { eyebrow: "EXPERIMENTS / SPRINKLING", title: "Spacetime simulator", intro: "Generate a seeded Poisson sprinkling in a flat 1+1D Alexandrov interval." },
  "causal-graph": { eyebrow: "EXPERIMENTS / ORDER", title: "Causal graph explorer", intro: "Inspect strict causal precedence and the transitive-reduced Hasse diagram." },
  "dimension-estimator": { eyebrow: "EXPERIMENTS / ESTIMATION", title: "Myrheim–Meyer dimension", intro: "Invert the expected causal-relation fraction for one finite sprinkling." },
  geodesics: { eyebrow: "EXPERIMENTS / CHAINS", title: "Discrete longest chains", intro: "Find a longest chain in the sprinkled causal order; this is not identified with a continuum geodesic." },
  "monte-carlo": { eyebrow: "RESEARCH / STATISTICS", title: "Monte Carlo laboratory", intro: "Repeat independently seeded sprinklings and summarize defined dimension estimates." },
  "thickness-lab": { eyebrow: "RESEARCH / THICKNESS", title: "Geodesic thickness laboratory", intro: "Estimate the mean radial distance of all longest-chain elements from the continuum timelike geodesic in a flat 1+1D interval." },
  "machine-learning": { eyebrow: "RESEARCH / ML", title: "Machine learning laboratory", intro: "No validated model is configured; predictions are intentionally unavailable." },
  "scaling-analysis": { eyebrow: "RESEARCH / SCALING", title: "Thickness scaling analysis", intro: "Run bounded, independently seeded trials over several event-count scales and fit the ensemble-mean thickness power law." },
  theory: { eyebrow: "FOUNDATIONS / THEORY", title: "A discrete view of spacetime", intro: "Causal set theory models spacetime through events and their causal order." },
  "research-papers": { eyebrow: "LIBRARY / REFERENCES", title: "Research papers", intro: "Starting points for the mathematical and historical foundations of this prototype." },
  about: { eyebrow: "PROJECT / ABOUT", title: "An independent computational investigation", intro: "A transparent research prototype; it does not imply collaboration with or endorsement by any cited researcher." },
};

const apiPaths: Partial<Record<WorkspaceView, ApiPath>> = {
  dashboard: "simulation",
  simulator: "simulation",
  "causal-graph": "causal-graph",
  "dimension-estimator": "dimension-estimation",
  geodesics: "longest-chains",
  "monte-carlo": "monte-carlo",
  "thickness-lab": "geodesic-thickness",
  "scaling-analysis": "scaling-analysis",
};

type Props = { view: WorkspaceView };
type ExperimentResult = ApiResponse;

export function ResearchWorkspace({ view }: Props) {
  const [points, setPoints] = useState(60);
  const [scalingSizes, setScalingSizes] = useState("10, 20, 40, 80");
  const [trials, setTrials] = useState(view === "scaling-analysis" ? 5 : 10);
  const [statistic, setStatistic] = useState<"all" | "middle_third">("all");
  const [showAllRelations, setShowAllRelations] = useState(false);
  const [seed, setSeed] = useState(42);
  const [duration, setDuration] = useState(1);
  const [result, setResult] = useState<ExperimentResult | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [health, setHealth] = useState<"unknown" | "online" | "offline">("unknown");
  const detail = descriptions[view];
  const maxPoints = view === "monte-carlo" ? 120 : view === "geodesics" ? 250 : view === "thickness-lab" ? 150 : 300;
  const displayedPoints = Math.min(points, maxPoints);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const checkHealth = () => {
      void api.health(controller.signal)
        .then(() => {
          if (active) setHealth("online");
        })
        .catch(() => {
          if (active) setHealth("offline");
        });
    };
    checkHealth();
    const interval = window.setInterval(checkHealth, 30_000);
    return () => {
      active = false;
      window.clearInterval(interval);
      controller.abort();
    };
  }, []);

  async function runExperiment() {
    const parsed = formSchema.safeParse({
      expected_points: Math.max(view === "monte-carlo" || view === "thickness-lab" ? 3 : 2, displayedPoints),
      seed,
      duration,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check the experiment inputs.");
      return;
    }
    const path = apiPaths[view];
    if (!path) return;
    setBusy(true);
    setError("");
    setResult(null);
    try {
      let payload: ApiRequestPayload = view === "causal-graph"
        ? { ...parsed.data, include_relations: true }
        : parsed.data;
      if (view === "monte-carlo" || view === "thickness-lab") {
        payload = {
          ...parsed.data,
          expected_points: Math.max(3, parsed.data.expected_points),
          trials,
          ...(view === "thickness-lab" ? { statistic } : {}),
        };
      }
      if (view === "scaling-analysis") {
        const sizes = scalingSizes.split(",").map((value) => Number(value.trim()));
        const validSizes = scalingSchema.safeParse(sizes);
        if (!validSizes.success) {
          setError(validSizes.error.issues[0]?.message ?? "Enter 3–6 increasing expected event counts between 10 and 100.");
          return;
        }
        payload = { expected_points: validSizes.data, trials, seed, duration };
      }
      const value = await api.simulate(path, payload);
      setResult(value);
      setHealth("online");
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "The experiment failed.");
      setHealth("offline");
    } finally {
      setBusy(false);
    }
  }

  const resultPoints = result && "points" in result ? result.points : [];
  const returnedPoints = resultPoints.filter(isPoint);
  const edges =
    view === "causal-graph" && result && "hasse_edges" in result
      ? showAllRelations && result.relations
        ? result.relations
        : result.hasse_edges
      : view === "geodesics"
        ? result && "chain_edges" in result
          ? result.all_lmc_edges
          : []
        : view === "thickness-lab" && result && "lmc_edges" in result
          ? result.lmc_edges
        : [];
  const estimate = result && "estimate" in result
    ? result.estimate
    : result && "dimension_estimate" in result
      ? result.dimension_estimate
      : undefined;
  const chain = result && "chain" in result ? result.chain : undefined;
  const mcSummary = result && "summary" in result ? result.summary : undefined;
  const chainSummary = result && "chain_length_summary" in result ? result.chain_length_summary : undefined;
  const thicknessResult = result && "thickness" in result ? result : undefined;
  const scalingResult = result && "fit" in result ? result : undefined;
  const allRelationsAvailable = result && "relations" in result && Array.isArray(result.relations);

  return (
    <div className="workspace-grid">
      <aside className="sidebar">
        <Link className="brand" href="/">
          <span className="brand-mark"><Activity size={19} /></span>
          <span>CAUSALSET<span className="brand-light"> LAB</span><small>RESEARCH ENVIRONMENT</small></span>
        </Link>
        <div className="side-label">RESEARCH SPACE</div>
        <nav className="sidebar-nav" aria-label="Research pages">
          {["Workspace", "Foundations", "Experiments", "Research", "Library"].map((group) => (
            <div className="nav-group" key={group}>
              <div className="nav-heading">{group}</div>
              {sections.filter((item) => item.group === group).map((item) => (
                <Link className={`nav-link ${view === item.slug ? "active" : ""}`} href={`/${item.slug}`} key={item.slug}>
                  <span className="nav-dot" />{item.label}
                </Link>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-foot">
          <span className={`status-dot ${health}`} />
          API {health === "unknown" ? "NOT CHECKED" : health.toUpperCase()}
          <button className="icon-button" aria-label="Check backend status" onClick={() => api.health().then(() => setHealth("online")).catch(() => setHealth("offline"))}>
            <RotateCcw size={14} />
          </button>
        </div>
      </aside>

      <main className="main-panel">
        <header className="topbar">
          <span>CAUSAL SET THEORY <span className="crumb">/</span> {detail.eyebrow}</span>
          <div className="topbar-right"><span className="topbar-tag">SCIENTIFIC MVP</span><ThemeToggle /><Link href="/about" className="icon-button" aria-label="About"><CircleHelp size={18} /></Link></div>
        </header>
        <motion.section className="page-content" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
          <div className="page-heading">
            <div><p className="eyebrow">{detail.eyebrow}</p><h1>{detail.title}</h1><p className="intro">{detail.intro}</p></div>
            {apiPaths[view] && <Button className="primary-button" disabled={busy} onClick={runExperiment}><Play size={15} />{busy ? "Computing…" : view === "dashboard" ? "Run a sprinkling" : "Run experiment"}</Button>}
          </div>

          {view === "theory" && <Theory />}
          {view === "research-papers" && <Papers />}
          {view === "about" && <About />}
          {view === "machine-learning" && <Notice title="No validated model loaded" text="Predictions are disabled. The backend has no trained model or validation dataset, so this page does not display placeholder predictions." />}

          {apiPaths[view] && (
            <div className="experiment-layout">
              <section className="panel chart-panel">
                <div className="panel-header">
                  <div>
                    <p className="eyebrow">
                      {view === "scaling-analysis" ? "ENSEMBLE SCALING" : view === "monte-carlo" ? "MONTE CARLO ENSEMBLE" : "SPACETIME DIAGRAM"}
                    </p>
                    <h2>
                      {view === "scaling-analysis"
                        ? "Thickness vs. realized event count"
                        : view === "monte-carlo" && mcSummary
                          ? "Monte Carlo ensemble summary"
                          : returnedPoints.length
                            ? "Sprinkled events"
                            : "Awaiting a backend run"}
                    </h2>
                  </div>
                  <span className="live-tag"><span className={`status-dot ${health}`} />{health === "online" ? "LIVE DATA" : "API REQUIRED"}</span>
                </div>
                {view === "scaling-analysis" && scalingResult ? (
                  <ScalingChart points={scalingResult.points} />
                ) : view === "monte-carlo" && mcSummary ? (
                  <div className="empty-chart">
                    <div className="empty-orbit"><Activity size={25} /></div>
                    <strong>Ensemble summary only</strong>
                    <span>This endpoint aggregates independent trials and does not return a single sprinkling to plot.</span>
                  </div>
                ) : returnedPoints.length ? (
                  <ResearchChart points={returnedPoints} edges={edges} />
                ) : (
                  <div className="empty-chart"><div className="empty-orbit"><FlaskConical size={25} /></div><strong>{busy ? "Calculating with the Python API…" : "No simulation data"}</strong><span>{busy ? "The chart will update when the bounded experiment completes." : "Start the backend, then run an experiment to populate this view."}</span></div>
                )}
                <div className="chart-caption">
                  {view === "scaling-analysis" && scalingResult
                    ? `${scalingResult.points.length} event-count scales · ${trials} independent trials per scale`
                    : view === "monte-carlo" && mcSummary
                      ? `${mcSummary.count} defined dimension trials · ${chainSummary?.count ?? 0} chain samples`
                    : `Flat 1+1D Minkowski interval · ${returnedPoints.length || "—"} displayed elements · ${result ? `seed ${seed}` : "seeded Poisson sampling"}`}
                </div>
                {view === "causal-graph" && allRelationsAvailable && (
                  <label className="graph-mode-toggle">
                    <input type="checkbox" checked={showAllRelations} onChange={(event) => setShowAllRelations(event.target.checked)} />
                    Show all causal relations ({result && "metadata" in result && "relation_count" in result.metadata ? result.metadata.relation_count : 0})
                    <span>By default only the transitive-reduced Hasse links are drawn.</span>
                  </label>
                )}
              </section>

              <aside className="panel controls-panel">
                <p className="eyebrow">EXPERIMENT SETUP</p><h2>Parameters</h2>
                {view === "scaling-analysis" ? (
                  <>
                    <label className="field-label" htmlFor="scaling-sizes">Expected event counts <span>3–6 increasing</span></label>
                    <input className="text-input" id="scaling-sizes" value={scalingSizes} onChange={(event) => setScalingSizes(event.target.value)} />
                    <p className="small-note">Comma-separated integers from 10 to 100, for example 10, 20, 40, 80.</p>
                  </>
                ) : (
                  <>
                    <label className="field-label" htmlFor="points">Expected Poisson events <span>{displayedPoints}</span></label>
                    <Slider id="points" min={view === "monte-carlo" || view === "thickness-lab" ? 3 : 2} max={maxPoints} value={[Math.max(view === "monte-carlo" || view === "thickness-lab" ? 3 : 2, displayedPoints)]} onValueChange={(value) => setPoints(value[0] ?? 2)} aria-label="Expected Poisson events" />
                  </>
                )}
                {(view === "monte-carlo" || view === "thickness-lab" || view === "scaling-analysis") && (
                  <>
                    <label className="field-label" htmlFor="trials">Independent trials <span>{trials}</span></label>
                    <Slider id="trials" min={2} max={view === "scaling-analysis" ? 10 : 20} value={[trials]} onValueChange={(value) => setTrials(value[0] ?? 2)} aria-label="Independent trials" />
                  </>
                )}
                {view === "thickness-lab" && (
                  <>
                    <label className="field-label" htmlFor="thickness-statistic">Measurement region</label>
                    <select className="text-input" id="thickness-statistic" value={statistic} onChange={(event) => setStatistic(event.target.value as "all" | "middle_third")}>
                      <option value="all">All interior LMC elements</option>
                      <option value="middle_third">Middle third by time</option>
                    </select>
                  </>
                )}
                <label className="field-label" htmlFor="duration">Interval duration <span>{duration.toFixed(1)}</span></label>
                <Slider id="duration" min={0.2} max={10} step={0.1} value={[duration]} onValueChange={(value) => setDuration(value[0] ?? 1)} aria-label="Interval duration" />
                <label className="field-label" htmlFor="seed">Random seed</label>
                <input className="text-input" id="seed" type="number" min="0" max="4294967295" value={seed} onChange={(event) => setSeed(Number(event.target.value))} />
                <div className="control-divider" />
                {estimate && <Metric label="Myrheim–Meyer estimate" value={estimate.defined ? estimate.value?.toFixed(2) ?? "—" : "Undefined"} hint={estimate.reason ?? `Relation fraction ${(estimate.relation_fraction * 100).toFixed(1)}%`} />}
                {view === "causal-graph" && result && "metadata" in result && "hasse_edge_count" in result.metadata && <Metric label="Hasse links" value={result.metadata.hasse_edge_count} hint={`${result.metadata.relation_count} causal relations`} />}
                {view === "geodesics" && chain && <Metric label="Longest chain" value={`${chain.length} events`} hint={chain.interpretation} />}
                {view === "monte-carlo" && mcSummary && <Metric label="Mean estimated dimension" value={mcSummary.mean?.toFixed(2) ?? "Undefined"} hint={`${mcSummary.count} defined trials; SD ${mcSummary.sample_standard_deviation?.toFixed(3) ?? "n/a"}; 95% CI ${formatInterval(mcSummary.confidence_95)}`} />}
                {view === "monte-carlo" && chainSummary && <Metric label="Mean longest-chain length" value={chainSummary.mean?.toFixed(2) ?? "Undefined"} hint={`Across ${chainSummary.count} independent Poisson sprinklings`} />}
                {view === "thickness-lab" && thicknessResult && <Metric label="Ensemble mean thickness" value={thicknessResult.ensemble.mean?.toFixed(4) ?? "Undefined"} hint={thicknessResult.undefined_reason ?? `Single-seed thickness ${thicknessResult.thickness?.toFixed(4) ?? "undefined"}; 95% CI ${formatInterval(thicknessResult.ensemble.confidence_95)}`} />}
                {view === "scaling-analysis" && scalingResult && <Metric label="Power-law exponent β" value={scalingResult.fit.beta?.toFixed(4) ?? "Undefined"} hint={scalingResult.fit.reason ?? `Bootstrap 95% CI ${formatInterval(scalingResult.fit.beta_confidence_95)}; R² ${scalingResult.fit.r_squared?.toFixed(3) ?? "n/a"}`} />}
                {error && <div role="alert" className="error-box">{error}</div>}
                <Button className="run-button" disabled={busy} onClick={runExperiment}><Play size={14} />{busy ? "Calculating…" : "Calculate"}</Button>
                <p className="small-note">Computation is performed by the Python API. This browser never substitutes sample or fabricated results.</p>
              </aside>
            </div>
          )}

          <div className="method-strip"><div><span className="strip-key">SPACETIME</span><strong>Flat Minkowski · 1+1D</strong></div><div><span className="strip-key">SPRINKLING</span><strong>Poisson · seeded</strong></div><div><span className="strip-key">STATUS</span><strong>Independent prototype</strong></div><Link href="/theory" className="method-link">Methodology <ArrowUpRight size={13} /></Link></div>
        </motion.section>
      </main>
    </div>
  );
}

function Metric({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return <div className="metric"><span>{label}</span><strong>{value}</strong>{hint && <small>{hint}</small>}</div>;
}

function isPoint(value: unknown): value is Point {
  return typeof value === "object" && value !== null
    && "id" in value && typeof value.id === "number"
    && "t" in value && typeof value.t === "number"
    && "x" in value && typeof value.x === "number";
}

function formatInterval(interval: number[] | null | undefined): string {
  return interval ? `[${interval[0]?.toFixed(3)}, ${interval[1]?.toFixed(3)}]` : "n/a";
}

function Notice({ title, text }: { title: string; text: string }) {
  return <section className="panel notice"><div className="notice-icon"><CircleHelp size={20} /></div><div><h2>{title}</h2><p>{text}</p></div></section>;
}

function Theory() {
  return <section className="panel prose-panel"><p className="eyebrow">CORE IDEA</p><h2>Order first, geometry second</h2><p>A causal set is a locally finite partially ordered set. The order represents causal precedence, while the number of elements represents spacetime volume in discrete units. This prototype restricts all calculations to a flat 1+1-dimensional Minkowski Alexandrov interval.</p><div className="equation-card"><Equation expression="\\mathrm{d}s^2=-\\mathrm{d}t^2+\\mathrm{d}x^2" displayMode /></div><h3>Sprinkling in null coordinates</h3><p>For interval endpoints <code>(0,0)</code> and <code>(T,0)</code>, null coordinates <code>u=t+x</code> and <code>v=t-x</code> are sampled independently and uniformly on <code>[0,T]</code>. Two events are strictly causally related when both null coordinates increase.</p><p className="caution">This is a finite-sample computational demonstration, not a proof of continuum recovery or a reproduction of any published result.</p></section>;
}

function Papers() {
  return <div className="cards-grid"><article className="panel reference-card"><span className="paper-year">1987 · FOUNDATIONS</span><h2>Space-Time as a Causal Set</h2><p>Bombelli, Lee, Meyer and Sorkin · Physical Review Letters 59, 521.</p><a href="https://doi.org/10.1103/PhysRevLett.59.521" target="_blank" rel="noreferrer">DOI · 10.1103/PhysRevLett.59.521 <ArrowUpRight size={14} /></a></article><article className="panel reference-card"><span className="paper-year">2026 · THICKNESS</span><h2>The Weyl Tensor for Gravitational-Wave Causal Sets</h2><p>Nauman Ibrahim and Luca Bombelli · the paper&apos;s thickness definition is implemented for bounded 1+1D samples; its 2D–4D numerical study is not reproduced.</p><a href="https://arxiv.org/abs/2611.09056" target="_blank" rel="noreferrer">arXiv:2611.09056 <ArrowUpRight size={14} /></a></article><Notice title="Citation is not validation" text="Verify definitions and results against the full papers before making claims of reproduction. The supplied brief's separate 26-section methodology document was not available." /></div>;
}

function About() {
  return <section className="panel prose-panel"><p className="eyebrow">PROJECT NOTE</p><h2>Transparent scope over false precision</h2><p>CausalSet Lab is an independent computational research prototype for exploring finite causal orders. It is inspired by the cited literature and makes no claim of collaboration, supervision, or endorsement.</p><p>The MVP provides reproducible flat 1+1D Poisson sprinkling, strict causal relations, Hasse reduction, longest-chain analysis, a Myrheim–Meyer estimator, ensemble statistics, and bounded thickness/scaling experiments. Thickness and scaling are exploratory 1+1D implementations, not reproductions of the paper&apos;s 2D–4D numerical study; machine-learning predictions remain unavailable without a validated model.</p><Link className="text-link" href="/theory">Read the methodology <ArrowUpRight size={14} /></Link></section>;
}
