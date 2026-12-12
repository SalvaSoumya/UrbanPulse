import React, { useEffect, useState } from "react";
import {
  ShieldCheck,
  Database,
  FileCheck2,
  GitBranch,
  History,
  Activity,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Copy,
  Check,
  Search,
  ShieldAlert,
  Cpu,
  Layers,
} from "lucide-react";
import { analyticsApi } from "../services/analyticsApi";
import { ProvenanceOverviewResponse } from "../types/analytics";

export const ProvenanceHealthPage: React.FC = () => {
  const [data, setData] = useState<ProvenanceOverviewResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"inventory" | "lineage" | "history" | "safety">("inventory");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [copiedHash, setCopiedHash] = useState<string | null>(null);

  const loadData = async (refresh = false) => {
    if (refresh) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    try {
      const res = await analyticsApi.getProvenanceOverview(refresh);
      setData(res);
      setError(null);
    } catch (err: any) {
      setError(err.message || "Failed to load provenance and system health records.");
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCopyHash = (hash: string) => {
    navigator.clipboard.writeText(hash);
    setCopiedHash(hash);
    setTimeout(() => setCopiedHash(null), 2500);
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[500px] text-slate-500">
        <RefreshCw className="w-8 h-8 animate-spin text-teal-600 mb-3" />
        <p className="text-sm font-medium text-slate-700">Loading Provenance & System Health Records...</p>
        <p className="text-xs text-slate-400 mt-1">Verifying SHA-256 fingerprints, integration manifests, and pipeline lineage</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-8 max-w-4xl mx-auto">
        <div className="p-6 bg-rose-50 border border-rose-200 rounded-xl text-rose-800">
          <div className="flex items-center gap-3 mb-2">
            <AlertTriangle className="w-5 h-5 text-rose-600" />
            <h3 className="font-semibold text-rose-900">Provenance Service Unavailable</h3>
          </div>
          <p className="text-sm text-rose-700 mb-4">{error || "No provenance data returned."}</p>
          <button
            onClick={() => loadData(false)}
            className="px-4 py-2 bg-rose-600 text-white text-xs font-semibold rounded-lg hover:bg-rose-700 transition"
          >
            Retry Verification
          </button>
        </div>
      </div>
    );
  }

  // Filter datasets
  const filteredInventory = data.inventory.filter((item) => {
    const matchesSearch =
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.file_path.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.sha256 && item.sha256.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesCategory = categoryFilter === "all" || item.category.toLowerCase() === categoryFilter.toLowerCase();
    return matchesSearch && matchesCategory;
  });

  const availableFilesCount = data.inventory.filter((i) => i.exists).length;
  const verifiedHashesCount = data.inventory.filter((i) => i.status === "verified" && i.sha256 && i.sha256 !== "MISSING" && i.sha256 !== "UNREADABLE").length;
  const operationalServicesCount = data.services.filter((s) => s.status === "operational").length;

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      {/* Top Banner & Quick Metrics */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-slate-900 via-slate-800 to-[#10243A] p-6 rounded-2xl text-white shadow-md border border-slate-800">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
              data.system_status === "healthy"
                ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                : data.system_status === "degraded"
                ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                : "bg-rose-500/20 text-rose-300 border border-rose-500/30"
            }`}>
              <span className={`w-1.5 h-1.5 rounded-full ${
                data.system_status === "healthy"
                  ? "bg-emerald-400 animate-pulse"
                  : data.system_status === "degraded"
                  ? "bg-amber-400"
                  : "bg-rose-400"
              }`}></span>
              {data.system_status}
            </span>
            <span className="text-xs text-slate-400">
              Last audit: {new Date(data.timestamp_utc).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit" })} UTC
            </span>
          </div>
          <h2 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
            Provenance & Health Control Room
          </h2>
          <p className="text-xs text-slate-300 max-w-2xl mt-1">
            End-to-end cryptographic integrity, pipeline stage lineage, historical integration audit manifests, and service health verified directly from physical artifacts.
          </p>
        </div>

        <button
          onClick={() => loadData(true)}
          disabled={isRefreshing}
          className="self-start md:self-center px-4 py-2 bg-teal-600 hover:bg-teal-500 active:bg-teal-700 text-white rounded-xl text-xs font-semibold flex items-center gap-2 shadow-sm transition disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
          {isRefreshing ? "Auditing Pipeline..." : "Re-Verify Provenance"}
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-teal-50 border border-teal-100 flex items-center justify-center shrink-0">
            <Database className="w-6 h-6 text-teal-600" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-900">
              {availableFilesCount} <span className="text-xs font-normal text-slate-400">/ {data.inventory.length}</span>
            </div>
            <div className="text-xs font-medium text-slate-600">Tracked Files Online</div>
            <div className={`text-[11px] font-semibold mt-0.5 ${
              availableFilesCount === data.inventory.length ? "text-emerald-600" : "text-amber-600"
            }`}>
              {availableFilesCount === data.inventory.length
                ? "100% Core Physical Files Present"
                : `${data.inventory.length - availableFilesCount} File(s) Unavailable`}
            </div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center shrink-0">
            <FileCheck2 className="w-6 h-6 text-emerald-600" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-900">
              {verifiedHashesCount} <span className="text-xs font-normal text-slate-400">/ {data.inventory.length}</span>
            </div>
            <div className="text-xs font-medium text-slate-600">SHA-256 Fingerprints</div>
            <div className={`text-[11px] font-medium mt-0.5 ${
              verifiedHashesCount === data.inventory.length ? "text-slate-500" : "text-amber-600"
            }`}>
              {verifiedHashesCount === data.inventory.length
                ? "Cryptographically Sealed"
                : `${data.inventory.length - verifiedHashesCount} Unverified / Missing`}
            </div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center shrink-0">
            <History className="w-6 h-6 text-indigo-600" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-900">
              {data.total_manifests_count ?? data.recent_runs.length}
            </div>
            <div className="text-xs font-medium text-slate-600">Saved Run Manifests</div>
            <div className="text-[11px] text-indigo-600 font-medium mt-0.5">
              {data.recent_runs.length > 0 ? "Full Join Lineage Persisted" : "No Manifests Found"}
            </div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-sky-50 border border-sky-100 flex items-center justify-center shrink-0">
            <Cpu className="w-6 h-6 text-sky-600" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-900">
              {operationalServicesCount} <span className="text-xs font-normal text-slate-400">/ {data.services.length}</span>
            </div>
            <div className="text-xs font-medium text-slate-600">Subsystem Health</div>
            <div className={`text-[11px] font-semibold mt-0.5 ${
              operationalServicesCount === data.services.length ? "text-emerald-600" : "text-amber-600"
            }`}>
              {operationalServicesCount === data.services.length
                ? "All Core Engines Active"
                : `${data.services.length - operationalServicesCount} Service(s) Degraded/Offline`}
            </div>
          </div>
        </div>
      </div>

      {/* Subsystem Health Status Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div className="text-xs font-semibold text-slate-700 uppercase tracking-wider mb-3 flex items-center gap-2">
          <Activity className="w-4 h-4 text-teal-600" />
          Real Backend Subsystem Status
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {data.services.map((svc) => (
            <div key={svc.service_name} className="p-3 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-between">
              <div>
                <div className="font-semibold text-xs text-slate-800">{svc.service_name}</div>
                <div className="text-[11px] text-slate-500 truncate max-w-[170px]" title={svc.details}>
                  {svc.details}
                </div>
              </div>
              <div className="flex flex-col items-end gap-0.5">
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold ${
                  svc.status === "operational"
                    ? "bg-emerald-100 text-emerald-800"
                    : svc.status === "degraded"
                    ? "bg-amber-100 text-amber-800"
                    : "bg-rose-100 text-rose-800"
                }`}>
                  {svc.status === "operational" && <CheckCircle2 className="w-3 h-3 text-emerald-600" />}
                  {svc.status === "degraded" && <AlertTriangle className="w-3 h-3 text-amber-600" />}
                  {svc.status === "unavailable" && <XCircle className="w-3 h-3 text-rose-600" />}
                  {svc.status}
                </span>
                <span className="text-[10px] text-slate-400 font-mono">{svc.latency_ms} ms</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex border-b border-slate-200 gap-2">
        <button
          onClick={() => setActiveTab("inventory")}
          className={`pb-3 px-4 text-xs font-semibold border-b-2 transition flex items-center gap-2 ${
            activeTab === "inventory"
              ? "border-teal-600 text-teal-700"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Database className="w-4 h-4" />
          Dataset Inventory & SHA-256 Fingerprints ({filteredInventory.length})
        </button>

        <button
          onClick={() => setActiveTab("lineage")}
          className={`pb-3 px-4 text-xs font-semibold border-b-2 transition flex items-center gap-2 ${
            activeTab === "lineage"
              ? "border-teal-600 text-teal-700"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <GitBranch className="w-4 h-4" />
          Pipeline Stage Lineage ({data.lineage.length} Stages)
        </button>

        <button
          onClick={() => setActiveTab("history")}
          className={`pb-3 px-4 text-xs font-semibold border-b-2 transition flex items-center gap-2 ${
            activeTab === "history"
              ? "border-teal-600 text-teal-700"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <History className="w-4 h-4" />
          Integration Run Manifests ({data.total_manifests_count ?? data.recent_runs.length})
        </button>

        <button
          onClick={() => setActiveTab("safety")}
          className={`pb-3 px-4 text-xs font-semibold border-b-2 transition flex items-center gap-2 ${
            activeTab === "safety"
              ? "border-teal-600 text-teal-700"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <ShieldAlert className="w-4 h-4" />
          Join Safety & Cardinality Guard Audit
        </button>
      </div>

      {/* TAB 1: DATASET INVENTORY */}
      {activeTab === "inventory" && (
        <div className="space-y-4">
          {/* Filters & Search */}
          <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search dataset name, file path, or hash..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <span className="text-xs text-slate-500 font-medium">Category:</span>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="text-xs border border-slate-300 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white"
              >
                <option value="all">All Categories</option>
                {Array.from(new Set(data.inventory.map((i) => i.category))).map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Table */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider text-[11px]">
                    <th className="py-3 px-4">Dataset Name & Category</th>
                    <th className="py-3 px-4">Physical File Path</th>
                    <th className="py-3 px-4 text-right">Rows</th>
                    <th className="py-3 px-4 text-right">Cols</th>
                    <th className="py-3 px-4 text-right">Size</th>
                    <th className="py-3 px-4">SHA-256 Fingerprint (Physical Bytes)</th>
                    <th className="py-3 px-4 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredInventory.map((item) => (
                    <tr key={item.name} className="hover:bg-slate-50/80 transition">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">{item.name}</div>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="inline-block px-1.5 py-0.2 rounded text-[10px] font-medium bg-teal-50 text-teal-700 border border-teal-200">
                            {item.category}
                          </span>
                        </div>
                      </td>

                      <td className="py-3 px-4 font-mono text-[11px] text-slate-600 max-w-xs truncate" title={item.file_path}>
                        {item.file_path}
                      </td>

                      <td className="py-3 px-4 text-right font-semibold text-slate-800">
                        {item.exists && item.row_count !== null && item.row_count !== undefined
                          ? item.row_count.toLocaleString()
                          : "—"}
                      </td>

                      <td className="py-3 px-4 text-right text-slate-600">
                        {item.exists && item.column_count !== null && item.column_count !== undefined
                          ? item.column_count
                          : "—"}
                      </td>

                      <td className="py-3 px-4 text-right text-slate-600 font-mono">
                        {item.exists ? item.size_formatted : "—"}
                      </td>

                      <td className="py-3 px-4">
                        {item.sha256 ? (
                          <div className="flex items-center gap-2">
                            <code className="text-[11px] bg-slate-100 text-slate-700 px-2 py-1 rounded font-mono border border-slate-200 max-w-[220px] truncate" title={item.sha256}>
                              {item.sha256}
                            </code>
                            <button
                              onClick={() => handleCopyHash(item.sha256)}
                              title="Copy SHA-256 fingerprint"
                              className="text-slate-400 hover:text-teal-600 p-1 rounded hover:bg-slate-100 transition"
                            >
                              {copiedHash === item.sha256 ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400 italic">Not available</span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-center">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          item.status === "verified"
                            ? "bg-emerald-100 text-emerald-800"
                            : item.status === "warning"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-rose-100 text-rose-800"
                        }`}>
                          {item.status === "verified" && <CheckCircle2 className="w-3 h-3 text-emerald-600" />}
                          {item.status === "warning" && <AlertTriangle className="w-3 h-3 text-amber-600" />}
                          {item.status === "unavailable" && <XCircle className="w-3 h-3 text-rose-600" />}
                          {item.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PIPELINE LINEAGE */}
      {activeTab === "lineage" && (
        <div className="space-y-6">
          <div className="bg-sky-50 border border-sky-200 rounded-xl p-4 text-xs text-sky-900 flex items-start gap-3">
            <Layers className="w-5 h-5 text-sky-600 shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold mb-0.5">End-to-End Pipeline Lineage Architecture</div>
              <p className="text-sky-800">
                Data flows through 5 strictly validated transformation stages. Every stage records input/output cardinality, enforces anti-leakage boundaries, and computes cryptographic fingerprints to ensure end-to-end reproducibility.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {data.lineage.map((node) => (
              <div key={node.step} className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 hover:border-teal-300 transition">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-3 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-3">
                    <span className="w-7 h-7 rounded-full bg-teal-100 text-teal-800 font-bold text-xs flex items-center justify-center shrink-0">
                      {node.step}
                    </span>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">{node.stage_name}</h4>
                      <p className="text-xs text-slate-500">{node.operation}</p>
                    </div>
                  </div>
                  <span className={`px-2.5 py-1 rounded-md text-xs font-semibold self-start md:self-center border ${
                    node.status === "verified"
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : node.status === "degraded"
                      ? "bg-amber-50 text-amber-700 border-amber-200"
                      : "bg-rose-50 text-rose-700 border-rose-200"
                  }`}>
                    Status: {node.status}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                    <span className="font-semibold text-slate-700 block mb-1">Source Datasets:</span>
                    <ul className="space-y-1">
                      {node.source_datasets.map((inp, i) => (
                        <li key={i} className="text-slate-600 font-mono text-[11px] truncate" title={inp}>
                          • {inp}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                    <span className="font-semibold text-slate-700 block mb-1">Safety Check & Guard:</span>
                    <p className="text-slate-600 text-[11px] leading-relaxed">
                      ✓ {node.safety_check}
                    </p>
                    <div className="mt-2 text-[10px] text-slate-400">
                      Cardinality: <span className="font-mono text-slate-600 font-semibold">{node.cardinality}</span>
                    </div>
                  </div>

                  <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                    <span className="font-semibold text-slate-700 block mb-1">Output Artifact:</span>
                    <div className="text-teal-700 font-mono text-[11px] truncate font-medium" title={node.output_dataset}>
                      → {node.output_dataset}
                    </div>
                    <div className="mt-2 text-[10px] text-slate-400">
                      Rows In: <span className="font-semibold text-slate-600">{node.records_in.toLocaleString()}</span> → Out: <span className="font-semibold text-slate-600">{node.records_out.toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: INTEGRATION RUN MANIFESTS */}
      {activeTab === "history" && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 text-xs text-slate-600 flex items-center justify-between">
            <div>
              <span className="font-bold text-slate-900">
                {data.total_manifests_count ?? data.recent_runs.length} Integration Runs
              </span> preserved in <code className="bg-slate-100 px-1 py-0.5 rounded font-mono text-slate-800">data/manifests/</code>
              {data.total_manifests_count && data.total_manifests_count > data.recent_runs.length && (
                <span className="text-slate-500 font-normal"> (showing {data.recent_runs.length} most recent)</span>
              )}.
            </div>
            <div className="text-[11px] text-slate-400">
              Each manifest contains full timestamped join step cardinalities and source cryptographic hashes.
            </div>
          </div>

          {data.recent_runs.length === 0 ? (
            <div className="p-8 text-center bg-white rounded-xl border border-slate-200 text-slate-500">
              <History className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="font-semibold text-slate-700">No Integration Manifests Found</p>
              <p className="text-xs text-slate-400 mt-1">No persisted manifest runs found in data/manifests/.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {data.recent_runs.map((run) => (
                <div key={run.run_id} className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 hover:border-slate-300 transition">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-3 pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-xs text-slate-800 bg-slate-100 px-2.5 py-1 rounded border border-slate-200">
                        {run.run_id}
                      </span>
                      <span className="text-xs text-slate-400">
                        {new Date(run.created_at).toLocaleString()}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                        run.status === "completed"
                          ? "bg-emerald-100 text-emerald-800"
                          : run.status === "failed"
                          ? "bg-rose-100 text-rose-800"
                          : "bg-amber-100 text-amber-800"
                      }`}>
                        {run.status}
                      </span>
                      <span className="text-xs font-semibold text-slate-700">
                        {run.total_rows.toLocaleString()} Rows Output
                      </span>
                    </div>
                  </div>

                {/* Operations */}
                {run.operations && run.operations.length > 0 && (
                  <div className="space-y-2 mt-2">
                    <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                      Join Operations Executed ({run.operations.length})
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                      {run.operations.map((op, i) => (
                        <div key={i} className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs">
                          <div className="font-semibold text-slate-800 truncate" title={op.step_name}>
                            {op.step_name}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-1 flex items-center justify-between">
                            <span>Key: <code className="font-mono text-slate-700">{op.join_key}</code></span>
                            <span className="font-semibold text-teal-700">{op.match_rate_pct.toFixed(1)}% match</span>
                          </div>
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            Before: {op.rows_before.toLocaleString()} → After: {op.rows_after.toLocaleString()}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Source Fingerprints */}
                {run.source_fingerprints && Object.keys(run.source_fingerprints).length > 0 && (
                  <div className="mt-3 pt-3 border-t border-slate-100 text-xs">
                    <div className="text-[11px] font-semibold text-slate-500 mb-1">Source Fingerprints Captured:</div>
                    <div className="flex flex-wrap gap-2">
                      {Object.entries(run.source_fingerprints).map(([src, hash]) => (
                        <div key={src} className="flex items-center gap-1.5 bg-slate-100 px-2 py-1 rounded text-[10px] font-mono text-slate-700">
                          <span className="font-semibold text-slate-900">{src}:</span>
                          <span className="text-slate-500">{hash.substring(0, 16)}...</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: JOIN SAFETY & CARDINALITY GUARD */}
      {activeTab === "safety" && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-600 shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Cardinality Guard & Anti-Multiplication Proof</h3>
                <p className="text-xs text-slate-500">
                  Empirical verification of join safety on both clean historical datasets and duplicate-stress-test conditions.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                <div className="text-xs font-semibold text-slate-600 mb-1">Clean Baseline Join</div>
                <div className="text-xl font-bold text-slate-900">
                  {data.join_safety_stats.clean_baseline_crashes_rows.toLocaleString()} Crashes
                </div>
                <div className="text-xs text-emerald-600 font-medium mt-1">
                  0 unintended rows multiplied ({data.join_safety_stats.clean_baseline_weather_rows.toLocaleString()} weather keys)
                </div>
              </div>

              <div className="p-4 bg-amber-50 rounded-xl border border-amber-200">
                <div className="text-xs font-semibold text-amber-800 mb-1">Duplicate Stress Test</div>
                <div className="text-xl font-bold text-amber-900">
                  {data.join_safety_stats.synthetic_duplicate_weather_rows.toLocaleString()} Weather Keys
                </div>
                <div className="text-xs text-amber-700 font-medium mt-1">
                  Synthetic 2x duplicate injected into right table
                </div>
              </div>

              <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-200">
                <div className="text-xs font-semibold text-emerald-800 mb-1">Cardinality Guard Protection</div>
                <div className="text-xl font-bold text-emerald-900">
                  {data.join_safety_stats.agent_multiplication_prevented.toLocaleString()} Rows Multiplied
                </div>
                <div className="text-xs text-emerald-700 font-medium mt-1">
                  Guarded join deduplicated before join; 0 row explosion
                </div>
              </div>
            </div>

            <div className="p-4 bg-slate-900 text-slate-200 rounded-xl font-mono text-xs space-y-2 border border-slate-800">
              <div className="text-teal-400 font-bold">// Empirical Audit Summary:</div>
              <div>Baseline Clean Join Multiplication: {data.join_safety_stats.clean_baseline_join_multiplication}</div>
              <div>Stress Test Unintended Rows Prevented: {data.join_safety_stats.synthetic_stress_test_unintended_rows.toLocaleString()}</div>
              <div>Guard Rule: Deduplicate right-side date key to strict 1:1 before left-join execution.</div>
              <div className="text-emerald-400">Status: {data.join_safety_stats.status_summary}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
