import React, { useEffect, useState } from "react";
import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ZAxis,
} from "recharts";
import {
  AlertTriangle,
  ArrowDown,
  ArrowRightLeft,
  ArrowUp,
  ArrowUpDown,
  BarChart2,
  ChevronDown,
  ChevronUp,
  Database,
  RefreshCw,
  Search,
  ShieldAlert,
  Sliders,
  TrendingUp,
} from "lucide-react";
import { analyticsApi } from "../services/analyticsApi";
import {
  ColumnCompletenessResponse,
  CrossDomainResponse,
  VariableMetadata,
} from "../types/analytics";

export const CrossDomainPage: React.FC = () => {
  // Variables & Data States
  const [variables, setVariables] = useState<VariableMetadata[]>([]);
  const [varX, setVarX] = useState<string>("posted_speed_limit");
  const [varY, setVarY] = useState<string>("injuries_total");
  const [sampleLimit, setSampleLimit] = useState<number>(1500);

  const [analysisData, setAnalysisData] = useState<CrossDomainResponse | null>(null);
  const [completenessData, setCompletenessData] = useState<ColumnCompletenessResponse | null>(null);

  // UI state
  const [isLoadingAnalysis, setIsLoadingAnalysis] = useState<boolean>(true);
  const [isLoadingCompleteness, setIsLoadingCompleteness] = useState<boolean>(true);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [completenessFilter, setCompletenessFilter] = useState<string>("");
  const [domainFilter, setDomainFilter] = useState<string>("ALL");
  const [missingnessSeverity, setMissingnessSeverity] = useState<"ALL" | "HIGH" | "MODERATE" | "COMPLETE">("ALL");
  const [sortField, setSortField] = useState<"missing_pct" | "column_name" | "valid_count" | "domain">("missing_pct");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [showMethodology, setShowMethodology] = useState<boolean>(false);

  // Load available variables on mount
  useEffect(() => {
    const fetchVariables = async () => {
      try {
        const vars = await analyticsApi.getCrossDomainVariables();
        setVariables(vars);
      } catch (err: any) {
        console.error("Failed to load variables:", err);
      }
    };
    fetchVariables();
    loadCompleteness();
  }, []);

  const loadAnalysis = async () => {
    if (!varX || !varY || varX === varY) {
      setAnalysisError("Select two distinct variables for cross-domain association.");
      return;
    }

    setIsLoadingAnalysis(true);
    setAnalysisError(null);
    try {
      const data = await analyticsApi.getCrossDomainData(varX, varY, sampleLimit);
      setAnalysisData(data);
    } catch (err: any) {
      setAnalysisError(err.message || "Failed to compute cross-domain analysis.");
    } finally {
      setIsLoadingAnalysis(false);
    }
  };

  const loadCompleteness = async () => {
    setIsLoadingCompleteness(true);
    try {
      const data = await analyticsApi.getColumnCompleteness();
      setCompletenessData(data);
    } catch (err: any) {
      console.error("Failed to load completeness data:", err);
    } finally {
      setIsLoadingCompleteness(false);
    }
  };

  useEffect(() => {
    if (varX && varY && varX !== varY) {
      loadAnalysis();
    }
  }, [varX, varY, sampleLimit]);

  const handleSwapVariables = () => {
    const temp = varX;
    setVarX(varY);
    setVarY(temp);
  };

  const handleSort = (field: "missing_pct" | "column_name" | "valid_count" | "domain") => {
    if (sortField === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortOrder(field === "column_name" || field === "domain" ? "asc" : "desc");
    }
  };

  // Helper for correlation badge
  const getCorrelationBadge = (r: number) => {
    const absR = Math.abs(r);
    let label = "Negligible (|r| < 0.1)";
    let color = "bg-slate-100 text-slate-700 border-slate-200";

    if (absR >= 0.5) {
      label = r > 0 ? "Strong Positive (r ≥ 0.5)" : "Strong Negative (r ≤ -0.5)";
      color = "bg-emerald-100 text-emerald-800 border-emerald-200";
    } else if (absR >= 0.3) {
      label = r > 0 ? "Moderate Positive (0.3 ≤ r < 0.5)" : "Moderate Negative (-0.5 < r ≤ -0.3)";
      color = "bg-teal-100 text-teal-800 border-teal-200";
    } else if (absR >= 0.1) {
      label = r > 0 ? "Weak Positive (0.1 ≤ r < 0.3)" : "Weak Negative (-0.3 < r ≤ -0.1)";
      color = "bg-blue-100 text-blue-800 border-blue-200";
    }

    return (
      <span className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${color}`}>
        {label}
      </span>
    );
  };

  // Filtered completeness table rows
  const filteredColumns = completenessData?.columns.filter((col) => {
    const matchesText =
      col.column_name.toLowerCase().includes(completenessFilter.toLowerCase()) ||
      col.domain.toLowerCase().includes(completenessFilter.toLowerCase());
    const matchesDomain = domainFilter === "ALL" || col.domain === domainFilter;
    let matchesSeverity = true;
    if (missingnessSeverity === "HIGH") {
      matchesSeverity = col.missing_pct > 50;
    } else if (missingnessSeverity === "MODERATE") {
      matchesSeverity = col.missing_pct > 5 && col.missing_pct <= 50;
    } else if (missingnessSeverity === "COMPLETE") {
      matchesSeverity = col.missing_pct <= 5;
    }
    return matchesText && matchesDomain && matchesSeverity;
  }) || [];

  const sortedColumns = [...filteredColumns].sort((a, b) => {
    let comparison = 0;
    if (sortField === "column_name") {
      comparison = a.column_name.localeCompare(b.column_name);
    } else if (sortField === "domain") {
      comparison = a.domain.localeCompare(b.domain);
    } else if (sortField === "valid_count") {
      comparison = a.valid_count - b.valid_count;
    } else {
      comparison = a.missing_pct - b.missing_pct;
    }
    return sortOrder === "asc" ? comparison : -comparison;
  });

  const domainsList = completenessData
    ? Array.from(new Set(completenessData.columns.map((c) => c.domain)))
    : [];

  return (
    <div className="p-5 lg:p-6 max-w-[1600px] mx-auto space-y-4">
      {/* Scope & Causality Notice Banner */}
      <div className="bg-amber-50/90 border border-amber-200/90 rounded-lg p-3 text-xs text-amber-950 flex flex-col gap-1.5 shadow-2xs">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-medium">
            <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0" />
            <span>
              <strong>Research Integrity Notice:</strong> Correlation measures statistical association, not causal impact. Observations are daily aggregates from Midway Airport; no synthetic values are imputed.
            </span>
          </div>
          <button
            onClick={() => setShowMethodology(!showMethodology)}
            className="text-[11px] font-semibold text-amber-800 hover:text-amber-950 flex items-center gap-0.5 shrink-0 px-2 py-0.5 rounded hover:bg-amber-100/60 transition-colors"
          >
            {showMethodology ? "Less" : "Methodology"}
            {showMethodology ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>

        {showMethodology && (
          <div className="pt-2 border-t border-amber-200/80 text-[11px] text-amber-900 leading-relaxed space-y-1">
            <p>
              • NOAA weather and OpenAQ PM2.5 readings reflect city-level daily station metrics and do not capture micro-climates at individual crash coordinates.
            </p>
            <p>
              • Incomplete observation dates are strictly omitted from pairwise analysis without synthetic value injection.
            </p>
            <p>
              • Linear trendlines are computed via first-degree least-squares polynomial fit (NumPy polyfit).
            </p>
          </div>
        )}
      </div>

      {/* Compact Variable Selector Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
            <Sliders className="w-3.5 h-3.5 text-teal-600" />
            Pairwise Variable Selection
          </div>
          <div className="flex items-center gap-3 text-xs">
            <label className="text-slate-500 flex items-center gap-1.5">
              <span className="font-semibold text-slate-700">Sample Limit:</span>
              <select
                value={sampleLimit}
                onChange={(e) => setSampleLimit(Number(e.target.value))}
                className="font-medium bg-slate-50 border border-slate-200 rounded-md px-2 py-0.5 text-slate-800 focus:outline-none focus:ring-1 focus:ring-teal-500"
              >
                <option value={500}>500 pts</option>
                <option value={1000}>1,000 pts</option>
                <option value={1500}>1,500 pts (Default)</option>
                <option value={2500}>2,500 pts</option>
                <option value={4000}>4,000 pts</option>
              </select>
            </label>
            <button
              onClick={loadAnalysis}
              disabled={isLoadingAnalysis}
              className="flex items-center gap-1 px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-white rounded-md font-semibold disabled:opacity-50 transition-colors shadow-2xs"
            >
              <RefreshCw className={`w-3 h-3 ${isLoadingAnalysis ? "animate-spin" : ""}`} />
              Recalculate
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-9 gap-3 items-center">
          {/* Variable X */}
          <div className="md:col-span-4 space-y-1">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
              X-Axis (Independent)
            </label>
            <select
              value={varX}
              onChange={(e) => setVarX(e.target.value)}
              className="w-full text-xs font-semibold bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-900 focus:outline-none focus:ring-1 focus:ring-teal-500"
            >
              {variables.map((v) => (
                <option key={v.id} value={v.id} disabled={v.id === varY}>
                  [{v.domain}] {v.label} ({v.unit})
                </option>
              ))}
            </select>
          </div>

          {/* Swap Button */}
          <div className="md:col-span-1 flex justify-center pt-3 md:pt-4">
            <button
              onClick={handleSwapVariables}
              title="Swap X and Y variables"
              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 hover:text-slate-900 transition-colors shadow-2xs"
            >
              <ArrowRightLeft className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Variable Y */}
          <div className="md:col-span-4 space-y-1">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
              Y-Axis (Dependent)
            </label>
            <select
              value={varY}
              onChange={(e) => setVarY(e.target.value)}
              className="w-full text-xs font-semibold bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-900 focus:outline-none focus:ring-1 focus:ring-teal-500"
            >
              {variables.map((v) => (
                <option key={v.id} value={v.id} disabled={v.id === varX}>
                  [{v.domain}] {v.label} ({v.unit})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Analytical Metrics KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Pearson r Card */}
        <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-2xs space-y-1.5">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center justify-between">
            <span>Pearson Correlation (r)</span>
            <TrendingUp className="w-3.5 h-3.5 text-teal-600" />
          </div>
          <div className="text-xl font-bold font-display text-slate-900">
            {analysisData?.pearson_r !== undefined ? analysisData.pearson_r.toFixed(4) : "—"}
          </div>
          <div>
            {analysisData?.pearson_r !== undefined && getCorrelationBadge(analysisData.pearson_r)}
          </div>
        </div>

        {/* R-Squared */}
        <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-2xs space-y-1.5">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center justify-between">
            <span>Variance Explained (R²)</span>
            <BarChart2 className="w-3.5 h-3.5 text-teal-600" />
          </div>
          <div className="text-xl font-bold font-display text-slate-900">
            {analysisData?.r_squared !== undefined ? (analysisData.r_squared * 100).toFixed(2) + "%" : "—"}
          </div>
          <div className="text-[11px] text-slate-500 font-mono">
            R² = {analysisData?.r_squared !== undefined ? analysisData.r_squared.toFixed(4) : "—"}
          </div>
        </div>

        {/* Valid Sample */}
        <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-2xs space-y-1.5">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center justify-between">
            <span>Valid Sample (N)</span>
            <Database className="w-3.5 h-3.5 text-teal-600" />
          </div>
          <div className="text-xl font-bold font-display text-slate-900">
            {analysisData?.valid_sample_n?.toLocaleString() ?? "—"}
          </div>
          <div className="text-[11px] text-slate-500">
            {analysisData?.missing_rate_pct !== undefined
              ? `${analysisData.missing_rate_pct.toFixed(2)}% excluded for missingness`
              : "—"}
          </div>
        </div>

        {/* Linear Model Fit */}
        <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-2xs space-y-1.5">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center justify-between">
            <span>Linear Fit (OLS)</span>
            <Sliders className="w-3.5 h-3.5 text-teal-600" />
          </div>
          <div
            className="text-xs font-bold font-mono text-slate-900 truncate"
            title={
              analysisData
                ? `Y = ${analysisData.linear_slope.toFixed(4)}X ${
                    analysisData.linear_intercept >= 0 ? "+ " : "- "
                  }${Math.abs(analysisData.linear_intercept).toFixed(4)}`
                : undefined
            }
          >
            {analysisData
              ? `Y = ${analysisData.linear_slope.toFixed(4)}X ${
                  analysisData.linear_intercept >= 0 ? "+ " : "- "
                }${Math.abs(analysisData.linear_intercept).toFixed(4)}`
              : "—"}
          </div>
          <div className="text-[11px] text-slate-500">
            First-degree polynomial fit
          </div>
        </div>
      </div>

      {/* Main Scatter Plot Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-2.5 text-xs">
          <div>
            <h3 className="font-bold text-slate-900 flex items-center gap-2">
              Scatter Plot
              <span className="text-[11px] font-normal text-slate-500">
                ({analysisData?.sample_points.length.toLocaleString() || 0} points rendered)
              </span>
            </h3>
            <span className="text-[11px] text-slate-500">
              {analysisData?.stats_x.label} ({analysisData?.stats_x.unit}) vs. {analysisData?.stats_y.label} ({analysisData?.stats_y.unit})
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5 text-slate-600">
              <span className="w-2.5 h-2.5 rounded-full bg-teal-500" />
              Observations
            </span>
            <span className="flex items-center gap-1.5 text-slate-600">
              <span className="w-4 h-0.5 bg-rose-600" />
              Linear Trendline
            </span>
          </div>
        </div>

        {/* Scatter Chart Area */}
        <div className="h-[430px] w-full">
          {isLoadingAnalysis ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-400">
              <RefreshCw className="w-7 h-7 animate-spin text-teal-600 mb-2" />
              <div className="text-xs font-semibold">Computing bivariate association...</div>
            </div>
          ) : analysisError ? (
            <div className="h-full flex flex-col items-center justify-center text-rose-500">
              <AlertTriangle className="w-7 h-7 mb-2" />
              <div className="text-xs font-semibold">{analysisError}</div>
            </div>
          ) : analysisData ? (
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 15, right: 25, bottom: 15, left: 15 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                <XAxis
                  type="number"
                  dataKey="x"
                  name={analysisData.stats_x.label}
                  unit={analysisData.stats_x.unit ? ` ${analysisData.stats_x.unit}` : ""}
                  stroke="#64748B"
                  fontSize={11}
                  tickLine={false}
                />
                <YAxis
                  type="number"
                  dataKey="y"
                  name={analysisData.stats_y.label}
                  unit={analysisData.stats_y.unit ? ` ${analysisData.stats_y.unit}` : ""}
                  stroke="#64748B"
                  fontSize={11}
                  tickLine={false}
                />
                <ZAxis range={[25, 25]} />
                <Tooltip
                  cursor={{ strokeDasharray: "3 3" }}
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="bg-slate-900 text-white p-2.5 rounded-lg text-xs shadow-lg space-y-1">
                          <div className="font-semibold border-b border-white/20 pb-0.5">
                            Observation
                          </div>
                          <div>
                            {analysisData.stats_x.label}:{" "}
                            <strong>
                              {data.x} {analysisData.stats_x.unit}
                            </strong>
                          </div>
                          <div>
                            {analysisData.stats_y.label}:{" "}
                            <strong>
                              {data.y} {analysisData.stats_y.unit}
                            </strong>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Scatter
                  name="Observations"
                  data={analysisData.sample_points}
                  fill="#0D9488"
                  opacity={0.5}
                />
                {analysisData.trendline_points.length === 2 && (
                  <Scatter
                    name="Trendline"
                    data={analysisData.trendline_points}
                    line={{ stroke: "#E11D48", strokeWidth: 2 }}
                    shape={() => null as any}
                  />
                )}
              </ScatterChart>
            </ResponsiveContainer>
          ) : null}
        </div>
      </div>

      {/* Summary Distribution Comparison */}
      {analysisData && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs">
          <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-2xs space-y-2">
            <div className="font-bold uppercase tracking-wider text-teal-800 flex items-center justify-between">
              <span>{analysisData.stats_x.label}</span>
              <span className="text-[10px] bg-teal-50 px-2 py-0.5 rounded text-teal-700">
                {analysisData.stats_x.unit}
              </span>
            </div>
            <div className="grid grid-cols-5 gap-2 text-center pt-1">
              <div className="bg-slate-50 p-1.5 rounded-lg">
                <div className="text-[9px] text-slate-400 font-bold uppercase">Mean</div>
                <div className="text-xs font-semibold text-slate-800">{analysisData.stats_x.mean}</div>
              </div>
              <div className="bg-slate-50 p-1.5 rounded-lg">
                <div className="text-[9px] text-slate-400 font-bold uppercase">Std Dev</div>
                <div className="text-xs font-semibold text-slate-800">{analysisData.stats_x.std}</div>
              </div>
              <div className="bg-slate-50 p-1.5 rounded-lg">
                <div className="text-[9px] text-slate-400 font-bold uppercase">Min</div>
                <div className="text-xs font-semibold text-slate-800">{analysisData.stats_x.min}</div>
              </div>
              <div className="bg-slate-50 p-1.5 rounded-lg">
                <div className="text-[9px] text-slate-400 font-bold uppercase">Max</div>
                <div className="text-xs font-semibold text-slate-800">{analysisData.stats_x.max}</div>
              </div>
              <div className="bg-slate-50 p-1.5 rounded-lg">
                <div className="text-[9px] text-slate-400 font-bold uppercase">Missing</div>
                <div className="text-xs font-semibold text-slate-800">{analysisData.stats_x.missing_pct}%</div>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-2xs space-y-2">
            <div className="font-bold uppercase tracking-wider text-teal-800 flex items-center justify-between">
              <span>{analysisData.stats_y.label}</span>
              <span className="text-[10px] bg-teal-50 px-2 py-0.5 rounded text-teal-700">
                {analysisData.stats_y.unit}
              </span>
            </div>
            <div className="grid grid-cols-5 gap-2 text-center pt-1">
              <div className="bg-slate-50 p-1.5 rounded-lg">
                <div className="text-[9px] text-slate-400 font-bold uppercase">Mean</div>
                <div className="text-xs font-semibold text-slate-800">{analysisData.stats_y.mean}</div>
              </div>
              <div className="bg-slate-50 p-1.5 rounded-lg">
                <div className="text-[9px] text-slate-400 font-bold uppercase">Std Dev</div>
                <div className="text-xs font-semibold text-slate-800">{analysisData.stats_y.std}</div>
              </div>
              <div className="bg-slate-50 p-1.5 rounded-lg">
                <div className="text-[9px] text-slate-400 font-bold uppercase">Min</div>
                <div className="text-xs font-semibold text-slate-800">{analysisData.stats_y.min}</div>
              </div>
              <div className="bg-slate-50 p-1.5 rounded-lg">
                <div className="text-[9px] text-slate-400 font-bold uppercase">Max</div>
                <div className="text-xs font-semibold text-slate-800">{analysisData.stats_y.max}</div>
              </div>
              <div className="bg-slate-50 p-1.5 rounded-lg">
                <div className="text-[9px] text-slate-400 font-bold uppercase">Missing</div>
                <div className="text-xs font-semibold text-slate-800">{analysisData.stats_y.missing_pct}%</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Dataset Completeness & Missingness Audit Table */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-slate-100 pb-2.5">
          <div className="flex items-center gap-1.5">
            <Database className="w-3.5 h-3.5 text-teal-600" />
            <h3 className="font-bold text-xs uppercase tracking-wider text-slate-900">
              Dataset Completeness Audit ({completenessData?.total_columns || 33} columns)
            </h3>
          </div>

          {/* Table Filters */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2 top-2" />
              <input
                type="text"
                placeholder="Search columns..."
                value={completenessFilter}
                onChange={(e) => setCompletenessFilter(e.target.value)}
                className="text-xs pl-7 pr-2.5 py-1 bg-slate-50 border border-slate-200 rounded-md text-slate-800 focus:outline-none focus:ring-1 focus:ring-teal-500 w-36"
              />
            </div>

            <select
              value={domainFilter}
              onChange={(e) => setDomainFilter(e.target.value)}
              className="text-xs px-2 py-1 bg-slate-50 border border-slate-200 rounded-md text-slate-800 focus:outline-none focus:ring-1 focus:ring-teal-500"
            >
              <option value="ALL">All Domains</option>
              {domainsList.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Quick Audit Metrics Summary */}
        {completenessData && (
          <div className="flex flex-wrap items-center gap-2 text-[11px] pt-0.5">
            <button
              onClick={() => setMissingnessSeverity("ALL")}
              className={`px-2 py-0.5 rounded-md font-medium border transition-colors ${
                missingnessSeverity === "ALL"
                  ? "bg-slate-900 text-white border-slate-900 shadow-2xs"
                  : "bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200"
              }`}
            >
              All Columns ({completenessData.total_columns})
            </button>
            <button
              onClick={() => setMissingnessSeverity(missingnessSeverity === "HIGH" ? "ALL" : "HIGH")}
              className={`px-2 py-0.5 rounded-md font-medium border transition-colors ${
                missingnessSeverity === "HIGH"
                  ? "bg-rose-700 text-white border-rose-700 shadow-2xs"
                  : "bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100"
              }`}
            >
              High Missingness &gt;50% ({completenessData.columns.filter((c) => c.missing_pct > 50).length})
            </button>
            <button
              onClick={() => setMissingnessSeverity(missingnessSeverity === "MODERATE" ? "ALL" : "MODERATE")}
              className={`px-2 py-0.5 rounded-md font-medium border transition-colors ${
                missingnessSeverity === "MODERATE"
                  ? "bg-amber-700 text-white border-amber-700 shadow-2xs"
                  : "bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100"
              }`}
            >
              Moderate 5–50% ({completenessData.columns.filter((c) => c.missing_pct > 5 && c.missing_pct <= 50).length})
            </button>
            <button
              onClick={() => setMissingnessSeverity(missingnessSeverity === "COMPLETE" ? "ALL" : "COMPLETE")}
              className={`px-2 py-0.5 rounded-md font-medium border transition-colors ${
                missingnessSeverity === "COMPLETE"
                  ? "bg-teal-700 text-white border-teal-700 shadow-2xs"
                  : "bg-teal-50 text-teal-700 border-teal-200 hover:bg-teal-100"
              }`}
            >
              Complete ≥95% ({completenessData.columns.filter((c) => c.missing_pct <= 5).length})
            </button>
          </div>
        )}

        {/* Scrollable Completeness Table */}
        {isLoadingCompleteness ? (
          <div className="py-8 flex flex-col items-center justify-center text-slate-400">
            <RefreshCw className="w-5 h-5 animate-spin text-teal-600 mb-1" />
            <div className="text-xs font-medium">Auditing feature completeness...</div>
          </div>
        ) : (
          <div className="overflow-x-auto max-h-80 border border-slate-200 rounded-lg">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-[10px] font-bold uppercase text-slate-500 sticky top-0 border-b border-slate-200">
                <tr>
                  <th
                    onClick={() => handleSort("column_name")}
                    className="py-2 px-3 cursor-pointer hover:text-slate-900 select-none"
                  >
                    <div className="flex items-center gap-1">
                      <span>Column</span>
                      {sortField === "column_name" ? (
                        sortOrder === "asc" ? <ArrowUp className="w-3 h-3 text-teal-600" /> : <ArrowDown className="w-3 h-3 text-teal-600" />
                      ) : (
                        <ArrowUpDown className="w-3 h-3 text-slate-400 opacity-60" />
                      )}
                    </div>
                  </th>
                  <th
                    onClick={() => handleSort("domain")}
                    className="py-2 px-3 cursor-pointer hover:text-slate-900 select-none"
                  >
                    <div className="flex items-center gap-1">
                      <span>Domain</span>
                      {sortField === "domain" ? (
                        sortOrder === "asc" ? <ArrowUp className="w-3 h-3 text-teal-600" /> : <ArrowDown className="w-3 h-3 text-teal-600" />
                      ) : (
                        <ArrowUpDown className="w-3 h-3 text-slate-400 opacity-60" />
                      )}
                    </div>
                  </th>
                  <th className="py-2 px-3">Type</th>
                  <th
                    onClick={() => handleSort("valid_count")}
                    className="py-2 px-3 text-right cursor-pointer hover:text-slate-900 select-none"
                  >
                    <div className="flex items-center justify-end gap-1">
                      <span>Valid</span>
                      {sortField === "valid_count" ? (
                        sortOrder === "asc" ? <ArrowUp className="w-3 h-3 text-teal-600" /> : <ArrowDown className="w-3 h-3 text-teal-600" />
                      ) : (
                        <ArrowUpDown className="w-3 h-3 text-slate-400 opacity-60" />
                      )}
                    </div>
                  </th>
                  <th
                    onClick={() => handleSort("missing_pct")}
                    className="py-2 px-3 text-right cursor-pointer hover:text-slate-900 select-none"
                  >
                    <div className="flex items-center justify-end gap-1">
                      <span>Missing</span>
                      {sortField === "missing_pct" ? (
                        sortOrder === "asc" ? <ArrowUp className="w-3 h-3 text-teal-600" /> : <ArrowDown className="w-3 h-3 text-teal-600" />
                      ) : (
                        <ArrowUpDown className="w-3 h-3 text-slate-400 opacity-60" />
                      )}
                    </div>
                  </th>
                  <th
                    onClick={() => handleSort("missing_pct")}
                    className="py-2 px-3 text-right cursor-pointer hover:text-slate-900 select-none"
                  >
                    <div className="flex items-center justify-end gap-1">
                      <span>Missing %</span>
                      {sortField === "missing_pct" ? (
                        sortOrder === "asc" ? <ArrowUp className="w-3 h-3 text-teal-600" /> : <ArrowDown className="w-3 h-3 text-teal-600" />
                      ) : (
                        <ArrowUpDown className="w-3 h-3 text-slate-400 opacity-60" />
                      )}
                    </div>
                  </th>
                  <th className="py-2 px-3 w-36">Completeness</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sortedColumns.map((col) => {
                  const isHighMissing = col.missing_pct > 50;
                  const isModerateMissing = col.missing_pct > 5 && col.missing_pct <= 50;
                  const isSupportedVar = variables.some((v) => v.id === col.column_name);
                  return (
                    <tr key={col.column_name} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-1.5 px-3 font-mono font-medium text-slate-900">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span>{col.column_name}</span>
                          {isSupportedVar && (
                            <span className="text-[9px] font-sans font-semibold px-1 py-0.2 rounded bg-teal-50 text-teal-700 border border-teal-200">
                              Pairwise
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-1.5 px-3">
                        <span className="inline-block px-1.5 py-0.2 rounded text-[10px] font-medium bg-slate-100 text-slate-700">
                          {col.domain}
                        </span>
                      </td>
                      <td className="py-1.5 px-3 text-slate-500 font-mono text-[10px]">
                        {col.data_type}
                      </td>
                      <td className="py-1.5 px-3 text-right font-semibold text-slate-800">
                        {col.valid_count.toLocaleString()}
                      </td>
                      <td className="py-1.5 px-3 text-right text-slate-500">
                        {col.missing_count.toLocaleString()}
                      </td>
                      <td className="py-1.5 px-3 text-right font-bold">
                        <span
                          className={
                            isHighMissing
                              ? "text-rose-600"
                              : isModerateMissing
                              ? "text-amber-600"
                              : "text-emerald-700"
                          }
                        >
                          {col.missing_pct.toFixed(2)}%
                        </span>
                      </td>
                      <td className="py-1.5 px-3">
                        <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden flex">
                          <div
                            className={`h-full ${
                              isHighMissing
                                ? "bg-rose-500"
                                : isModerateMissing
                                ? "bg-amber-400"
                                : "bg-teal-600"
                            }`}
                            style={{ width: `${100 - col.missing_pct}%` }}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
