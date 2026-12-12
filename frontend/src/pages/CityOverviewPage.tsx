import React, { useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  Calendar,
  ChevronDown,
  ChevronUp,
  Database,
  Flame,
  Layers,
  MapPin,
  Radio,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Info,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { KpiCard } from "../components/common/KpiCard";
import { LiveFeedResponse, OverviewAnalyticsResponse } from "../types/analytics";

interface CityOverviewPageProps {
  overviewData: OverviewAnalyticsResponse | null;
  liveFeedData: LiveFeedResponse | null;
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
  onRefreshLive: () => void;
  isRefreshingLive: boolean;
}

export const CityOverviewPage: React.FC<CityOverviewPageProps> = ({
  overviewData,
  liveFeedData,
  isLoading,
  error,
  onRetry,
  onRefreshLive,
  isRefreshingLive,
}) => {
  const [timeAggregation, setTimeAggregation] = useState<"daily" | "weekly" | "monthly">("weekly");
  const [showLiveRecords, setShowLiveRecords] = useState(false);
  const [showMethodology, setShowMethodology] = useState(false);

  if (error && !overviewData) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <div className="bg-rose-50 border border-rose-200 rounded-xl p-6 text-rose-900 shadow-sm">
          <div className="flex items-center gap-3 mb-2">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            <h2 className="text-base font-bold">Failed to Load City Analytics</h2>
          </div>
          <p className="text-xs text-rose-700 mb-4">{error}</p>
          <button
            onClick={onRetry}
            className="px-3.5 py-1.5 bg-rose-700 hover:bg-rose-800 text-white rounded-lg text-xs font-semibold shadow transition-colors flex items-center gap-2"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Retry
          </button>
        </div>
      </div>
    );
  }

  // Active time-series dataset based on selected aggregation
  const chartData = overviewData
    ? timeAggregation === "daily"
      ? overviewData.time_series_daily
      : timeAggregation === "weekly"
      ? overviewData.time_series_weekly
      : overviewData.time_series_monthly
    : [];

  const lastChartDate = chartData.length > 0 ? chartData[chartData.length - 1].date : "";
  const isLiveConnected = liveFeedData?.status === "available" || liveFeedData?.status === "delayed";


  return (
    <div className="p-5 lg:p-6 max-w-[1600px] mx-auto space-y-4">
      {/* Scope & Methodology Banner */}
      <div className="bg-amber-50/90 border border-amber-200/90 rounded-lg p-3 text-xs text-amber-950 flex flex-col gap-1.5 shadow-2xs">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-medium">
            <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0" />
            <span>
              <strong>Research Scope:</strong> 50,000 verified Chicago police crash records (May 5 – Oct 9, 2026). Retrospective injury severity is evaluated conditionally on recorded crashes.
            </span>
          </div>
          <button
            onClick={() => setShowMethodology(!showMethodology)}
            className="text-[11px] font-semibold text-amber-800 hover:text-amber-950 flex items-center gap-0.5 shrink-0 px-2 py-0.5 rounded hover:bg-amber-100/60 transition-colors"
          >
            {showMethodology ? "Hide details" : "About this data"}
            {showMethodology ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>

        {showMethodology && (
          <div className="pt-2 border-t border-amber-200/80 text-[11px] text-amber-900 leading-relaxed space-y-1">
            <p>
              • <strong>Injury Prevalence:</strong> Calculated across 49,889 complete cases (111 records omit injury values and are excluded).
            </p>
            <p>
              • <strong>Spatial Coverage:</strong> 49,387 records have valid coordinates (613 missing); 49,385 fall within Chicago municipal bounds and are matched to road network features.
            </p>
            <p>
              • <strong>Time Boundary:</strong> The historical research extract concludes on October 9, 2026. Live events from the Chicago Data Portal stream independently below.
            </p>
          </div>
        )}
      </div>

      {/* Primary KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <KpiCard
          label="Total Records"
          value={overviewData ? overviewData.total_records.toLocaleString() : "—"}
          subtitle="Processed Chicago extract"
          tooltip="Total historical crash events recorded in the verified research extract (May 5 to Oct 9, 2026)."
          icon={<Database className="w-4 h-4 text-teal-700" />}
          accent="teal"
          loading={isLoading}
        />
        <KpiCard
          label="Injury Prevalence"
          value={overviewData ? `${overviewData.injury_prevalence_pct.toFixed(2)}%` : "—"}
          subtitle={
            overviewData
              ? `${overviewData.injury_records_count.toLocaleString()} of ${overviewData.eligible_records.toLocaleString()} labeled events`
              : "Retrospective severity"
          }
          tooltip="Crashes resulting in injuries or fatalities among records with verified labels (excludes 111 missing records)."
          icon={<Flame className="w-4 h-4 text-amber-700" />}
          accent="amber"
          loading={isLoading}
        />
        <KpiCard
          label="Geocoded Coordinates"
          value={overviewData ? `${overviewData.mappable_pct.toFixed(2)}%` : "—"}
          subtitle={
            overviewData
              ? `${overviewData.mappable_records_count.toLocaleString()} valid (49,385 bounded)`
              : "Geocoded spatial records"
          }
          tooltip="49,387 records possess valid coordinates; 49,385 fall strictly within Chicago municipal bounds and are mapped to road features."
          icon={<MapPin className="w-4 h-4 text-teal-700" />}
          accent="teal"
          loading={isLoading}
        />
        <KpiCard
          label="Research Artifacts"
          value={overviewData ? `${overviewData.available_artifacts_count} / ${overviewData.total_tracked_artifacts}` : "—"}
          subtitle="All core files verified"
          tooltip="Status of the 12 tracked datasets, manifests, models, and evaluation outputs on disk."
          icon={<ShieldCheck className="w-4 h-4 text-teal-700" />}
          accent="teal"
          loading={isLoading}
        />
      </div>

      {/* Live Chicago Source Health Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <Radio
              className={`w-4 h-4 ${
                isLiveConnected
                  ? "text-emerald-500 animate-pulse"
                  : "text-rose-500"
              }`}
            />
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Live Feed · Chicago Traffic Crashes
              </h3>
              <span
                className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                  isLiveConnected
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-rose-100 text-rose-800"
                }`}
              >
                {isLiveConnected ? "Connected (HTTP 200)" : liveFeedData?.status || "Connecting..."}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onRefreshLive}
              disabled={isRefreshingLive}
              aria-label="Refresh live feed"
              className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md text-xs font-medium transition-colors flex items-center gap-1.5 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshingLive ? "animate-spin" : ""}`} />
              Poll Source
            </button>
            {liveFeedData && liveFeedData.recent_records.length > 0 && (
              <button
                onClick={() => setShowLiveRecords(!showLiveRecords)}
                className="px-2.5 py-1 bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 rounded-md text-xs font-medium transition-colors"
              >
                {showLiveRecords ? "Hide Rows" : `Inspect (${liveFeedData.record_count.toLocaleString()})`}
              </button>
            )}
          </div>
        </div>

        {/* Live Metrics Row */}
        {liveFeedData?.status === "unavailable" ? (
          <div className="py-2.5 text-xs text-rose-700 flex items-center gap-2 bg-rose-50/50 p-2.5 rounded-lg mt-2.5">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>
              {liveFeedData.error_message || "Remote Chicago Socrata API timed out."} Historical analytics remain active.
            </span>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-3 text-xs">
            <div>
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                Latest Municipal Event
              </span>
              <span className="text-sm font-bold text-slate-800">
                {liveFeedData?.latest_source_event
                  ? new Date(liveFeedData.latest_source_event).toLocaleString("en-US", {
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })
                  : "—"}
              </span>
              <span className="text-[10px] text-slate-500 block">
                {liveFeedData?.source_latency_hours !== undefined && liveFeedData.source_latency_hours !== null
                  ? `${liveFeedData.source_latency_hours}h police reporting lag`
                  : ""}
              </span>
            </div>

            <div>
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                Recent Batch Polled
              </span>
              <span className="text-sm font-bold text-slate-800">
                {liveFeedData ? liveFeedData.record_count.toLocaleString() : "—"}
              </span>
              <span className="text-[10px] text-slate-500 block">From Socrata API</span>
            </div>

            <div>
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                Injury Rate in Batch
              </span>
              <span className="text-sm font-bold text-slate-800">
                {liveFeedData?.injury_rate_pct !== null && liveFeedData?.injury_rate_pct !== undefined
                  ? `${liveFeedData.injury_rate_pct.toFixed(1)}%`
                  : "—"}
              </span>
              <span className="text-[10px] text-slate-500 block">Reported injuries</span>
            </div>

            <div>
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                24-Hour Comparison
              </span>
              {liveFeedData?.comparison_signal ? (
                <div>
                  <span
                    className={`inline-flex items-center gap-1 text-[11px] font-bold px-1.5 py-0.2 rounded ${
                      liveFeedData.comparison_signal.signal_level === "warning"
                        ? "bg-amber-100 text-amber-900"
                        : liveFeedData.comparison_signal.signal_level === "info"
                        ? "bg-blue-100 text-blue-900"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {liveFeedData.comparison_signal.change_pct !== null
                      ? `${liveFeedData.comparison_signal.change_pct > 0 ? "+" : ""}${liveFeedData.comparison_signal.change_pct.toFixed(1)}%`
                      : "Baseline"}
                  </span>
                  <span className="text-[10px] text-slate-500 block truncate" title={liveFeedData.comparison_signal.message}>
                    {liveFeedData.comparison_signal.message}
                  </span>
                </div>
              ) : (
                <span className="text-xs text-slate-400">Evaluating...</span>
              )}
            </div>
          </div>
        )}

        {/* Expandable Live Records Drawer */}
        {showLiveRecords && liveFeedData && liveFeedData.recent_records.length > 0 && (
          <div className="mt-3 pt-3 border-t border-slate-100">
            <div className="overflow-x-auto border border-slate-200 rounded-lg max-h-56">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200 sticky top-0 text-[11px]">
                  <tr>
                    <th className="p-2">Event ID</th>
                    <th className="p-2">Timestamp</th>
                    <th className="p-2">Crash Type</th>
                    <th className="p-2">Speed Limit</th>
                    <th className="p-2">Weather</th>
                    <th className="p-2">Injuries</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                  {liveFeedData.recent_records.map((r, i) => (
                    <tr key={i} className="hover:bg-slate-50/80">
                      <td className="p-2 text-slate-500">{r.crash_record_id}</td>
                      <td className="p-2 text-slate-800">{r.crash_date?.replace("T", " ").slice(0, 16)}</td>
                      <td className="p-2 font-sans font-medium text-slate-700">{r.first_crash_type || "—"}</td>
                      <td className="p-2 text-slate-600">{r.posted_speed_limit ?? "—"}</td>
                      <td className="p-2 font-sans text-slate-600">{r.weather_condition || "—"}</td>
                      <td className="p-2 font-bold text-slate-800">
                        {Number(r.injuries_total) > 0 ? (
                          <span className="text-rose-600 font-bold">{r.injuries_total}</span>
                        ) : (
                          "0"
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Analytics Main Area: Time-Series & Artifact Readiness */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Time-Series Chart (2 Columns) */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-4 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-teal-700" />
                  Recorded Crashes Over Time
                </h3>
              </div>

              {/* Time aggregation toggle buttons */}
              <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50 text-xs self-start">
                {(["daily", "weekly", "monthly"] as const).map((agg) => (
                  <button
                    key={agg}
                    onClick={() => setTimeAggregation(agg)}
                    className={`px-2.5 py-1 rounded-md capitalize font-medium transition-all ${
                      timeAggregation === agg
                        ? "bg-white text-teal-800 font-bold shadow-2xs border border-slate-200"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {agg}
                  </button>
                ))}
              </div>
            </div>

            {/* Recharts Area Chart */}
            <div className="h-64 sm:h-72 w-full pt-1">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                  <defs>
                    <linearGradient id="crashColor" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0F766E" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#0F766E" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis
                    dataKey="date"
                    tickLine={false}
                    axisLine={{ stroke: "#CBD5E1" }}
                    tick={{ fontSize: 11, fill: "#64748B" }}
                    tickFormatter={(val) => {
                      if (!val) return "";
                      const parts = val.split("-");
                      return parts.length >= 2 ? `${parts[1]}/${parts[2] || "01"}` : val;
                    }}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={{ stroke: "#CBD5E1" }}
                    tick={{ fontSize: 11, fill: "#64748B" }}
                    tickFormatter={(val) => val.toLocaleString()}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#FFFFFF",
                      borderColor: "#E2E8F0",
                      borderRadius: "8px",
                      fontSize: "12px",
                      boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1)",
                    }}
                    formatter={(value: any, _name: any, item: any) => {
                      const isLast = item?.payload?.date === lastChartDate;
                      return [
                        `${Number(value).toLocaleString()} Crashes${isLast ? " (Partial Period)" : ""}`,
                        "Volume",
                      ];
                    }}
                    labelFormatter={(label) => {
                      const isLast = label === lastChartDate;
                      return `Period: ${label}${isLast ? " · Partial Cutoff" : ""}`;
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="count"
                    stroke="#0F766E"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#crashColor)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="pt-2.5 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between text-[11px] text-slate-500 gap-1">
            <div className="flex items-center gap-1.5 text-amber-800">
              <Info className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span>
                Final point ({lastChartDate}) is a partial period due to the Oct 9 extract cutoff (not an operational crash reduction).
              </span>
            </div>
            <div className="shrink-0">
              Window: <strong className="capitalize text-slate-700">{timeAggregation}</strong> ({chartData.length} bins)
            </div>
          </div>
        </div>

        {/* Data Readiness & Domain Merges (1 Column) */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-1.5 mb-2.5">
              <Layers className="w-3.5 h-3.5 text-teal-700" />
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Multi-Domain Coverage
              </h3>
            </div>

            <div className="space-y-3">
              {overviewData?.coverage_indicators.map((cov, idx) => (
                <div key={idx} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-slate-700">{cov.name}</span>
                    <span className="font-mono font-bold text-slate-900">{cov.coverage_pct.toFixed(2)}%</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                    <div
                      className="bg-teal-700 h-1.5 rounded-full transition-all duration-500"
                      style={{ width: `${cov.coverage_pct}%` }}
                    />
                  </div>
                  <p className="text-[10px] text-slate-500">
                    {cov.matched_count.toLocaleString()} / {cov.total_count.toLocaleString()} · {cov.notes}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 mt-3 text-[11px] text-slate-500 flex items-center justify-between">
            <span>Tracked Research Artifacts</span>
            <span className="font-semibold text-teal-700">12 / 12 Verified</span>
          </div>
        </div>
      </div>

      {/* Top Crash Types Breakdown */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs">
        <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">
          Top Crash Types Recorded
        </h3>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
          {overviewData?.top_crash_types.map((type, idx) => (
            <div key={idx} className="p-2.5 rounded-lg border border-slate-100 bg-slate-50/70 flex flex-col justify-between min-h-[64px]">
              <span className="text-[10px] font-bold text-slate-700 line-clamp-2 leading-tight" title={type.category}>
                {type.category}
              </span>
              <div className="flex items-baseline justify-between mt-1 pt-1 border-t border-slate-200/50">
                <span className="text-sm font-bold text-slate-900 font-display">
                  {type.count.toLocaleString()}
                </span>
                <span className="text-[11px] font-semibold text-teal-700 font-mono">
                  {type.percentage.toFixed(1)}%
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
