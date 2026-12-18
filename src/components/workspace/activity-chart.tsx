"use client";

import Link from "next/link";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ActivitySeriesPoint } from "@/lib/workspace/analytics";

interface ActivityChartProps {
  data: ActivitySeriesPoint[];
  canCreateProject: boolean;
}

export function ActivityChart({ data, canCreateProject }: ActivityChartProps) {
  if (data.length === 0) {
    return (
      <div className="flex h-60 flex-col items-center justify-center rounded-xl border border-dashed border-cyan-400/20 bg-[#081224]/60 p-6 text-center">
        <p className="text-sm font-medium text-slate-200">
          No project or report activity recorded yet
        </p>
        <p className="mt-1 max-w-sm text-xs text-slate-400">
          Activity bars appear here automatically once real research projects or
          reports exist in your workspace.
        </p>
        <Link
          href={canCreateProject ? "/workspace?new=1" : "/workspace"}
          className="mt-4 inline-flex h-8 items-center rounded-lg bg-cyan-400 px-3.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-cyan-300"
        >
          {canCreateProject ? "Create first project" : "Open workspace"}
        </Link>
      </div>
    );
  }

  return (
    <div className="h-64 w-full min-w-0">
      <ResponsiveContainer width="100%" height={250} minWidth={0}>
        <BarChart
          data={data}
          margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
        >
          <CartesianGrid
            stroke="rgba(56, 189, 248, 0.12)"
            strokeDasharray="3 3"
            vertical={false}
          />
          <XAxis
            dataKey="label"
            stroke="#8aa3c2"
            fontSize={11}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            allowDecimals={false}
            stroke="#8aa3c2"
            fontSize={11}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            cursor={{ fill: "rgba(34, 211, 238, 0.08)" }}
            contentStyle={{
              backgroundColor: "#0b172c",
              border: "1px solid rgba(34, 211, 238, 0.28)",
              borderRadius: "10px",
              color: "#e6f1ff",
              fontSize: "12px",
            }}
          />
          <Legend
            wrapperStyle={{ fontSize: "12px", color: "#cbd5e1", paddingTop: "8px" }}
          />
          <Bar
            dataKey="projects"
            name="Projects"
            fill="#22d3ee"
            radius={[6, 6, 0, 0]}
          />
          <Bar
            dataKey="reports"
            name="Reports"
            fill="#14b8a6"
            radius={[6, 6, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
