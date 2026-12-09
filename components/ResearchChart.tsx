"use client";

import dynamic from "next/dynamic";
import type { Data, Layout } from "plotly.js";
import type { Point } from "@/lib/types";

const Plot = dynamic(() => import("react-plotly.js"), { ssr: false });

type Props = {
  points: Point[];
  edges?: number[][];
};

export function ResearchChart({ points, edges = [] }: Props) {
  const byId = new Map(points.map((point) => [point.id, point]));
  const edgeX: (number | null)[] = [];
  const edgeY: (number | null)[] = [];
  for (const edge of edges) {
    const [source, target] = edge;
    if (source === undefined || target === undefined) continue;
    const a = byId.get(source);
    const b = byId.get(target);
    if (!a || !b) continue;
    edgeX.push(a.x, b.x, null);
    edgeY.push(a.t, b.t, null);
  }

  const data: Data[] = [
    ...(edges.length
      ? [
          {
            type: "scatter",
            mode: "lines",
            x: edgeX,
            y: edgeY,
            line: { color: "rgba(77, 211, 255, .32)", width: 1 },
            hoverinfo: "skip",
            name: "Hasse links",
          } as Data,
        ]
      : []),
    {
      type: "scatter",
      mode: "markers",
      x: points.map((point) => point.x),
      y: points.map((point) => point.t),
      text: points.map((point) => `Event ${point.id}`),
      marker: {
        color: points.map((point) => point.t),
        colorscale: [[0, "#27c9df"], [1, "#9d83ff"]],
        size: 9,
        line: { color: "#eaf7ff", width: 0.6 },
      },
      name: "Sprinkled events",
    } as Data,
  ];

  const layout: Partial<Layout> = {
    autosize: true,
    paper_bgcolor: "rgba(0,0,0,0)",
    plot_bgcolor: "rgba(0,0,0,0)",
    font: { color: "#b8c8dd", family: "Inter, sans-serif", size: 11 },
    margin: { l: 44, r: 18, t: 12, b: 42 },
    xaxis: { title: { text: "Space x" }, gridcolor: "rgba(148,163,184,.12)", zerolinecolor: "rgba(148,163,184,.2)" },
    yaxis: { title: { text: "Time t" }, gridcolor: "rgba(148,163,184,.12)", zerolinecolor: "rgba(148,163,184,.2)" },
    showlegend: false,
  };

  return (
    <div className="chart-frame">
      <Plot
        data={data}
        layout={layout}
        config={{ responsive: true, displaylogo: false, modeBarButtonsToRemove: ["lasso2d", "select2d"] }}
        useResizeHandler
        style={{ width: "100%", height: "100%" }}
      />
    </div>
  );
}
