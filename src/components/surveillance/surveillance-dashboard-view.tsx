"use client";

import { Download, FolderPlus, RotateCcw, Table2 } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useDemoWorkspace } from "@/hooks/use-demo-workspace";
import type { DemoSession } from "@/lib/demo/session";
import { VERIFIED_NIPAH_PUBLICATIONS } from "@/lib/knowledge/nipah-catalog";
import {
  buildAnnualPublicationSeries,
  buildRegionComparisonSeries,
  buildSourceCoverageSeries,
  buildSurveillanceTimeSeries,
} from "@/lib/workspace/analytics";
import { serializeRowsToCsv } from "@/lib/workspace/csv-surveillance";
import type { UserRole } from "@/types/auth";
import type {
  AggregateSurveillanceRow,
  PublicationRow,
} from "@/types/database";

interface SurveillanceDashboardViewProps {
  userEmail: string;
  userName?: string | null;
  role: UserRole | null;
  reducedMotion?: boolean;
  initialRecords?: AggregateSurveillanceRow[];
  initialPublications?: PublicationRow[];
  demoSession?: DemoSession | null;
}

export function SurveillanceDashboardView({
  userEmail,
  userName,
  role,
  reducedMotion = false,
  initialRecords = [],
  initialPublications = [],
  demoSession = null,
}: SurveillanceDashboardViewProps) {
  const { workspace } = useDemoWorkspace(demoSession);
  const isDemoMode = Boolean(demoSession);

  const records = useMemo(
    () =>
      isDemoMode ? (workspace?.surveillanceRecords ?? []) : initialRecords,
    [isDemoMode, workspace?.surveillanceRecords, initialRecords],
  );
  const savedPublications = useMemo(
    () =>
      isDemoMode ? (workspace?.publications ?? []) : initialPublications,
    [isDemoMode, workspace?.publications, initialPublications],
  );
  const displayName = isDemoMode
    ? workspace?.fullName || demoSession?.fullName || userEmail
    : userName;

  const [regionFilter, setRegionFilter] = useState("all");
  const [startPeriod, setStartPeriod] = useState("");
  const [endPeriod, setEndPeriod] = useState("");
  const [showTableView, setShowTableView] = useState(false);

  const availableRegions = useMemo(() => {
    const set = new Set<string>();
    for (const r of records) {
      set.add(`${r.state_or_region}, ${r.country}`);
    }
    return Array.from(set).sort();
  }, [records]);

  const filteredRecords = useMemo(() => {
    return records.filter((row) => {
      const regionLabel = `${row.state_or_region}, ${row.country}`;
      if (regionFilter !== "all" && regionLabel !== regionFilter) {
        return false;
      }
      if (startPeriod && row.reporting_period < startPeriod) {
        return false;
      }
      if (endPeriod && row.reporting_period > endPeriod) {
        return false;
      }
      return true;
    });
  }, [records, regionFilter, startPeriod, endPeriod]);

  const timeSeries = useMemo(
    () => buildSurveillanceTimeSeries(filteredRecords),
    [filteredRecords],
  );
  const regionSeries = useMemo(
    () => buildRegionComparisonSeries(filteredRecords),
    [filteredRecords],
  );
  const annualPubs = useMemo(() => {
    const combined = [
      ...savedPublications.map((p) => ({ publication_date: p.publication_date })),
      ...VERIFIED_NIPAH_PUBLICATIONS.map((p) => ({
        publication_date: p.publicationDate,
      })),
    ];
    return buildAnnualPublicationSeries(combined);
  }, [savedPublications]);
  const sourceCoverage = useMemo(
    () =>
      buildSourceCoverageSeries(filteredRecords, [
        ...savedPublications,
        ...VERIFIED_NIPAH_PUBLICATIONS.map((p) => ({ source_org: p.sourceOrg })),
      ]),
    [filteredRecords, savedPublications],
  );

  const uniqueSources = useMemo(() => {
    return Array.from(
      new Set(filteredRecords.map((r) => r.source_reference)),
    ).slice(0, 5);
  }, [filteredRecords]);

  const reportingWindow =
    timeSeries.length > 0
      ? `${timeSeries[0].period} to ${timeSeries[timeSeries.length - 1].period}`
      : "No imported reporting period";

  function handleResetFilters() {
    setRegionFilter("all");
    setStartPeriod("");
    setEndPeriod("");
  }

  function handleExportCsv() {
    const csv = serializeRowsToCsv(
      [
        "reporting_period",
        "country",
        "state_or_region",
        "published_case_count",
        "published_recovery_count",
        "published_death_count",
        "source_reference",
      ],
      filteredRecords.map((r) => [
        r.reporting_period,
        r.country,
        r.state_or_region,
        r.published_case_count,
        r.published_recovery_count,
        r.published_death_count,
        r.source_reference,
      ]),
    );
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "bioscope-nipah-historical-surveillance.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <DashboardShell
      pageTitle="Historical Surveillance"
      pageSubtitle="Verified historical aggregate Nipah virus counts (non-predictive)"
      userEmail={userEmail}
      userName={displayName}
      role={role}
      reducedMotion={
        isDemoMode
          ? (workspace?.preferences.reduced_motion ?? false)
          : reducedMotion
      }
      isDemoMode={isDemoMode}
      demoSession={demoSession}
    >
      {/* Filters & Controls */}
      <div className="flex flex-col gap-3 rounded-2xl border border-cyan-400/15 bg-card/85 p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1">
            <Label htmlFor="surv-region">Region</Label>
            <select
              id="surv-region"
              value={regionFilter}
              onChange={(e) => setRegionFilter(e.target.value)}
              className="flex h-9 w-full rounded-lg border border-input bg-[#081224] px-3 text-xs text-slate-100"
            >
              <option value="all">All regions</option>
              {availableRegions.map((reg) => (
                <option key={reg} value={reg}>
                  {reg}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <Label htmlFor="surv-start">From period (e.g. 2018)</Label>
            <Input
              id="surv-start"
              value={startPeriod}
              onChange={(e) => setStartPeriod(e.target.value)}
              placeholder="2018-01"
              className="h-9 text-xs"
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="surv-end">To period (e.g. 2025)</Label>
            <Input
              id="surv-end"
              value={endPeriod}
              onChange={(e) => setEndPeriod(e.target.value)}
              placeholder="2025-12"
              className="h-9 text-xs"
            />
          </div>

          <div className="flex flex-wrap items-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleResetFilters}
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              Reset
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowTableView((prev) => !prev)}
            >
              <Table2 className="size-3.5" aria-hidden="true" />
              {showTableView ? "Hide Tables" : "Table View"}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleExportCsv}
              disabled={filteredRecords.length === 0}
            >
              <Download className="size-3.5" aria-hidden="true" />
              CSV
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-cyan-400/10 pt-2.5 text-[11px] text-slate-400">
          <Badge variant="cyan">Window: {reportingWindow}</Badge>
          <span>
            Missing values remain null (never converted to 0). Historical
            reporting only—no forecasting.
          </span>
        </div>
      </div>

      {/* Empty state if no surveillance records imported */}
      {filteredRecords.length === 0 ? (
        <Card className="border-dashed border-cyan-400/20">
          <CardContent className="flex flex-col items-center justify-center py-10 text-center">
            <p className="text-sm font-medium text-slate-200">
              No historical aggregate surveillance records imported yet
            </p>
            <p className="mt-1 max-w-md text-xs text-slate-400">
              Open a project in the Research Workspace and use the Aggregate
              Data tab to validate and import a published Nipah surveillance
              CSV.
            </p>
            <Link
              href="/workspace"
              className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg bg-cyan-400 px-4 text-xs font-semibold text-slate-950 hover:bg-cyan-300"
            >
              <FolderPlus className="size-3.5" aria-hidden="true" />
              Open Research Workspace
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* 1. Published cases over time */}
          <Card className="border-cyan-400/15">
            <CardHeader>
              <CardTitle className="text-base">
                Published Cases Over Time
              </CardTitle>
              <CardDescription>
                Period: {reportingWindow} • Sources:{" "}
                {uniqueSources.join(", ") || "Imported CSV"}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="h-64 w-full min-w-0">
                <ResponsiveContainer width="100%" height={245} minWidth={0}>
                  <LineChart data={timeSeries}>
                    <CartesianGrid
                      stroke="rgba(56, 189, 248, 0.12)"
                      strokeDasharray="3 3"
                    />
                    <XAxis dataKey="period" stroke="#8aa3c2" fontSize={11} />
                    <YAxis
                      allowDecimals={false}
                      stroke="#8aa3c2"
                      fontSize={11}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#0b172c",
                        border: "1px solid rgba(34, 211, 238, 0.28)",
                        borderRadius: "10px",
                        fontSize: "12px",
                      }}
                    />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="cases"
                      name="Published Cases"
                      stroke="#22d3ee"
                      strokeWidth={2}
                      connectNulls={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              {showTableView ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-cyan-400/15 text-slate-400">
                        <th className="py-1.5 pr-3">Period</th>
                        <th className="py-1.5">Published Cases</th>
                      </tr>
                    </thead>
                    <tbody>
                      {timeSeries.map((pt) => (
                        <tr
                          key={pt.period}
                          className="border-b border-cyan-400/10"
                        >
                          <td className="py-1.5 pr-3 font-mono">{pt.period}</td>
                          <td className="py-1.5 font-mono">
                            {pt.cases ?? "Missing"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}
            </CardContent>
          </Card>

          {/* 2. Historical region-wise comparison */}
          <Card className="border-cyan-400/15">
            <CardHeader>
              <CardTitle className="text-base">
                Historical Region-Wise Comparison
              </CardTitle>
              <CardDescription>
                Period: {reportingWindow} • Aggregate totals by state/region
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="h-64 w-full min-w-0">
                <ResponsiveContainer width="100%" height={245} minWidth={0}>
                  <BarChart data={regionSeries}>
                    <CartesianGrid
                      stroke="rgba(56, 189, 248, 0.12)"
                      strokeDasharray="3 3"
                    />
                    <XAxis dataKey="region" stroke="#8aa3c2" fontSize={11} />
                    <YAxis
                      allowDecimals={false}
                      stroke="#8aa3c2"
                      fontSize={11}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#0b172c",
                        border: "1px solid rgba(34, 211, 238, 0.28)",
                        borderRadius: "10px",
                        fontSize: "12px",
                      }}
                    />
                    <Legend />
                    <Bar
                      dataKey="cases"
                      name="Published Cases"
                      fill="#22d3ee"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              {showTableView ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-cyan-400/15 text-slate-400">
                        <th className="py-1.5 pr-3">Region</th>
                        <th className="py-1.5 pr-3">Cases</th>
                        <th className="py-1.5">Records</th>
                      </tr>
                    </thead>
                    <tbody>
                      {regionSeries.map((pt) => (
                        <tr
                          key={pt.region}
                          className="border-b border-cyan-400/10"
                        >
                          <td className="py-1.5 pr-3">{pt.region}</td>
                          <td className="py-1.5 pr-3 font-mono">
                            {pt.cases ?? "Missing"}
                          </td>
                          <td className="py-1.5 font-mono">{pt.recordCount}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}
            </CardContent>
          </Card>

          {/* 3. Reported outcomes */}
          <Card className="border-cyan-400/15 lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-base">Reported Outcomes</CardTitle>
              <CardDescription>
                Published cases, recoveries, and deaths per reporting period
                (missing values omitted rather than zero-filled)
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="h-64 w-full min-w-0">
                <ResponsiveContainer width="100%" height={245} minWidth={0}>
                  <BarChart data={timeSeries}>
                    <CartesianGrid
                      stroke="rgba(56, 189, 248, 0.12)"
                      strokeDasharray="3 3"
                    />
                    <XAxis dataKey="period" stroke="#8aa3c2" fontSize={11} />
                    <YAxis
                      allowDecimals={false}
                      stroke="#8aa3c2"
                      fontSize={11}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#0b172c",
                        border: "1px solid rgba(34, 211, 238, 0.28)",
                        borderRadius: "10px",
                        fontSize: "12px",
                      }}
                    />
                    <Legend />
                    <Bar dataKey="cases" name="Cases" fill="#22d3ee" />
                    <Bar
                      dataKey="recoveries"
                      name="Recoveries"
                      fill="#14b8a6"
                    />
                    <Bar dataKey="deaths" name="Deaths" fill="#f87171" />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {showTableView ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-cyan-400/15 text-slate-400">
                        <th className="py-1.5 pr-3">Period</th>
                        <th className="py-1.5 pr-3">Cases</th>
                        <th className="py-1.5 pr-3">Recoveries</th>
                        <th className="py-1.5">Deaths</th>
                      </tr>
                    </thead>
                    <tbody>
                      {timeSeries.map((pt) => (
                        <tr
                          key={pt.period}
                          className="border-b border-cyan-400/10"
                        >
                          <td className="py-1.5 pr-3 font-mono">{pt.period}</td>
                          <td className="py-1.5 pr-3 font-mono">
                            {pt.cases ?? "Missing"}
                          </td>
                          <td className="py-1.5 pr-3 font-mono">
                            {pt.recoveries ?? "Missing"}
                          </td>
                          <td className="py-1.5 font-mono">
                            {pt.deaths ?? "Missing"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}
            </CardContent>
          </Card>
        </div>
      )}

      {/* 4. Annual research publication counts & 5. Source coverage */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-cyan-400/15">
          <CardHeader>
            <CardTitle className="text-base">
              Annual Research Publication Counts
            </CardTitle>
            <CardDescription>
              Publications with verified publication years in Knowledge Hub &amp;
              workspace
            </CardDescription>
          </CardHeader>
          <CardContent>
            {annualPubs.length === 0 ? (
              <p className="text-xs text-slate-400">
                No dated publications available.
              </p>
            ) : (
              <div className="h-56 w-full min-w-0">
                <ResponsiveContainer width="100%" height={220} minWidth={0}>
                  <BarChart data={annualPubs}>
                    <CartesianGrid
                      stroke="rgba(56, 189, 248, 0.12)"
                      strokeDasharray="3 3"
                    />
                    <XAxis dataKey="year" stroke="#8aa3c2" fontSize={11} />
                    <YAxis
                      allowDecimals={false}
                      stroke="#8aa3c2"
                      fontSize={11}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#0b172c",
                        border: "1px solid rgba(34, 211, 238, 0.28)",
                        borderRadius: "10px",
                        fontSize: "12px",
                      }}
                    />
                    <Bar
                      dataKey="count"
                      name="Dated Publications"
                      fill="#14b8a6"
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-cyan-400/15">
          <CardHeader>
            <CardTitle className="text-base">Source Coverage</CardTitle>
            <CardDescription>
              Distribution of records across verified organisations and
              imported sources
            </CardDescription>
          </CardHeader>
          <CardContent>
            {sourceCoverage.length === 0 ? (
              <p className="text-xs text-slate-400">No source records yet.</p>
            ) : (
              <div className="h-56 w-full min-w-0">
                <ResponsiveContainer width="100%" height={220} minWidth={0}>
                  <BarChart data={sourceCoverage} layout="vertical">
                    <CartesianGrid
                      stroke="rgba(56, 189, 248, 0.12)"
                      strokeDasharray="3 3"
                    />
                    <XAxis
                      type="number"
                      allowDecimals={false}
                      stroke="#8aa3c2"
                      fontSize={11}
                    />
                    <YAxis
                      type="category"
                      dataKey="source"
                      width={130}
                      stroke="#8aa3c2"
                      fontSize={10}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#0b172c",
                        border: "1px solid rgba(34, 211, 238, 0.28)",
                        borderRadius: "10px",
                        fontSize: "12px",
                      }}
                    />
                    <Bar dataKey="count" name="Records" fill="#22d3ee" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardShell>
  );
}
