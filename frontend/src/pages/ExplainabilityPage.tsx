import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  FileText,
  Info,
  RefreshCw,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { analyticsApi } from "../services/analyticsApi";
import {
  FeatureSummaryItem,
  FeatureSummaryPoint,
  IndividualPredictionExplanation,
  ModelExplainabilityResponse,
} from "../types/analytics";

export const ExplainabilityPage: React.FC = () => {
  const [data, setData] = useState<ModelExplainabilityResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Visualization A filter
  const [selectedGroup, setSelectedGroup] = useState<string>("all");

  // Visualization B hover tooltip
  const [hoveredPoint, setHoveredPoint] = useState<{
    feature: string;
    point: FeatureSummaryPoint;
    x: number;
    y: number;
  } | null>(null);

  // Visualization C selected record
  const [selectedRecordIndex, setSelectedRecordIndex] = useState<number>(18); // Default to Record #19 (high-risk turning crash)

  const loadExplainability = async () => {
    setIsLoading(true);
    try {
      const res = await analyticsApi.getModelExplainability();
      setData(res);
      setError(null);
    } catch (err: any) {
      setError(err.message || "Failed to load model explainability artifacts.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadExplainability();
  }, []);

  if (isLoading) {
    return (
      <div className="p-12 text-center text-slate-400">
        <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-3 text-teal-600" />
        <p className="text-sm font-medium">Loading verified Random Forest evaluation and SHAP artifacts...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-8 max-w-3xl mx-auto text-center">
        <div className="bg-rose-50 border border-rose-200 text-rose-800 p-6 rounded-xl text-sm">
          <p className="font-bold mb-1">Failed to load model explainability artifacts</p>
          <p className="text-xs">{error}</p>
          <button
            onClick={loadExplainability}
            className="mt-4 px-4 py-2 bg-rose-600 text-white rounded-lg text-xs font-semibold hover:bg-rose-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  // --- Visualization A Helpers ---
  const filteredFeatures = data.top_features.filter((f) => {
    if (selectedGroup === "all") return true;
    return f.feature_group === selectedGroup;
  });
  const maxGlobalShap = Math.max(...data.top_features.map((f) => f.mean_absolute_shap));

  // --- Visualization B Helpers ---
  const summaryPlotItems: FeatureSummaryItem[] = data.summary_plot || [];
  // Find global min and max SHAP in the summary plot for scaling
  let minSummaryShap = -0.2;
  let maxSummaryShap = 0.1;
  if (summaryPlotItems.length > 0) {
    const allShaps = summaryPlotItems.flatMap((item) => item.points.map((p) => p.shap_value));
    if (allShaps.length > 0) {
      minSummaryShap = Math.min(...allShaps, -0.05);
      maxSummaryShap = Math.max(...allShaps, 0.05);
      // Give 10% padding
      const range = maxSummaryShap - minSummaryShap;
      minSummaryShap -= range * 0.05;
      maxSummaryShap += range * 0.05;
    }
  }

  // Coordinate mapping for SVG (width 740, height per row ~34)
  const svgWidth = 740;
  const labelWidth = 240;
  const plotWidth = svgWidth - labelWidth - 30; // 470px
  const zeroX = labelWidth + ((0 - minSummaryShap) / (maxSummaryShap - minSummaryShap)) * plotWidth;

  const mapShapToX = (val: number) => {
    return labelWidth + ((val - minSummaryShap) / (maxSummaryShap - minSummaryShap)) * plotWidth;
  };

  // --- Visualization C Helpers ---
  const individualRecords: IndividualPredictionExplanation[] = data.individual_predictions || [];
  const currentRecord = individualRecords[selectedRecordIndex] || individualRecords[0] || null;

  const maxLocalContrib = currentRecord
    ? Math.max(...currentRecord.top_contributions.map((c) => Math.abs(c.shap_value)), 0.01)
    : 0.1;

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            Explainable AI & Risk Attribution
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Interpreting feature influence on retrospective crash injury severity using verified Tree SHAP attributions
          </p>
        </div>
        <button
          onClick={loadExplainability}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors shadow-2xs"
          title="Refresh explainability data from backend"
        >
          <RefreshCw className="w-3.5 h-3.5 text-slate-500" />
          <span>Refresh Data</span>
        </button>
      </div>

      {/* Critical Scientific Boundary Alert */}
      <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200/80 rounded-xl p-4 shadow-xs">
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-900 space-y-1">
            <div className="font-bold text-sm tracking-tight text-amber-950 flex items-center gap-2">
              <span>Scientific Protocol: Retrospective Injury Severity Analysis</span>
              <span className="text-[10px] bg-amber-200/70 text-amber-900 px-2 py-0.5 rounded font-mono font-semibold">
                P(Injury | Crash Occurred)
              </span>
            </div>
            <p className="leading-relaxed">
              This model evaluates bodily injury likelihood conditional upon a vehicular collision having already taken
              place (<span className="font-mono font-bold">injuries_total &gt; 0</span>). It is{" "}
              <strong>NOT a prospective future-crash risk forecasting model</strong> and does not predict when or where a
              collision will occur.
            </p>
            <p className="text-amber-800 text-[11px]">
              Zero target leakage: No post-impact consequence variables (hospitalization, vehicle damage cost, or death
              counts) are used in the feature matrix.
            </p>
          </div>
        </div>
      </div>

      {/* Key Model Overview & Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs p-4">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Model & Architecture</span>
          <div className="text-sm font-bold text-slate-900 mt-1">{data.model_name}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {data.metrics.n_features} base features · scikit-learn
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs p-4">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Holdout Evaluation</span>
          <div className="text-sm font-bold text-teal-700 mt-1">
            F1: {data.metrics.test_f1.toFixed(3)}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            Acc: {(data.metrics.test_accuracy * 100).toFixed(1)}% · AUC: {data.metrics.test_roc_auc.toFixed(3)}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs p-4">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Decision Threshold</span>
          <div className="text-sm font-bold text-slate-800 mt-1 font-mono">
            τ = {data.metrics.selected_threshold.toFixed(2)}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            Recall: {(data.metrics.test_recall * 100).toFixed(1)}% on holdout
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs p-4">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Holdout Test Set</span>
          <div className="text-sm font-bold text-slate-800 mt-1 font-mono">
            {data.dataset_split.test_records.toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            of {data.dataset_split.total_records.toLocaleString()} total extract
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* VISUALIZATION A: GLOBAL FEATURE IMPORTANCE                                 */}
      {/* ========================================================================= */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-5 space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-teal-600" />
              A. Global Feature Importance
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Mean absolute SHAP value (|SHAP|): average magnitude of feature influence on predicted log-odds across the
              holdout test records.
            </p>
          </div>

          {/* Category Filter Pills */}
          <div className="flex flex-wrap items-center gap-1 text-xs bg-slate-100 p-1 rounded-lg">
            {["all", "Crash Type", "Temporal / Speed", "Lighting", "Infrastructure", "OSM Network"].map((grp) => (
              <button
                key={grp}
                onClick={() => setSelectedGroup(grp)}
                className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors ${
                  selectedGroup === grp
                    ? "bg-white text-slate-900 shadow-xs font-semibold"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                {grp}
              </button>
            ))}
          </div>
        </div>

        {/* Bar chart */}
        <div className="space-y-2 pt-1">
          {filteredFeatures.length === 0 ? (
            <p className="text-xs text-slate-400 py-4 text-center">No features match the selected category.</p>
          ) : (
            filteredFeatures.map((f) => {
              const barWidth = Math.max(3, Math.round((f.mean_absolute_shap / maxGlobalShap) * 100));

              return (
                <div key={f.feature} className="p-2.5 rounded-lg bg-slate-50/70 border border-slate-100 text-xs">
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] text-slate-400 w-5">#{f.importance_rank}</span>
                      <span className="font-semibold text-slate-900">{f.feature_clean}</span>
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-200 text-slate-600 font-medium">
                        {f.feature_group}
                      </span>
                    </div>
                    <span className="font-mono text-teal-700 font-bold">
                      {f.mean_absolute_shap.toFixed(4)}
                    </span>
                  </div>

                  <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-teal-500 to-teal-600 rounded-full transition-all duration-300"
                      style={{ width: `${barWidth}%` }}
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* VISUALIZATION B: SHAP SUMMARY PLOT                                         */}
      {/* ========================================================================= */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-5 space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <FileText className="w-4 h-4 text-indigo-600" />
              B. SHAP Summary Plot
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Shows how model features influence predictions across the evaluated records.
            </p>
          </div>

          {/* Feature Value Legend */}
          <div className="flex items-center gap-2 text-xs">
            <span className="text-[11px] text-slate-500 font-medium">Feature Value:</span>
            <div className="flex items-center gap-1.5 bg-slate-50 px-2.5 py-1 rounded-md border border-slate-200">
              <span className="text-[10px] font-semibold text-sky-600">Low</span>
              <div className="w-16 h-2 rounded-full bg-gradient-to-r from-sky-500 via-purple-400 to-rose-500" />
              <span className="text-[10px] font-semibold text-rose-600">High</span>
            </div>
          </div>
        </div>

        {summaryPlotItems.length === 0 ? (
          <div className="p-8 text-center bg-slate-50 rounded-xl border border-slate-200 text-slate-500 text-xs">
            <Info className="w-5 h-5 mx-auto mb-1 text-slate-400" />
            <p className="font-semibold text-slate-700">Data unavailable</p>
            <p className="text-slate-400 mt-0.5">
              Genuine sample-level SHAP distribution records are not available on disk.
            </p>
          </div>
        ) : (
          <div className="relative overflow-x-auto">
            <svg
              viewBox={`0 0 ${svgWidth} ${summaryPlotItems.length * 36 + 40}`}
              className="w-full h-auto text-xs select-none"
              style={{ minWidth: "600px" }}
            >
              {/* Zero divider line (SHAP = 0) */}
              <line
                x1={zeroX}
                y1={10}
                x2={zeroX}
                y2={summaryPlotItems.length * 36 + 10}
                stroke="#cbd5e1"
                strokeWidth={1.5}
                strokeDasharray="4 3"
              />

              {/* Zero label */}
              <text x={zeroX} y={summaryPlotItems.length * 36 + 26} textAnchor="middle" fill="#64748b" fontSize="10" fontWeight="600">
                0.0 (Neutral)
              </text>
              <text x={labelWidth + 20} y={summaryPlotItems.length * 36 + 26} textAnchor="start" fill="#0284c7" fontSize="10">
                ← Decreases Injury Risk
              </text>
              <text x={svgWidth - 20} y={summaryPlotItems.length * 36 + 26} textAnchor="end" fill="#e11d48" fontSize="10">
                Increases Injury Risk →
              </text>

              {/* Feature rows */}
              {summaryPlotItems.map((item, rowIdx) => {
                const rowY = 24 + rowIdx * 36;

                return (
                  <g key={item.feature}>
                    {/* Background row highlight */}
                    <rect
                      x={4}
                      y={rowY - 14}
                      width={svgWidth - 8}
                      height={28}
                      fill={rowIdx % 2 === 0 ? "#f8fafc" : "transparent"}
                      rx={4}
                    />

                    {/* Feature Label */}
                    <text
                      x={labelWidth - 12}
                      y={rowY + 4}
                      textAnchor="end"
                      fill="#1e293b"
                      fontSize="11"
                      fontWeight="600"
                    >
                      {item.feature_clean}
                    </text>

                    {/* Horizontal guideline */}
                    <line
                      x1={labelWidth}
                      y1={rowY}
                      x2={svgWidth - 20}
                      y2={rowY}
                      stroke="#f1f5f9"
                      strokeWidth={1}
                    />

                    {/* Genuine data points for this feature across the 20 evaluated records */}
                    {item.points.map((pt, ptIdx) => {
                      const cx = mapShapToX(pt.shap_value);
                      // Deterministic small vertical spread so overlapping points don't fully occlude
                      const jitterY = ((ptIdx % 5) - 2) * 2.5;
                      const cy = rowY + jitterY;

                      // Color based on feature_level_num (0.0 to 1.0)
                      // Low: Sky-600 (#0284c7), High: Rose-600 (#e11d48), Mid: Purple-500 (#a855f7)
                      let fillColor = "#a855f7";
                      if (pt.feature_level === "Low") fillColor = "#0284c7";
                      else if (pt.feature_level === "High") fillColor = "#e11d48";

                      return (
                        <circle
                          key={pt.record_id}
                          cx={cx}
                          cy={cy}
                          r={4.5}
                          fill={fillColor}
                          fillOpacity={0.8}
                          stroke="#ffffff"
                          strokeWidth={1}
                          className="cursor-pointer transition-transform hover:scale-150"
                          onMouseEnter={(e) => {
                            const rect = e.currentTarget.getBoundingClientRect();
                            setHoveredPoint({
                              feature: item.feature_clean,
                              point: pt,
                              x: rect.left,
                              y: rect.top,
                            });
                          }}
                          onMouseLeave={() => setHoveredPoint(null)}
                        />
                      );
                    })}
                  </g>
                );
              })}
            </svg>

            {/* Hover Tooltip */}
            {hoveredPoint && (
              <div
                className="fixed z-50 pointer-events-none bg-slate-900 text-white text-[11px] px-3 py-2 rounded-lg shadow-lg -translate-x-1/2 -translate-y-full -mt-2 space-y-0.5 border border-slate-700"
                style={{ left: hoveredPoint.x, top: hoveredPoint.y }}
              >
                <div className="font-bold text-teal-300">
                  Record #{hoveredPoint.point.record_id} · {hoveredPoint.feature}
                </div>
                <div>
                  SHAP Contribution:{" "}
                  <span className="font-mono font-bold">
                    {hoveredPoint.point.shap_value > 0 ? "+" : ""}
                    {hoveredPoint.point.shap_value.toFixed(4)}
                  </span>
                </div>
                <div className="text-slate-300">
                  Feature Value:{" "}
                  <span className="font-semibold text-white">
                    {hoveredPoint.point.feature_level} ({hoveredPoint.point.feature_value})
                  </span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* VISUALIZATION C: INDIVIDUAL PREDICTION EXPLANATION                          */}
      {/* ========================================================================= */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-5 space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              C. Individual Prediction Explanation
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Inspect how specific local features increase (rose) or decrease (teal) injury likelihood for a selected crash record.
            </p>
          </div>

          {/* Record Selector Dropdown */}
          {individualRecords.length > 0 && (
            <div className="flex items-center gap-2">
              <label htmlFor="record-select" className="text-xs font-semibold text-slate-600">
                Select Test Record:
              </label>
              <select
                id="record-select"
                value={selectedRecordIndex}
                onChange={(e) => setSelectedRecordIndex(Number(e.target.value))}
                className="text-xs bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-teal-500"
              >
                {individualRecords.map((rec, idx) => (
                  <option key={rec.record_id} value={idx}>
                    Record #{rec.record_id.toString().padStart(2, "0")} — {rec.primary_crash_type} (P={(rec.predicted_probability * 100).toFixed(0)}%)
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {individualRecords.length === 0 || !currentRecord ? (
          <div className="p-8 text-center bg-slate-50 rounded-xl border border-slate-200 text-slate-500 text-xs">
            <Info className="w-5 h-5 mx-auto mb-1 text-slate-400" />
            <p className="font-semibold text-slate-700">Data unavailable</p>
            <p className="text-slate-400 mt-0.5">
              Genuine local SHAP contributions are not available on disk.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Record Summary Banner */}
            <div className="bg-slate-50 rounded-lg border border-slate-200 p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="space-y-1">
                <div className="font-semibold text-slate-900 flex items-center gap-2">
                  <span>Record #{currentRecord.record_id}:</span>
                  <span className="font-bold text-slate-800">{currentRecord.primary_crash_type}</span>
                  <span className="text-[10px] text-slate-400">|</span>
                  <span className="text-slate-600">{currentRecord.roadway}</span>
                </div>
                <div className="text-[11px] text-slate-500 flex items-center gap-2">
                  <span>Lighting: {currentRecord.lighting}</span>
                  <span>•</span>
                  <span>Weather: {currentRecord.weather}</span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="text-right">
                  <div className="text-[10px] text-slate-400 font-semibold uppercase">Predicted P(Injury)</div>
                  <div className="text-base font-bold text-slate-900 font-mono">
                    {(currentRecord.predicted_probability * 100).toFixed(1)}%
                  </div>
                </div>

                <div
                  className={`px-3 py-1.5 rounded-lg border text-xs font-semibold ${
                    currentRecord.predicted_probability >= data.metrics.selected_threshold
                      ? "bg-rose-50 text-rose-800 border-rose-200"
                      : "bg-emerald-50 text-emerald-800 border-emerald-200"
                  }`}
                >
                  {currentRecord.classification}
                </div>
              </div>
            </div>

            {/* Local Contribution Diverging Chart */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 px-2 pb-1 border-b border-slate-100">
                <span>← Decreases Injury Likelihood</span>
                <span className="text-slate-400 font-mono text-[10px]">Zero Baseline</span>
                <span>Increases Injury Likelihood →</span>
              </div>

              {currentRecord.top_contributions.map((c) => {
                const absVal = Math.abs(c.shap_value);
                const barWidthPct = Math.min(100, Math.max(4, Math.round((absVal / maxLocalContrib) * 100)));
                const isPositive = c.shap_value > 0;

                return (
                  <div
                    key={c.feature}
                    className="p-2 rounded-lg bg-slate-50/60 border border-slate-100 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="w-56 shrink-0">
                      <div className="font-semibold text-slate-800">{c.feature_clean}</div>
                      <div className="text-[10px] text-slate-400 flex items-center gap-1">
                        <span>{c.feature_group}</span>
                        <span>•</span>
                        {isPositive ? (
                          <span className="text-rose-600 inline-flex items-center gap-0.5">
                            <ArrowUpRight className="w-3 h-3" /> Elevates Risk
                          </span>
                        ) : (
                          <span className="text-teal-600 inline-flex items-center gap-0.5">
                            <ArrowDownRight className="w-3 h-3" /> Lowers Risk
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Diverging Bar Area */}
                    <div className="flex-1 flex items-center gap-2">
                      {/* Left side: Negative SHAP */}
                      <div className="flex-1 flex justify-end">
                        {!isPositive && (
                          <div
                            className="h-3.5 bg-gradient-to-l from-teal-500 to-teal-600 rounded-l transition-all duration-300"
                            style={{ width: `${barWidthPct}%` }}
                          />
                        )}
                      </div>

                      {/* Center zero divider */}
                      <div className="w-0.5 h-6 bg-slate-300 shrink-0" />

                      {/* Right side: Positive SHAP */}
                      <div className="flex-1 flex justify-start">
                        {isPositive && (
                          <div
                            className="h-3.5 bg-gradient-to-r from-rose-500 to-rose-600 rounded-r transition-all duration-300"
                            style={{ width: `${barWidthPct}%` }}
                          />
                        )}
                      </div>
                    </div>

                    {/* Numeric Value */}
                    <div className="w-16 shrink-0 text-right font-mono font-bold text-xs">
                      <span className={isPositive ? "text-rose-700" : "text-teal-700"}>
                        {isPositive ? "+" : ""}
                        {c.shap_value.toFixed(4)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Scientific Governance Caveats */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-5 space-y-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
          <ShieldAlert className="w-4 h-4 text-emerald-600" />
          Explainability Governance & Interpretive Boundary
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs text-slate-600">
          {data.scientific_caveats.map((cav, idx) => (
            <div key={idx} className="flex items-start gap-2 p-2.5 bg-slate-50 rounded-lg border border-slate-100">
              <div className="w-1.5 h-1.5 rounded-full bg-teal-500 shrink-0 mt-1.5" />
              <span>{cav}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
