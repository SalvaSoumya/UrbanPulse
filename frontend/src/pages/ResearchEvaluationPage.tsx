import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  BarChart2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Database,
  FileCheck,
  FileText,
  GitBranch,
  RefreshCw,
  Scale,
  ShieldAlert,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Wind,
} from "lucide-react";
import { analyticsApi } from "../services/analyticsApi";
import { ResearchEvaluationData } from "../types/analytics";

export const ResearchEvaluationPage: React.FC = () => {
  const [data, setData] = useState<ResearchEvaluationData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedModelFamily, setSelectedModelFamily] = useState<string>("Random Forest");
  const [activeTab, setActiveTab] = useState<
    "overview" | "integration" | "retrospective" | "prospective" | "validation" | "reproducibility"
  >("overview");

  // Collapsible panel states for secondary details
  const [showMappingScopeDetails, setShowMappingScopeDetails] = useState<boolean>(false);
  const [showThresholdDetails, setShowThresholdDetails] = useState<boolean>(false);
  const [showProspectiveDetails, setShowProspectiveDetails] = useState<boolean>(false);
  const [showProtocolLedger, setShowProtocolLedger] = useState<boolean>(false);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const res = await analyticsApi.getResearchEvaluation();
      setData(res);
      setError(null);
    } catch (err: any) {
      setError(err.message || "Failed to load research evaluation benchmarks.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[500px] text-slate-500">
        <RefreshCw className="w-8 h-8 animate-spin text-teal-600 mb-3" />
        <p className="text-sm font-medium text-slate-700">Loading Comparative Research Evaluations...</p>
        <p className="text-xs text-slate-400 mt-1">
          Aggregating verified experiment outputs, statistical audits, and integration benchmarks
        </p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-8 max-w-4xl mx-auto">
        <div className="p-6 bg-rose-50 border border-rose-200 rounded-xl text-rose-800">
          <div className="flex items-center gap-3 mb-2">
            <AlertCircle className="w-5 h-5 text-rose-600" />
            <h3 className="font-semibold text-rose-900">Research Evaluation Data Unavailable</h3>
          </div>
          <p className="text-sm text-rose-700 mb-4">{error || "No data returned from backend."}</p>
          <button
            onClick={loadData}
            className="px-4 py-2 bg-rose-600 text-white text-xs font-semibold rounded-lg hover:bg-rose-700 transition"
          >
            Retry Loading
          </button>
        </div>
      </div>
    );
  }

  // Filter Experiment A models for selected model family
  const filteredExpAModels = data.experiment_a_retrospective.filter(
    (m) => m.model.toLowerCase() === selectedModelFamily.toLowerCase()
  );

  // Best model in selected family
  const bestExpAModel = [...filteredExpAModels].sort((a, b) => b.test_f1 - a.test_f1)[0];

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 font-sans">
      {/* Top Banner: Research Question & Core Empirical Verdict */}
      <div className="bg-gradient-to-br from-[#10243A] via-[#142E45] to-[#0D1D2D] rounded-2xl p-6 text-white shadow-xl border border-teal-500/20 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-teal-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-wrap items-center justify-between gap-4 mb-4 pb-4 border-b border-white/10">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-teal-500/20 text-teal-300 border border-teal-500/40">
                Controlled Research Evaluation
              </span>
              <span className="text-xs text-slate-400">Fixed Chronological Holdout Protocol (N = 9,855)</span>
            </div>
            <h1 className="text-xl font-bold tracking-tight text-white">
              Research Evaluation & Comparative Analysis
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={loadData}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium text-slate-200 transition"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Re-sync Artifacts
            </button>
          </div>
        </div>

        {/* The Research Question */}
        <div className="mb-5 bg-white/[0.04] p-3.5 rounded-xl border border-white/5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-teal-400 mb-1 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            Core Research Hypothesis
          </div>
          <p className="text-sm font-medium italic text-slate-200">
            "{data.core_research_question}"
          </p>
        </div>

        {/* Dual Verdict Cards: Integration Reliability vs Predictive Utility */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          {/* Panel 1: Data Integration & Governance */}
          <div className="bg-slate-900/70 rounded-xl p-4 border border-emerald-500/30 flex flex-col justify-between space-y-3">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <div className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                  Data Integration & Governance: Verified
                </div>
              </div>
              <div className="text-sm font-bold text-white mb-2 leading-snug">
                {data.executive_verdict.integration_reliability.verdict}
              </div>
              <ul className="space-y-1.5 text-slate-300">
                <li className="flex items-start gap-1.5">
                  <span className="text-emerald-400 font-bold">•</span>
                  <span>
                    <strong>Autonomous Schema Mapping:</strong> 74.1% accuracy with 100% precision (0 false positives), reaching 100% with human-in-the-loop review on labelled benchmark.
                  </span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="text-emerald-400 font-bold">•</span>
                  <span>
                    <strong>Row Multiplication Defense:</strong> Pre-join cardinality guard completely blocked +16,286 unintended rows during stress testing (0 extra rows admitted).
                  </span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="text-emerald-400 font-bold">•</span>
                  <span>
                    <strong>Cryptographic Provenance:</strong> Automated SHA-256 manifests establish full data lineage across all four source domains.
                  </span>
                </li>
              </ul>
            </div>
          </div>

          {/* Panel 2: Predictive Utility & Feature Value */}
          <div className="bg-slate-900/70 rounded-xl p-4 border border-amber-500/30 flex flex-col justify-between space-y-3">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <Scale className="w-4 h-4 text-amber-400" />
                <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
                  Predictive Utility & Feature Value: Empirical Nuance
                </div>
              </div>
              <div className="text-sm font-bold text-white mb-2 leading-snug">
                {data.executive_verdict.predictive_utility.verdict}
              </div>
              <ul className="space-y-1.5 text-slate-300">
                <li className="flex items-start gap-1.5">
                  <span className="text-amber-400 font-bold">•</span>
                  <span>
                    <strong>Crash Circumstances Dominate:</strong> Collision type, speed limit, lighting, hour, and coordinates explain the vast majority of injury variance (F1: 0.4824, ROC-AUC: 0.7861).
                  </span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="text-amber-400 font-bold">•</span>
                  <span>
                    <strong>Roadway Features (OSM):</strong> Yields a modest threshold-dependent F1 improvement (+0.0148, p = 0.0010, paired bootstrap 95% CI [+0.0055, +0.0243]), but ROC-AUC gain is non-significant (+0.0007, 95% CI [-0.0015, +0.0030], p = 0.5710). McNemar discordance is non-significant (p = 0.0846).
                  </span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="text-amber-400 font-bold">•</span>
                  <span>
                    <strong>Environmental Features (Null Result):</strong> Daily citywide station weather and PM2.5 produce zero statistically significant gain (ΔF1 = -0.0012, 95% CI spans zero; 152–153 unique dates across 48,599 crashes).
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto text-xs font-semibold">
        <button
          onClick={() => setActiveTab("overview")}
          className={`px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
            activeTab === "overview"
              ? "bg-[#10243A] text-white shadow-xs"
              : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
          }`}
        >
          Overview & Executive Summary
        </button>
        <button
          onClick={() => setActiveTab("integration")}
          className={`px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
            activeTab === "integration"
              ? "bg-[#10243A] text-white shadow-xs"
              : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
          }`}
        >
          Integration Comparison
        </button>
        <button
          onClick={() => setActiveTab("retrospective")}
          className={`px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
            activeTab === "retrospective"
              ? "bg-[#10243A] text-white shadow-xs"
              : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
          }`}
        >
          Injury Severity Models
        </button>
        <button
          onClick={() => setActiveTab("prospective")}
          className={`px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
            activeTab === "prospective"
              ? "bg-[#10243A] text-white shadow-xs"
              : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
          }`}
        >
          Prospective Crash Pilot
        </button>
        <button
          onClick={() => setActiveTab("validation")}
          className={`px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
            activeTab === "validation"
              ? "bg-[#10243A] text-white shadow-xs"
              : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
          }`}
        >
          Statistical Audit
        </button>
        <button
          onClick={() => setActiveTab("reproducibility")}
          className={`px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
            activeTab === "reproducibility"
              ? "bg-[#10243A] text-white shadow-xs"
              : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
          }`}
        >
          Protocol & Reproducibility
        </button>
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: OVERVIEW & EXECUTIVE SUMMARY */}
      {/* ========================================================================= */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          {/* Executive Scorecard */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs space-y-1">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center justify-between">
                <span>Autonomous Mapping</span>
                <Database className="w-3.5 h-3.5 text-teal-600" />
              </div>
              <div className="text-2xl font-bold font-display text-slate-900">
                {((data.integration_comparison.find((r) => r.approach.includes("Autonomous"))?.accuracy ?? 0.7407) * 100).toFixed(1)}%
              </div>
              <div className="text-xs text-slate-600">
                Precision 1.000 (0 false positives); reaches 100% with human review on curated 27-column benchmark.
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs space-y-1">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center justify-between">
                <span>Retrospective Injury F1</span>
                <BarChart2 className="w-3.5 h-3.5 text-teal-600" />
              </div>
              <div className="text-2xl font-bold font-display text-teal-700">
                {data.experiment_a_retrospective.find((m) => m.model === "Random Forest" && m.tier.includes("OSM"))?.test_f1.toFixed(4) ?? "0.4971"}
              </div>
              <div className="text-xs text-slate-600">
                Random Forest champion with OSM road features (Holdout N = 9,855, threshold 0.59; +0.0148 vs baseline 0.4824).
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs space-y-1">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center justify-between">
                <span>Environmental Feature Impact</span>
                <Wind className="w-3.5 h-3.5 text-amber-600" />
              </div>
              <div className="text-2xl font-bold font-display text-slate-700">Null Gain</div>
              <div className="text-xs text-slate-600">
                ΔF1 = -0.0012 (95% CI [-0.0107, +0.0088] spans zero; 152–153 unique dates across 48,599 crashes).
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs space-y-1">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center justify-between">
                <span>Prospective Crash Pilot</span>
                <Clock className="w-3.5 h-3.5 text-indigo-600" />
              </div>
              <div className="text-2xl font-bold font-display text-slate-900">
                {data.experiment_b_prospective.models[0]?.test_f1.toFixed(4) ?? "0.5630"}
              </div>
              <div className="text-xs text-slate-600">
                Random Forest reference (t = 0.40, +0.1208 vs persistence; tuned: 0.5596; pilot file: 0.5639 at t = 0.38; exploratory).
              </div>
            </div>
          </div>

          {/* Core Findings Summary Card */}
          <div className="bg-white rounded-xl shadow-2xs border border-slate-200 p-5 space-y-3">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <Scale className="w-4 h-4 text-teal-600" />
              Summary of Defensible Research Findings
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-slate-700">
              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-100 space-y-1.5">
                <span className="font-bold text-slate-900 block text-xs">
                  1. Integration Reliability
                </span>
                <p className="leading-relaxed">
                  Agentic schema mapping resolves semantic aliases without guessing (precision 1.000). Cardinality guards prevent severe join multiplication (+16,286 rows avoided), ensuring genuine 1:1 incident integrity with verified SHA-256 provenance.
                </p>
              </div>

              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-100 space-y-1.5">
                <span className="font-bold text-slate-900 block text-xs">
                  2. Injury Severity Prediction
                </span>
                <p className="leading-relaxed">
                  Basic crash circumstances account for almost all predictive signal (F1 = 0.4824). Adding topological roadway metrics yields a modest, statistically supported F1 shift (+0.0148, p = 0.0010), but discriminative ranking (ROC-AUC) shows no significant change (p = 0.5710), and McNemar discordance is non-significant (p = 0.0846).
                </p>
              </div>

              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-100 space-y-1.5">
                <span className="font-bold text-slate-900 block text-xs">
                  3. Environmental Null Finding
                </span>
                <p className="leading-relaxed">
                  Single-station daily weather and PM2.5 aggregates from Midway Airport do not improve injury severity classification. Joined dataset rows are repeated mappings of 152–153 unique dates, not independent spatial microclimates.
                </p>
              </div>
            </div>

            {/* Quick Navigation Action Grid */}
            <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mr-1">
                Explore Details:
              </span>
              <button
                onClick={() => setActiveTab("integration")}
                className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-md text-xs font-medium transition"
              >
                Integration Comparison →
              </button>
              <button
                onClick={() => setActiveTab("retrospective")}
                className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-md text-xs font-medium transition"
              >
                Injury Severity Models →
              </button>
              <button
                onClick={() => setActiveTab("validation")}
                className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-md text-xs font-medium transition"
              >
                Statistical Significance Audit →
              </button>
              <button
                onClick={() => setActiveTab("prospective")}
                className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-md text-xs font-medium transition"
              >
                Prospective Pilot →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: INTEGRATION COMPARISON & ENVIRONMENTAL AUDIT */}
      {/* ========================================================================= */}
      {activeTab === "integration" && (
        <div className="space-y-6">
          {/* Integration Benchmark Table */}
          <div className="bg-white rounded-xl shadow-2xs border border-slate-200 overflow-hidden">
            <div className="p-5 border-b border-slate-100 bg-slate-50/50 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <Database className="w-4 h-4 text-teal-600" />
                  <h2 className="font-bold text-slate-900 text-sm">
                    Integration Comparison: Agent-Assisted vs. Conventional Baselines
                  </h2>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Evaluated on 27 labelled schema-mapping test columns and 50,000 real Chicago crash records
                </p>
              </div>
              <span className="text-[11px] font-semibold text-slate-600 bg-slate-100 px-2.5 py-1 rounded border border-slate-200">
                Ground-Truth Labelled Benchmark
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100/75 border-b border-slate-200 text-slate-600 font-semibold">
                    <th className="py-2.5 px-4">Approach</th>
                    <th className="py-2.5 px-3">Mapping Accuracy</th>
                    <th className="py-2.5 px-3">Precision</th>
                    <th className="py-2.5 px-3">Recall</th>
                    <th className="py-2.5 px-3">F1 Score</th>
                    <th className="py-2.5 px-3">Row Multiplication Guard</th>
                    <th className="py-2.5 px-3">Approval Gate</th>
                    <th className="py-2.5 px-3">Provenance Manifest</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.integration_comparison.map((row, idx) => {
                    const isAgentApproved = row.approach.includes("Approved");
                    const isConventional = row.approach.includes("Conventional");
                    return (
                      <tr
                        key={idx}
                        className={`hover:bg-slate-50/80 transition ${
                          isAgentApproved ? "bg-teal-50/30" : isConventional ? "bg-rose-50/20" : ""
                        }`}
                      >
                        <td className="py-3 px-4 font-semibold text-slate-800">
                          <div className="flex items-center gap-2">
                            {isConventional ? (
                              <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                            ) : (
                              <span className="w-2 h-2 rounded-full bg-teal-500 shrink-0" />
                            )}
                            <span>{row.approach}</span>
                          </div>
                          {row.details && (
                            <div className="text-[11px] font-normal text-slate-500 mt-0.5">
                              {row.details}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3 font-mono font-medium">
                          {(row.accuracy * 100).toFixed(1)}%
                        </td>
                        <td className="py-3 px-3 font-mono font-medium">
                          {row.precision.toFixed(3)}
                        </td>
                        <td className="py-3 px-3 font-mono font-medium" title={isConventional ? "7 TP / 23 positive targets = 0.3043" : undefined}>
                          {row.recall.toFixed(3)}
                        </td>
                        <td className="py-3 px-3 font-mono font-bold text-slate-900">
                          {row.f1.toFixed(3)}
                        </td>
                        <td className="py-3 px-3">
                          {row.unintended_row_multiplication > 0 ? (
                            <span className="inline-flex items-center gap-1 font-semibold text-rose-600 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                              <AlertTriangle className="w-3 h-3" />
                              +{row.unintended_row_multiplication.toLocaleString()} rows (Faulty)
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                              <CheckCircle2 className="w-3 h-3" />
                              0 extra rows (Strict Guard)
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-slate-600">
                          {row.manual_approval_required ? (
                            <span className="text-teal-700 font-medium">Human Gate Preserved</span>
                          ) : (
                            <span className="text-slate-400">None</span>
                          )}
                        </td>
                        <td className="py-3 px-3">
                          {row.provenance_generated ? (
                            <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                              <FileCheck className="w-3.5 h-3.5 text-emerald-600" />
                              SHA-256 Validated
                            </span>
                          ) : (
                            <span className="text-slate-400">Not generated</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Collapsible Methodology & Scope Notes */}
            <div className="p-4 border-t border-slate-100 bg-slate-50/50 text-xs">
              <button
                onClick={() => setShowMappingScopeDetails(!showMappingScopeDetails)}
                className="flex items-center gap-1.5 font-bold text-slate-700 hover:text-slate-900 transition"
              >
                <span>Methodological Details on Integration Benchmark</span>
                {showMappingScopeDetails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>

              {showMappingScopeDetails && (
                <div className="mt-3 space-y-2 text-slate-600 leading-relaxed border-t border-slate-200 pt-3">
                  <p>
                    • <strong>Conventional Mapping Metrics:</strong> On the 27-column test suite (9 exact matches, 14 semantic aliases, 4 distractor columns), exact matching correctly maps 7 canonical columns and leaves 16 semantic aliases unmapped (True Positives = 7, False Negatives = 16, False Positives = 0). True recall is <strong>7 / 23 = 30.43% (0.304)</strong>, and F1 is <strong>0.4667</strong>. Precision is 1.000 because exact matching never makes false positive guesses.
                  </p>
                  <p>
                    • <strong>Benchmark Scope:</strong> The 100% human-approved score reflects human review of candidate aliases on this curated 27-column evaluation benchmark. It demonstrates the utility of proposing uncertain mappings for human sign-off rather than guessing, and should not be extrapolated to arbitrary real-world schemas without ongoing human review.
                  </p>
                  <p>
                    • <strong>Row Multiplication Stress Testing:</strong> In standard left joins, duplicate primary keys in foreign dimension tables cause silent row multiplication. Under synthetic duplicate key injection, unguarded joins inflated the 50,000 baseline dataset to 66,286 rows (+16,286 rows, a 32.57% error). The agent's pre-join cardinality safeguard detected duplicate timestamps and enforced many-to-one invariants, preserving exactly 50,000 records.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Environmental Source Audit */}
          <div className="bg-white rounded-xl shadow-2xs border border-slate-200 p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Wind className="w-4 h-4 text-teal-600" />
              <h2 className="font-bold text-slate-900 text-sm">
                Environmental Data Audit: Independent Observations vs. Crash Joins
              </h2>
            </div>
            <p className="text-xs text-slate-500">
              Methodological transparency: joined values across 50,000 crashes are repeated mappings of just 152–153 independent daily station observations from Midway Airport. They do not constitute independent microclimatic measurements.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Object.entries(data.environmental_audit).map(([key, audit]) => (
                <div key={key} className="p-4 rounded-xl border border-slate-200 bg-slate-50/70">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-bold text-slate-900 text-xs">{audit.source}</span>
                    <span className="text-[11px] font-semibold bg-teal-100 text-teal-800 px-2 py-0.5 rounded">
                      {audit.crash_match_rate_pct}% Matched
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs mb-3">
                    <div className="bg-white p-2.5 rounded border border-slate-100">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Independent Dates</span>
                      <span className="text-slate-800 font-mono font-bold text-sm">
                        {audit.independent_daily_observations} days
                      </span>
                    </div>
                    <div className="bg-white p-2.5 rounded border border-slate-100">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Observation Window</span>
                      <span className="text-slate-800 font-mono font-medium text-xs">
                        {audit.temporal_range}
                      </span>
                    </div>
                  </div>

                  <div className="text-[11px] text-slate-600 space-y-1 border-t border-slate-200/60 pt-2">
                    <div>
                      <span className="font-semibold text-slate-700">Spatial Coverage:</span> {audit.spatial_coverage}
                    </div>
                    <div>
                      <span className="font-semibold text-slate-700">Unmatched crashes:</span> {audit.unmatched_crashes.toLocaleString()} (due to range boundary or missing sensor date)
                    </div>
                    <div className="text-rose-700 font-medium">
                      <span className="font-semibold">Documented Limitation:</span> {audit.limitation}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: RETROSPECTIVE INJURY SEVERITY MODELS */}
      {/* ========================================================================= */}
      {activeTab === "retrospective" && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl shadow-2xs border border-slate-200 overflow-hidden">
            <div className="p-5 border-b border-slate-100 bg-slate-50/50 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <BarChart2 className="w-4 h-4 text-teal-600" />
                  <h2 className="font-bold text-slate-900 text-sm">
                    Retrospective Injury Severity Classification (Experiment A)
                  </h2>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Target: <span className="font-mono font-semibold text-slate-700">injury_occurred</span> (injuries_total &gt; 0) conditional upon a recorded crash report. Chronological holdout test partition (9,855 crashes, 18.66% positive rate).
                </p>
              </div>

              {/* Model family switcher */}
              <div className="flex items-center gap-2 bg-slate-200/80 p-1 rounded-lg">
                {["Random Forest", "Logistic Regression", "XGBoost"].map((family) => (
                  <button
                    key={family}
                    onClick={() => setSelectedModelFamily(family)}
                    className={`px-3 py-1 rounded-md text-xs font-semibold transition ${
                      selectedModelFamily === family
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {family}
                  </button>
                ))}
              </div>
            </div>

            {/* Model Reconciliation Callout: Champion vs Deployed Artifact */}
            <div className="p-4 bg-teal-50/70 border-b border-teal-100 text-xs text-slate-700 space-y-2">
              <div className="font-bold text-teal-900 flex items-center gap-1.5">
                <GitBranch className="w-3.5 h-3.5 text-teal-700" />
                Artifact Reconciliation: Benchmark Champion vs. Deployed Prediction Lab Model
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                <div className="bg-white p-3 rounded-lg border border-teal-200/80">
                  <span className="font-bold text-slate-900 block text-xs">
                    Research Benchmark Champion (final_model_comparison.csv)
                  </span>
                  <div className="font-mono text-[11px] text-slate-600 mt-1 space-y-0.5">
                    <div>Features (11): 9 crash + 2 OSM spatial (road distance, segment length)</div>
                    <div>Hyperparameters: n_estimators=250, min_samples_leaf=5 (regularized)</div>
                    <div>Calibrated Decision Threshold: <strong>0.59</strong></div>
                    <div className="font-bold text-teal-800">Test F1: 0.4971 | ROC-AUC: 0.7868</div>
                  </div>
                </div>

                <div className="bg-white p-3 rounded-lg border border-slate-200">
                  <span className="font-bold text-slate-900 block text-xs">
                    Deployed Prediction / SHAP Model (urbanpulse_rf_expanded_crash_osm.joblib)
                  </span>
                  <div className="font-mono text-[11px] text-slate-600 mt-1 space-y-0.5">
                    <div>Features (11): crash attributes + categorical road types (osm_highway_type, oneway)</div>
                    <div>Hyperparameters: n_estimators=300, min_samples_leaf=1 (for tree SHAP)</div>
                    <div>Calibrated Decision Threshold: <strong>0.47</strong></div>
                    <div className="font-bold text-slate-800">Test F1: 0.4547 | ROC-AUC: 0.7606</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Model Comparison Table across Feature Tiers */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100/75 border-b border-slate-200 text-slate-600 font-semibold">
                    <th className="py-2.5 px-4">Feature Set Tier</th>
                    <th className="py-2.5 px-3">Features</th>
                    <th className="py-2.5 px-3">Threshold</th>
                    <th className="py-2.5 px-3">Accuracy</th>
                    <th className="py-2.5 px-3">Precision</th>
                    <th className="py-2.5 px-3">Recall</th>
                    <th className="py-2.5 px-3">Test F1 (95% CI)</th>
                    <th className="py-2.5 px-3">ROC-AUC (95% CI)</th>
                    <th className="py-2.5 px-3">Avg Precision</th>
                    <th className="py-2.5 px-3">Δ F1 vs Crash-Only</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredExpAModels.map((m, idx) => {
                    const isBest = bestExpAModel && bestExpAModel.tier === m.tier;
                    const deltaPositive = m.delta_f1_vs_crash_only > 0;
                    return (
                      <tr
                        key={idx}
                        className={`hover:bg-slate-50 transition ${
                          isBest ? "bg-teal-50/40 font-medium" : ""
                        }`}
                      >
                        <td className="py-3 px-4 font-semibold text-slate-800 flex items-center gap-2">
                          {isBest && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-teal-600 text-white">
                              Best
                            </span>
                          )}
                          <span>{m.tier}</span>
                        </td>
                        <td className="py-3 px-3 font-mono">{m.n_features}</td>
                        <td className="py-3 px-3 font-mono text-slate-600">{m.threshold.toFixed(2)}</td>
                        <td className="py-3 px-3 font-mono">{(m.test_accuracy * 100).toFixed(1)}%</td>
                        <td className="py-3 px-3 font-mono">{m.test_precision.toFixed(3)}</td>
                        <td className="py-3 px-3 font-mono">{m.test_recall.toFixed(3)}</td>
                        <td className="py-3 px-3">
                          <span className="font-mono font-bold text-slate-900 block">{m.test_f1.toFixed(4)}</span>
                          <span className="font-mono text-[10px] text-slate-500">
                            [{m.f1_ci_95[0].toFixed(3)} – {m.f1_ci_95[1].toFixed(3)}]
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <span className="font-mono font-bold text-slate-900 block">{m.test_roc_auc.toFixed(4)}</span>
                          <span className="font-mono text-[10px] text-slate-500">
                            [{m.roc_auc_ci_95[0].toFixed(3)} – {m.roc_auc_ci_95[1].toFixed(3)}]
                          </span>
                        </td>
                        <td className="py-3 px-3 font-mono text-slate-700">{m.test_average_precision.toFixed(4)}</td>
                        <td className="py-3 px-3 font-mono">
                          {m.delta_f1_vs_crash_only === 0 ? (
                            <span className="text-slate-400">Baseline</span>
                          ) : deltaPositive ? (
                            <span className="text-emerald-600 font-semibold flex items-center gap-0.5">
                              <TrendingUp className="w-3 h-3" />
                              +{m.delta_f1_vs_crash_only.toFixed(4)}
                            </span>
                          ) : (
                            <span className="text-rose-600 font-semibold flex items-center gap-0.5">
                              <TrendingDown className="w-3 h-3" />
                              {m.delta_f1_vs_crash_only.toFixed(4)}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Confusion Matrices Grid */}
            <div className="p-5 border-t border-slate-100 bg-slate-50/30">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                Confusion Matrices on Holdout Test Partition (N = 9,855 Crashes)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                {filteredExpAModels.map((m, idx) => (
                  <div key={idx} className="bg-white p-3 rounded-lg border border-slate-200 text-xs">
                    <div className="font-bold text-slate-800 text-[11px] truncate mb-2" title={m.tier}>
                      {m.tier.split("(")[0]}
                    </div>
                    <div className="grid grid-cols-2 gap-1 text-center font-mono">
                      <div className="bg-emerald-50 text-emerald-800 p-1 rounded border border-emerald-100">
                        <div className="text-[9px] text-slate-400">TP</div>
                        <div className="font-bold">{m.confusion_matrix.tp}</div>
                      </div>
                      <div className="bg-rose-50 text-rose-800 p-1 rounded border border-rose-100">
                        <div className="text-[9px] text-slate-400">FP</div>
                        <div className="font-bold">{m.confusion_matrix.fp}</div>
                      </div>
                      <div className="bg-amber-50 text-amber-800 p-1 rounded border border-amber-100">
                        <div className="text-[9px] text-slate-400">FN</div>
                        <div className="font-bold">{m.confusion_matrix.fn}</div>
                      </div>
                      <div className="bg-slate-100 text-slate-800 p-1 rounded border border-slate-200">
                        <div className="text-[9px] text-slate-400">TN</div>
                        <div className="font-bold">{m.confusion_matrix.tn}</div>
                      </div>
                    </div>
                    <div className="text-[10px] text-slate-500 mt-2 text-center">
                      Threshold: <span className="font-semibold">{m.threshold.toFixed(2)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Collapsible Threshold Sensitivity Note */}
            <div className="p-4 border-t border-slate-100 bg-slate-50/50 text-xs">
              <button
                onClick={() => setShowThresholdDetails(!showThresholdDetails)}
                className="flex items-center gap-1.5 font-bold text-slate-700 hover:text-slate-900 transition"
              >
                <span>Understanding Threshold Sensitivity and the Crash-Only Jump</span>
                {showThresholdDetails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>

              {showThresholdDetails && (
                <div className="mt-3 space-y-2 text-slate-600 leading-relaxed border-t border-slate-200 pt-3">
                  <p>
                    • <strong>Why Crash-Only F1 is 0.3117:</strong> The crash-only model incorporates only 5 basic incident features (speed limit, weather, lighting, crash type, trafficway type). It excludes all temporal information (hour of day, day of week, month) and spatial coordinates. As a result, its discriminative capability is near chance (ROC-AUC 0.5312). Adding temporal features and coordinates in Tier 2 expands the feature space to 9 attributes, raising ROC-AUC to 0.7861 and calibrated F1 to 0.4824.
                  </p>
                  <p>
                    • <strong>Decision Threshold Selection:</strong> Thresholds were tuned strictly on the validation partition (7,884 records) to maximize validation F1, and then evaluated without modification on the holdout test set (9,855 records). Threshold-dependent metrics (precision, recall, F1, accuracy) shift with threshold choice, whereas ROC-AUC evaluates ranking across all possible thresholds.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 4: PROSPECTIVE NEXT-DAY CRASH OCCURRENCE PILOT */}
      {/* ========================================================================= */}
      {activeTab === "prospective" && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl shadow-2xs border border-slate-200 overflow-hidden">
            <div className="p-5 border-b border-slate-100 bg-slate-50/50 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-teal-600" />
                  <h2 className="font-bold text-slate-900 text-sm">
                    Prospective Next-Day Crash Occurrence Pilot (Experiment B)
                  </h2>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Target: Next-day crash occurrence in 0.01° grid cells (~1.1 km × 0.8 km) across 21,952 test grid-days.
                </p>
              </div>

              <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                Exploratory Pilot Only
              </span>
            </div>

            {/* Exploratory Warning Banner */}
            <div className="p-4 bg-amber-50/80 border-b border-amber-200/80 text-xs text-amber-900 flex items-start gap-3">
              <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold">Operational Research Caveat: </span>
                {data.experiment_b_prospective.status_notice} This is a retrospective exploration of spatio-temporal panel data, not an operationally validated municipal forecasting system.
              </div>
            </div>

            {/* Metric & Source Artifact Reconciliation Banner */}
            <div className="p-4 bg-slate-50 border-b border-slate-200 text-xs text-slate-700">
              <div className="flex items-center gap-1.5 font-bold text-slate-900 mb-2">
                <FileCheck className="w-4 h-4 text-teal-600" />
                <span>Source Artifact & Threshold Metric Reconciliation</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-[11px] leading-relaxed">
                <div className="bg-white p-3 rounded-lg border border-slate-200 space-y-1">
                  <div className="font-bold text-slate-900">Random Forest Reference</div>
                  <div className="text-slate-500">• Source: controlled_experiments_summary.json</div>
                  <div className="text-slate-500">• Test Cohort: 21,952 panel records (20% holdout)</div>
                  <div className="text-slate-700">• Calibrated Threshold: <strong>0.40</strong></div>
                  <div className="font-mono font-bold text-teal-800">• Test F1: 0.5630 | ROC-AUC: 0.7244</div>
                  <div className="text-emerald-700 font-semibold">• Δ F1 vs Persistence: +0.1208</div>
                </div>

                <div className="bg-white p-3 rounded-lg border border-slate-200 space-y-1">
                  <div className="font-bold text-slate-900">Random Forest Tuned</div>
                  <div className="text-slate-500">• Source: controlled_experiments_summary.json</div>
                  <div className="text-slate-500">• Test Cohort: 21,952 panel records (20% holdout)</div>
                  <div className="text-slate-700">• Calibrated Threshold: <strong>0.40</strong></div>
                  <div className="font-mono font-bold text-teal-800">• Test F1: 0.5596 | ROC-AUC: 0.7248</div>
                  <div className="text-emerald-700 font-semibold">• Δ F1 vs Persistence: +0.1174</div>
                </div>

                <div className="bg-white p-3 rounded-lg border border-slate-200 space-y-1">
                  <div className="font-bold text-slate-900">Validation-Tuned Pilot Run</div>
                  <div className="text-slate-500">• Source: future_crash_prediction_pilot.json</div>
                  <div className="text-slate-500">• Test Cohort: 21,952 panel records (20% holdout)</div>
                  <div className="text-slate-700">• Validation-Selected Threshold: <strong>0.38</strong></div>
                  <div className="font-mono font-bold text-teal-800">• Test F1: 0.5639 | ROC-AUC: 0.7228</div>
                  <div className="text-slate-600">• Precision: 0.4368 | Recall: 0.7952</div>
                </div>
              </div>
              <p className="mt-2 text-[11px] text-slate-500 italic">
                * Metric Reconciliation: The summary benchmark evaluates models at threshold 0.40 (reference F1 = 0.5630, tuned F1 = 0.5596), while the dedicated pilot file selects threshold 0.38 on the validation partition (F1 = 0.5639). Across all configurations on the identical 21,952 test panel records, Random Forest consistently yields F1 ~0.56, outperforming the naive persistence baseline (F1 = 0.4422) by +0.117 to +0.121.
              </p>
            </div>

            {/* Prospective Model Comparison Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100/75 border-b border-slate-200 text-slate-600 font-semibold">
                    <th className="py-2.5 px-4">Model / Baseline</th>
                    <th className="py-2.5 px-3">Threshold</th>
                    <th className="py-2.5 px-3">Test Records</th>
                    <th className="py-2.5 px-3">Accuracy</th>
                    <th className="py-2.5 px-3">Precision</th>
                    <th className="py-2.5 px-3">Recall</th>
                    <th className="py-2.5 px-3">Test F1 (95% CI)</th>
                    <th className="py-2.5 px-3">ROC-AUC (95% CI)</th>
                    <th className="py-2.5 px-3">Avg Precision</th>
                    <th className="py-2.5 px-3">Δ F1 vs Persistence</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.experiment_b_prospective.models.map((m, idx) => {
                    const isRF = m.model.includes("Random Forest");
                    const isPersistence = m.model.includes("Persistence");
                    return (
                      <tr
                        key={idx}
                        className={`hover:bg-slate-50 transition ${
                          isRF ? "bg-teal-50/30 font-medium" : isPersistence ? "bg-slate-50" : ""
                        }`}
                      >
                        <td className="py-3 px-4 font-semibold text-slate-800 flex items-center gap-2">
                          {isRF && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-teal-600 text-white">
                              Trained Pilot
                            </span>
                          )}
                          <span>{m.model}</span>
                        </td>
                        <td className="py-3 px-3 font-mono text-slate-600">{m.threshold.toFixed(2)}</td>
                        <td className="py-3 px-3 font-mono">{m.test_records.toLocaleString()}</td>
                        <td className="py-3 px-3 font-mono">{(m.test_accuracy * 100).toFixed(1)}%</td>
                        <td className="py-3 px-3 font-mono">{m.test_precision.toFixed(3)}</td>
                        <td className="py-3 px-3 font-mono">{m.test_recall.toFixed(3)}</td>
                        <td className="py-3 px-3">
                          <span className="font-mono font-bold text-slate-900 block">{m.test_f1.toFixed(4)}</span>
                          <span className="font-mono text-[10px] text-slate-500">
                            [{m.f1_ci_95[0].toFixed(3)} – {m.f1_ci_95[1].toFixed(3)}]
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <span className="font-mono font-bold text-slate-900 block">{m.test_roc_auc.toFixed(4)}</span>
                          <span className="font-mono text-[10px] text-slate-500">
                            [{m.roc_auc_ci_95[0].toFixed(3)} – {m.roc_auc_ci_95[1].toFixed(3)}]
                          </span>
                        </td>
                        <td className="py-3 px-3 font-mono text-slate-700">{m.test_average_precision.toFixed(4)}</td>
                        <td className="py-3 px-3 font-mono">
                          {m.delta_f1_vs_persistence !== undefined && m.delta_f1_vs_persistence !== null ? (
                            m.delta_f1_vs_persistence > 0 ? (
                              <span className="text-emerald-600 font-semibold flex items-center gap-0.5">
                                <TrendingUp className="w-3 h-3" />
                                +{m.delta_f1_vs_persistence.toFixed(4)}
                              </span>
                            ) : m.delta_f1_vs_persistence === 0 ? (
                              <span className="text-slate-400">Baseline</span>
                            ) : (
                              <span className="text-rose-600 font-semibold flex items-center gap-0.5">
                                <TrendingDown className="w-3 h-3" />
                                {m.delta_f1_vs_persistence.toFixed(4)}
                              </span>
                            )
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pilot Limitations */}
            <div className="p-4 bg-slate-50 border-t border-slate-100 text-xs">
              <button
                onClick={() => setShowProspectiveDetails(!showProspectiveDetails)}
                className="flex items-center gap-1.5 font-bold text-slate-700 hover:text-slate-900 transition mb-2"
              >
                <span>Defensible Research Limitations of Prospective Grid Pilot</span>
                {showProspectiveDetails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>

              {showProspectiveDetails && (
                <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 text-slate-600 pt-2 border-t border-slate-200">
                  {data.experiment_b_prospective.limitations.map((lim, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <span className="text-amber-500 font-bold">•</span>
                      <span>{lim}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 5: STATISTICAL AUDIT & SIGNIFICANCE VERIFICATION */}
      {/* ========================================================================= */}
      {activeTab === "validation" && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl shadow-2xs border border-slate-200 overflow-hidden">
            <div className="p-5 border-b border-slate-100 bg-slate-50/50 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <Scale className="w-4 h-4 text-teal-600" />
                  <h2 className="font-bold text-slate-900 text-sm">
                    Holdout Paired Statistical Tests & Significance Verification
                  </h2>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Paired instance-level comparisons on holdout test partition (N = 9,855 crashes)
                </p>
              </div>

              <span className="px-3 py-1 rounded-full text-xs font-bold bg-teal-100 text-teal-800 border border-teal-200 flex items-center gap-1.5">
                <FileCheck className="w-3.5 h-3.5 text-teal-600" />
                Scientifically Defensible Audit
              </span>
            </div>

            <div className="p-5 space-y-6">
              {/* Statistical Tests Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                {/* Test 1: Paired Bootstrap Delta F1 */}
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
                  <span className="text-slate-400 block text-[10px] font-bold uppercase">
                    Paired Bootstrap Δ F1 (OSM vs. Expanded)
                  </span>
                  <div className="text-xl font-bold font-mono text-teal-700">
                    +0.0148
                  </div>
                  <div className="font-mono text-xs text-teal-800 bg-teal-50 px-2 py-0.5 rounded border border-teal-200 inline-block">
                    95% CI: [+0.0055, +0.0243] | p = 0.0010
                  </div>
                  <p className="text-[11px] text-slate-600 pt-1">
                    Statistically significant positive shift in decision-calibrated F1 at the chosen threshold.
                  </p>
                </div>

                {/* Test 2: Paired Bootstrap Delta ROC-AUC */}
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
                  <span className="text-slate-400 block text-[10px] font-bold uppercase">
                    Paired Bootstrap Δ ROC-AUC (OSM vs. Expanded)
                  </span>
                  <div className="text-xl font-bold font-mono text-amber-700">
                    +0.0007 (Non-Significant)
                  </div>
                  <div className="font-mono text-xs text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 inline-block">
                    95% CI: [-0.0015, +0.0030] | p = 0.5710
                  </div>
                  <p className="text-[11px] text-slate-600 pt-1">
                    Confidence interval encompasses zero. Roadway features produce zero statistically significant gain in threshold-independent ranking.
                  </p>
                </div>

                {/* Test 3: McNemar Discordance Test */}
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
                  <span className="text-slate-400 block text-[10px] font-bold uppercase">
                    McNemar Discordance Test (Paired Errors)
                  </span>
                  <div className="text-xl font-bold font-mono text-slate-800">
                    p = 0.0846 (&gt; 0.05)
                  </div>
                  <div className="font-mono text-xs text-slate-700 bg-slate-100 px-2 py-0.5 rounded border border-slate-200 inline-block">
                    χ² = 2.9733 (n₀₁ = 224, n₁₀ = 188)
                  </div>
                  <p className="text-[11px] text-slate-600 pt-1">
                    Fails to reject the null hypothesis of equal error rates at standard α = 0.05. Model superiority claim is not established by McNemar's test.
                  </p>
                </div>
              </div>

              {/* Date-Block Temporal Bootstrap Callout */}
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-700 space-y-1.5">
                <span className="font-bold text-slate-900 block">
                  Temporal Autocorrelation Check (Date-Block Bootstrap, D = 33 Calendar Days):
                </span>
                <p className="leading-relaxed">
                  Resampling by whole calendar day blocks rather than individual records accounts for potential same-day weather and traffic correlation. Results remain consistent: Δ F1 95% CI: <span className="font-mono font-bold">[+0.0052, +0.0246]</span> ($p = 0.0010$) and Δ ROC-AUC 95% CI: <span className="font-mono font-bold">[-0.0015, +0.0029]</span> ($p = 0.5480$).
                </p>
              </div>

              {/* Environmental Null Result Summary */}
              <div className="p-4 bg-amber-50/70 rounded-xl border border-amber-200/80 text-xs text-slate-800 space-y-1.5">
                <span className="font-bold text-amber-950 block">
                  Environmental Features Null Result (NOAA Weather & OpenAQ PM2.5):
                </span>
                <p className="leading-relaxed">
                  Adding macro-environmental features yields Δ F1 = <span className="font-mono font-bold">-0.0012</span> (95% CI: <span className="font-mono font-bold">[-0.0107, +0.0088]</span>) and Δ ROC-AUC = <span className="font-mono font-bold">-0.0005</span> (95% CI: <span className="font-mono font-bold">[-0.0027, +0.0018]</span>). Both paired bootstrap confidence intervals span zero, establishing an empirical null finding for citywide weather and PM2.5 in retrospective crash injury classification.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 6: PROTOCOL & REPRODUCIBILITY */}
      {/* ========================================================================= */}
      {activeTab === "reproducibility" && (
        <div className="bg-white rounded-xl shadow-2xs border border-slate-200 p-5 space-y-5">
          <div className="flex items-center gap-2 mb-1">
            <FileText className="w-4 h-4 text-teal-600" />
            <h2 className="font-bold text-slate-900 text-sm">
              Reproducibility Protocol, Fixed Partitions, and Governance
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200/80 space-y-1">
              <span className="text-slate-400 block text-[10px] font-bold uppercase">
                Protocol Document
              </span>
              <span className="font-mono text-slate-900 font-semibold block">
                {data.reproducibility.protocol_document}
              </span>
              <p className="text-[11px] text-slate-500">
                Pre-specified evaluation rules, target definitions, and leakage constraints.
              </p>
            </div>

            <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200/80 space-y-1">
              <span className="text-slate-400 block text-[10px] font-bold uppercase">
                Fixed Partitions (Seed 42)
              </span>
              <div className="font-mono text-slate-800 space-y-0.5 text-[11px]">
                <div>Fit (64%): {data.reproducibility.fixed_partitions.retrospective_fit.toLocaleString()} crashes</div>
                <div>Val (16%): {data.reproducibility.fixed_partitions.retrospective_val.toLocaleString()} crashes</div>
                <div>Test (20%): {data.reproducibility.fixed_partitions.retrospective_test.toLocaleString()} crashes</div>
              </div>
            </div>

            <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200/80 space-y-1">
              <span className="text-slate-400 block text-[10px] font-bold uppercase">
                Anti-Leakage Safeguard
              </span>
              <p className="text-[11px] text-emerald-800 font-medium">
                {data.reproducibility.anti_leakage_guarantee}
              </p>
            </div>
          </div>

          {/* Cryptographic SHA-256 Hashes */}
          <div className="border-t border-slate-100 pt-4 text-xs space-y-2">
            <h3 className="font-bold text-slate-900 text-xs">Cryptographic Source Hashes (SHA-256)</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-mono text-[11px] text-slate-600">
              <div className="p-2 bg-slate-50 rounded border border-slate-100 truncate">
                <span className="font-semibold text-slate-700">Chicago Crashes: </span>
                85c10c38594dd888d3f9806f15bf7fd1...
              </div>
              <div className="p-2 bg-slate-50 rounded border border-slate-100 truncate">
                <span className="font-semibold text-slate-700">NOAA Weather: </span>
                d6e2e73a387e4119be2f70aa5e272174...
              </div>
              <div className="p-2 bg-slate-50 rounded border border-slate-100 truncate">
                <span className="font-semibold text-slate-700">OpenAQ PM2.5: </span>
                ae27007b3625a5a1c8bdc765b30d4659...
              </div>
              <div className="p-2 bg-slate-50 rounded border border-slate-100 truncate">
                <span className="font-semibold text-slate-700">OSM Roads: </span>
                478318bfdbc471a74f3d11553dc66193...
              </div>
            </div>
          </div>

          {/* Collapsible Artifact Ledger */}
          <div className="border-t border-slate-100 pt-4 text-xs">
            <button
              onClick={() => setShowProtocolLedger(!showProtocolLedger)}
              className="flex items-center gap-1.5 font-bold text-slate-700 hover:text-slate-900 transition mb-2"
            >
              <span>Audit Trail and Traceability Ledger</span>
              {showProtocolLedger ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>

            {showProtocolLedger && (
              <div className="mt-2 p-3 bg-slate-50 rounded-lg border border-slate-200 text-[11px] text-slate-600 space-y-1.5 font-mono">
                <div>• Summary Artifact: reports/controlled_experiments_summary.json</div>
                <div>• Metrics Ledger: reports/controlled_experiments_metrics.csv</div>
                <div>• Final Model Comparison: reports/final_model_comparison.csv</div>
                <div>• Phase 5 Validation Report: research/PHASE5_VALIDATION_REPORT.md</div>
                <div>• Phase 5 Output JSON: research/PHASE5_VALIDATION_RESULTS.json</div>
                <div>• Serialized Model: models/urbanpulse_rf_expanded_crash_osm.joblib</div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
