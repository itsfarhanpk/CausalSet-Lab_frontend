"use client";

import dynamic from "next/dynamic";
import type { Data, Layout } from "plotly.js";

const Plot = dynamic(() => import("react-plotly.js"), { ssr: false });

type Props = {
  points: {
    expected_points: number;
    actual_points_summary: { mean: number | null };
    thickness_summary: { mean: number | null; sample_standard_deviation: number | null };
  }[];
};

export function ScalingChart({ points }: Props) {
  const defined = points.filter(
    (point) =>
      point.actual_points_summary.mean !== null &&
      point.thickness_summary.mean !== null &&
      point.thickness_summary.mean > 0,
  );
  const data: Data[] = [
    {
      type: "scatter",
      mode: "markers",
      x: defined.map((point) => point.actual_points_summary.mean as number),
      y: defined.map((point) => point.thickness_summary.mean as number),
      text: defined.map((point) => `Expected ${point.expected_points}; realized mean ${point.actual_points_summary.mean?.toFixed(1)}`),
      error_y: {
        type: "data",
        array: defined.map((point) => point.thickness_summary.sample_standard_deviation ?? 0),
        visible: true,
        color: "rgba(90, 211, 230, .65)",
      },
      marker: { color: "#5bd3e6", size: 10, line: { color: "#d9faff", width: 1 } },
      name: "Ensemble thickness",
    },
  ];
  const layout: Partial<Layout> = {
    autosize: true,
    paper_bgcolor: "rgba(0,0,0,0)",
    plot_bgcolor: "rgba(0,0,0,0)",
    font: { color: "#b8c8dd", family: "Inter, sans-serif", size: 11 },
    margin: { l: 56, r: 20, t: 16, b: 48 },
    xaxis: {
      title: { text: "Mean realized Poisson event count" },
      type: "log",
      gridcolor: "rgba(148,163,184,.12)",
    },
    yaxis: {
      title: { text: "Mean LMC thickness ⟨δ⟩" },
      type: "log",
      gridcolor: "rgba(148,163,184,.12)",
    },
    showlegend: false,
  };
  return (
    <div className="chart-frame">
      {defined.length ? (
        <Plot
          data={data}
          layout={layout}
          config={{ responsive: true, displaylogo: false }}
          useResizeHandler
          style={{ width: "100%", height: "100%" }}
        />
      ) : (
        <div className="empty-chart"><strong>No defined thickness values</strong><span>Adjust event scales or trials, then run the backend experiment again.</span></div>
      )}
    </div>
  );
}
