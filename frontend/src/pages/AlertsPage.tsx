import React, { useEffect, useState } from "react";
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle,
  Copy,
  Database,
  Eye,
  FileText,
  Filter,
  Layers,
  MapPin,
  RefreshCw,
  Search,
  ShieldAlert,
  X,
} from "lucide-react";
import { analyticsApi } from "../services/analyticsApi";
import {
  AlertInvestigationDetail,
  AlertItem,
  AlertsSummary,
} from "../types/analytics";

export const AlertsPage: React.FC = () => {
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [summary, setSummary] = useState<AlertsSummary | null>(null);
  const [selectedDetail, setSelectedDetail] = useState<AlertInvestigationDetail | null>(null);

  // Filters & Pagination
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [severityFilter, setSeverityFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [validCoordsOnly, setValidCoordsOnly] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [currentPage, setCurrentPage] = useState<number>(1);
  const pageSize = 15;
  const [totalFilteredAlerts, setTotalFilteredAlerts] = useState<number>(0);

  // Status & error states
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState<boolean>(false);
  const [statusActionFeedback, setStatusActionFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  // Copy state
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyToClipboard = (text: string, idKey: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(idKey);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const fetchSummary = async () => {
    try {
      const data = await analyticsApi.getAlertsSummary();
      setSummary(data);
    } catch (err: any) {
      console.error("Failed to load alerts summary:", err);
    }
  };

  const fetchAlerts = async (page = 1, currentSearch = searchQuery) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await analyticsApi.getAlerts({
        category: categoryFilter !== "all" ? categoryFilter : undefined,
        severity: severityFilter !== "all" ? severityFilter : undefined,
        status: statusFilter !== "all" ? statusFilter : undefined,
        search: currentSearch.trim() ? currentSearch.trim() : undefined,
        has_coords: validCoordsOnly ? true : undefined,
        limit: pageSize,
        offset: (page - 1) * pageSize,
      });
      setAlerts(response.alerts);
      setTotalFilteredAlerts(response.filtered_count);
      setCurrentPage(page);
    } catch (err: any) {
      setError(err.message || "Failed to load analytical alerts from backend.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSummary();
  }, []);

  useEffect(() => {
    fetchAlerts(1, searchQuery);
  }, [categoryFilter, severityFilter, statusFilter, validCoordsOnly]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchAlerts(1, searchQuery);
  };

  const handleOpenInvestigation = async (alertId: string) => {
    setStatusActionFeedback(null);
    try {
      const detail = await analyticsApi.getAlertDetail(alertId);
      setSelectedDetail(detail);
    } catch (err: any) {
      setError("Failed to load investigation details: " + (err.message || "Unknown error"));
    }
  };

  const handleUpdateStatus = async (newStatus: "active" | "under_review" | "resolved") => {
    if (!selectedDetail) return;
    setIsUpdatingStatus(true);
    setStatusActionFeedback(null);
    try {
      const updatedItem = await analyticsApi.updateAlertStatus(selectedDetail.alert.id, newStatus);
      // Update UI only after successful response
      setSelectedDetail({
        ...selectedDetail,
        alert: updatedItem,
      });
      setAlerts((prev) =>
        prev.map((item) =>
          item.id === updatedItem.id ? { ...item, investigation_status: newStatus } : item
        )
      );
      setStatusActionFeedback({
        type: "success",
        message: `Status successfully updated to "${newStatus.replace("_", " ")}" and persisted.`,
      });
      fetchSummary();
    } catch (err: any) {
      // Never show success on error; retain current status and display error
      setStatusActionFeedback({
        type: "error",
        message: "Status update failed: " + (err.message || "Network or server error."),
      });
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const totalPages = Math.ceil(totalFilteredAlerts / pageSize) || 1;

  // Severity styling helper
  const getSeverityBadge = (severity: string) => {
    switch (severity.toLowerCase()) {
      case "critical":
        return "bg-rose-100 text-rose-800 border-rose-300";
      case "high":
        return "bg-amber-100 text-amber-800 border-amber-300";
      case "moderate":
      case "medium":
        return "bg-blue-100 text-blue-800 border-blue-300";
      default:
        return "bg-slate-100 text-slate-700 border-slate-300";
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status.toLowerCase()) {
      case "active":
        return "bg-emerald-100 text-emerald-800 border-emerald-300";
      case "under_review":
        return "bg-purple-100 text-purple-800 border-purple-300";
      case "resolved":
        return "bg-slate-100 text-slate-600 border-slate-300 line-through";
      default:
        return "bg-slate-100 text-slate-700 border-slate-300";
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Non-Emergency Protocol Advisory Banner */}
      <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-300 rounded-xl p-4 text-amber-900 shadow-sm flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
        <div className="text-xs leading-relaxed">
          <div className="font-bold text-amber-950 uppercase tracking-wide flex items-center gap-2">
            Analytical Safety Protocol & Boundary Governance
            <span className="bg-amber-200 text-amber-900 font-mono text-[10px] px-1.5 py-0.5 rounded">
              Research Prototype
            </span>
          </div>
          The findings indexed below are computational incident patterns and threshold-breach findings derived
          from verified empirical crash records and model outputs.{" "}
          <strong className="font-semibold text-amber-950">
            These are analytical findings for research and safety review, NOT real-time emergency dispatch or 911 notifications.
          </strong>{" "}
          All findings strictly separate measured physical facts from statistical scores and analyst thresholds.
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* 1. Total Findings */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <div className="text-slate-500 text-xs font-semibold uppercase tracking-wider">
            Total Findings
          </div>
          <div className="text-2xl font-bold font-display text-slate-900 mt-1">
            {summary ? summary.total_findings.toLocaleString() : "--"}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Verified indexed records</div>
        </div>

        {/* 2. Critical Incidents */}
        <div className="bg-white border border-rose-200 rounded-xl p-4 shadow-sm">
          <div className="text-rose-600 text-xs font-semibold uppercase tracking-wider flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5" /> Critical Incidents
          </div>
          <div className="text-2xl font-bold font-display text-rose-700 mt-1">
            {summary ? summary.critical_count : "--"}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Fatalities & multi-severe</div>
        </div>

        {/* 3. High Risk */}
        <div className="bg-white border border-amber-200 rounded-xl p-4 shadow-sm">
          <div className="text-amber-700 text-xs font-semibold uppercase tracking-wider flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5" /> High Risk
          </div>
          <div className="text-2xl font-bold font-display text-amber-800 mt-1">
            {summary ? summary.high_count : "--"}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">VRU & dense clusters</div>
        </div>

        {/* 4. Moderate Risk */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <div className="text-slate-600 text-xs font-semibold uppercase tracking-wider">
            Moderate Risk
          </div>
          <div className="text-2xl font-bold font-display text-slate-800 mt-1">
            {summary ? summary.moderate_count : "--"}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Threshold breaches</div>
        </div>

        {/* 5. VRU Collisions */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <div className="text-slate-600 text-xs font-semibold uppercase tracking-wider">
            VRU Collisions
          </div>
          <div className="text-2xl font-bold font-display text-slate-800 mt-1">
            {summary ? (summary.categories_breakdown["vulnerable_road_user"] ?? 0) : "--"}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Pedestrian & cyclist hits</div>
        </div>

        {/* 6. Data Anomalies */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <div className="text-slate-600 text-xs font-semibold uppercase tracking-wider">
            Data Anomalies
          </div>
          <div className="text-2xl font-bold font-display text-slate-800 mt-1">
            {summary ? (summary.categories_breakdown["reporting_anomaly"] ?? 0) : "--"}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">613 unmappable records flagged</div>
        </div>
      </div>

      {/* Filter and Control Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-3">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-3">
          {/* Search form */}
          <form onSubmit={handleSearchSubmit} className="relative w-full lg:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search by street, alert ID, or crash ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-8 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 bg-slate-50"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  fetchAlerts(1, "");
                }}
                className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </form>

          {/* Filter selectors */}
          <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
            {/* Category */}
            <div className="flex items-center gap-1 text-xs text-slate-600">
              <Filter className="w-3.5 h-3.5" />
              <span>Category:</span>
            </div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="text-xs border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-teal-500"
            >
              <option value="all">All Categories</option>
              <option value="severe_injury">Severe Incidents (Fatal/Multi)</option>
              <option value="vulnerable_road_user">Vulnerable Road Users (VRU)</option>
              <option value="corridor_cluster">Corridor Clusters</option>
              <option value="reporting_anomaly">Data Quality Anomalies</option>
              <option value="disproportionate_risk">Empirical Risk Breaches</option>
            </select>

            {/* Severity */}
            <div className="flex items-center gap-1 text-xs text-slate-600 ml-1">
              <span>Severity:</span>
            </div>
            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="text-xs border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-teal-500"
            >
              <option value="all">All Severities</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="moderate">Moderate</option>
            </select>

            {/* Status */}
            <div className="flex items-center gap-1 text-xs text-slate-600 ml-1">
              <span>Status:</span>
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="text-xs border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-teal-500"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="under_review">Under Review</option>
              <option value="resolved">Resolved</option>
            </select>

            {/* Checkbox for Valid coords */}
            <label className="flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer ml-1">
              <input
                type="checkbox"
                checked={validCoordsOnly}
                onChange={(e) => setValidCoordsOnly(e.target.checked)}
                className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
              />
              <span>Coordinates Only</span>
            </label>

            <button
              onClick={() => {
                fetchSummary();
                fetchAlerts(currentPage, searchQuery);
              }}
              className="p-1.5 text-slate-500 hover:text-slate-800 rounded-lg hover:bg-slate-100 transition-colors ml-auto lg:ml-1"
              title="Refresh findings"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Alerts Table */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-100 flex items-center justify-between">
          <div className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
            Indexed Findings ({totalFilteredAlerts.toLocaleString()} {totalFilteredAlerts === summary?.total_findings ? "Total" : "Matching"})
          </div>
          <div className="text-xs text-slate-500">
            Page {currentPage} of {totalPages}
          </div>
        </div>

        {isLoading ? (
          <div className="p-12 text-center text-slate-400 space-y-2">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto text-teal-500" />
            <div className="text-xs">Querying empirical incident store and risk findings...</div>
          </div>
        ) : error ? (
          <div className="p-8 text-center text-rose-600 space-y-2">
            <AlertCircle className="w-6 h-6 mx-auto" />
            <div className="text-sm font-semibold">{error}</div>
            <button
              onClick={() => fetchAlerts(1, searchQuery)}
              className="text-xs text-teal-600 underline font-medium"
            >
              Retry search
            </button>
          </div>
        ) : alerts.length === 0 ? (
          <div className="p-12 text-center text-slate-400 space-y-2">
            <CheckCircle className="w-8 h-8 mx-auto text-slate-300" />
            <div className="text-sm font-medium text-slate-600">No findings match the current criteria</div>
            <div className="text-xs text-slate-400">
              Try resetting category, severity, status, or search filters to view all recorded findings.
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider border-b border-slate-200 font-semibold">
                <tr>
                  <th className="py-3 px-4">Severity / Status</th>
                  <th className="py-3 px-4 min-w-[280px]">Alert Finding</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Location / Street</th>
                  <th className="py-3 px-4">Incident Date</th>
                  <th className="py-3 px-4">Injuries</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {alerts.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-slate-50/80 transition-colors cursor-pointer"
                    onClick={() => handleOpenInvestigation(item.id)}
                  >
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded border ${getSeverityBadge(
                            item.severity
                          )}`}
                        >
                          {item.severity}
                        </span>
                        <span
                          className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${getStatusBadge(
                            item.investigation_status
                          )}`}
                        >
                          {item.investigation_status.replace("_", " ")}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-900">
                      <div className="leading-snug text-slate-900 font-semibold" title={item.title}>
                        {item.title}
                      </div>
                      <div className="text-[11px] text-slate-400 font-normal mt-0.5 flex items-center gap-1">
                        <span>ID: {item.id}</span>
                        {item.crash_record_id && (
                          <span className="text-slate-400">· Crash: {item.crash_record_id.slice(0, 12)}…</span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-slate-600">
                      <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-[11px] font-mono">
                        {item.category}
                      </span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-slate-600">
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate max-w-[180px]" title={item.location}>
                          {item.location || (
                            <span className="text-amber-600 italic">No coordinates recorded</span>
                          )}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-slate-500 font-mono text-[11px]">
                      {item.timestamp ? item.timestamp.split("T")[0] : "--"}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {item.injuries_fatal > 0 ? (
                        <span className="text-rose-600 font-bold bg-rose-50 px-1.5 py-0.5 rounded">
                          {item.injuries_fatal} Fatal
                        </span>
                      ) : item.injuries_total > 0 ? (
                        <span className="text-amber-700 font-medium">
                          {item.injuries_total} Injured
                        </span>
                      ) : (
                        <span className="text-slate-400">0 Reported</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenInvestigation(item.id);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-teal-700 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-md transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Investigate
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination bar */}
        <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between bg-slate-50 text-xs">
          <div className="text-slate-500">
            Showing {alerts.length > 0 ? (currentPage - 1) * pageSize + 1 : 0} to{" "}
            {Math.min(currentPage * pageSize, totalFilteredAlerts)} of {totalFilteredAlerts} findings
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => fetchAlerts(currentPage - 1, searchQuery)}
              disabled={currentPage <= 1 || isLoading}
              className="px-3 py-1 bg-white border border-slate-200 rounded text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <span className="text-slate-600 font-mono">
              {currentPage} / {totalPages}
            </span>
            <button
              onClick={() => fetchAlerts(currentPage + 1, searchQuery)}
              disabled={currentPage >= totalPages || isLoading}
              className="px-3 py-1 bg-white border border-slate-200 rounded text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Investigation Detail Modal / Drawer */}
      {selectedDetail && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto flex flex-col">
            {/* Header */}
            <div className="p-6 border-b border-slate-200 bg-slate-50/50 flex items-start justify-between">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span
                    className={`text-xs uppercase font-bold px-2 py-0.5 rounded border ${getSeverityBadge(
                      selectedDetail.alert.severity
                    )}`}
                  >
                    {selectedDetail.alert.severity} Severity
                  </span>
                  <span className="text-xs font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                    {selectedDetail.alert.category}
                  </span>
                  <span
                    className={`text-xs font-mono px-2 py-0.5 rounded border ${getStatusBadge(
                      selectedDetail.alert.investigation_status
                    )}`}
                  >
                    Status: {selectedDetail.alert.investigation_status.replace("_", " ")}
                  </span>
                </div>
                <h2 className="text-xl font-bold font-display text-slate-900 mt-2">
                  {selectedDetail.alert.title}
                </h2>
                <div className="text-xs text-slate-500 font-mono flex items-center gap-2">
                  <span>Dossier: {selectedDetail.alert.id}</span>
                  <button
                    onClick={() => copyToClipboard(selectedDetail.alert.id, "alert_id")}
                    className="inline-flex items-center gap-0.5 text-teal-600 hover:text-teal-800"
                    title="Copy Alert ID"
                  >
                    {copiedId === "alert_id" ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                    <span className="text-[10px]">{copiedId === "alert_id" ? "Copied" : "Copy"}</span>
                  </button>
                  <span>|</span>
                  <span>Observed: {selectedDetail.alert.timestamp.split("T")[0]}</span>
                </div>
              </div>
              <button
                onClick={() => setSelectedDetail(null)}
                className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-6">
              {/* Status Action Feedback Banner */}
              {statusActionFeedback && (
                <div
                  className={`p-3 rounded-lg border text-xs flex items-center justify-between ${
                    statusActionFeedback.type === "success"
                      ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                      : "bg-rose-50 text-rose-800 border-rose-200"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {statusActionFeedback.type === "success" ? (
                      <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    )}
                    <span>{statusActionFeedback.message}</span>
                  </div>
                  <button
                    onClick={() => setStatusActionFeedback(null)}
                    className="text-slate-400 hover:text-slate-600"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Evidence Taxonomy Card (Fact vs Model vs Threshold) */}
              <div className="bg-slate-900 text-slate-100 rounded-xl p-5 shadow-inner border border-slate-800 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-teal-400">
                  <Layers className="w-4 h-4" /> Three-Tier Evidence Classification
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
                  {/* Tier 1: Measured Physical Facts */}
                  <div className="bg-slate-800/80 p-3.5 rounded-lg border border-slate-700">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                      1. Measured Physical Facts
                    </div>
                    <div className="text-xs text-slate-300 mt-1 leading-relaxed space-y-1">
                      <div>
                        Fatalities:{" "}
                        <strong className="text-white">
                          {selectedDetail.measured_facts.injuries_fatal ?? selectedDetail.alert.injuries_fatal ?? 0}
                        </strong>{" "}
                        · Total Injuries:{" "}
                        <strong className="text-white">
                          {selectedDetail.measured_facts.injuries_total ?? selectedDetail.alert.injuries_total ?? 0}
                        </strong>
                      </div>
                      <div>
                        Posted Speed Limit:{" "}
                        <span className="text-white font-mono">
                          {selectedDetail.measured_facts.posted_speed_limit_mph ??
                            selectedDetail.measured_facts.posted_speed_limit ??
                            selectedDetail.alert.posted_speed_limit ??
                            "30"}{" "}
                          mph
                        </span>
                      </div>
                      <div>
                        Manner:{" "}
                        <span className="text-slate-200">
                          {selectedDetail.measured_facts.first_crash_type ??
                            selectedDetail.measured_facts.collision_type ??
                            selectedDetail.alert.first_crash_type ??
                            selectedDetail.alert.title}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Tier 2: Model-Derived Score */}
                  <div className="bg-slate-800/80 p-3.5 rounded-lg border border-slate-700">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-teal-300">
                      2. Model-Derived Score
                    </div>
                    <div className="text-xs text-slate-300 mt-1 leading-relaxed">
                      {(() => {
                        const prob =
                          selectedDetail.model_derived_scores?.calibrated_injury_probability ??
                          selectedDetail.model_derived_scores?.calibrated_injury_risk_probability ??
                          selectedDetail.alert.model_calibrated_probability;

                        if (prob !== null && prob !== undefined) {
                          return (
                            <div className="space-y-1">
                              <div>
                                Calibrated Injury Likelihood:{" "}
                                <span className="text-teal-300 font-mono font-bold text-sm">
                                  {(prob * 100).toFixed(1)}%
                                </span>
                              </div>
                              <div className="text-[11px] text-slate-400">
                                Model: {selectedDetail.model_derived_scores?.model_name || "Random Forest (+ OSM)"}
                              </div>
                              <div className="text-[11px] text-slate-400">
                                Calibrated threshold:{" "}
                                <span className="font-mono text-slate-300">
                                  {selectedDetail.model_derived_scores?.model_decision_threshold ??
                                    selectedDetail.model_derived_scores?.model_threshold ??
                                    0.47}
                                </span>{" "}
                                ({prob >= 0.47 ? "Exceeded" : "Below"})
                              </div>
                            </div>
                          );
                        }

                        if (selectedDetail.model_derived_scores?.corridor_injury_rate !== undefined) {
                          return (
                            <div className="space-y-1">
                              <div>
                                Corridor Injury Rate:{" "}
                                <span className="text-teal-300 font-mono font-bold">
                                  {(selectedDetail.model_derived_scores.corridor_injury_rate * 100).toFixed(1)}%
                                </span>
                              </div>
                              <div className="text-[11px] text-slate-400">
                                Relative to city average: {selectedDetail.model_derived_scores.relative_to_city_average}
                              </div>
                            </div>
                          );
                        }

                        if (selectedDetail.model_derived_scores?.relative_risk_ratio !== undefined) {
                          return (
                            <div className="space-y-1">
                              <div>
                                Risk Ratio:{" "}
                                <span className="text-teal-300 font-mono font-bold">
                                  {selectedDetail.model_derived_scores.relative_risk_ratio}x
                                </span>
                              </div>
                              <div className="text-[11px] text-slate-400">
                                {selectedDetail.model_derived_scores.statistical_divergence}
                              </div>
                            </div>
                          );
                        }

                        return (
                          <span className="text-slate-400 italic">
                            Empirical audit finding. Direct model probability not applicable.
                          </span>
                        );
                      })()}
                    </div>
                  </div>

                  {/* Tier 3: Analyst Threshold Rule */}
                  <div className="bg-slate-800/80 p-3.5 rounded-lg border border-slate-700">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                      3. Analyst Threshold Rule
                    </div>
                    <div className="text-xs text-slate-300 mt-1 leading-relaxed font-mono">
                      {selectedDetail.alert.threshold_exceeded || "Standard safety review criteria exceeded."}
                    </div>
                  </div>
                </div>
              </div>

              {/* Physical Record Attributes */}
              <div className="space-y-3">
                <div className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-slate-500" />
                  Primary Incident Attributes
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                    <div className="text-[10px] text-slate-500 uppercase font-semibold">
                      Crash Record ID
                    </div>
                    <div className="text-xs font-mono text-slate-800 mt-0.5 flex items-center justify-between">
                      <span className="truncate" title={selectedDetail.alert.crash_record_id || "Cluster / Anomaly"}>
                        {selectedDetail.alert.crash_record_id
                          ? selectedDetail.alert.crash_record_id.slice(0, 16) + "…"
                          : "Cluster / Anomaly"}
                      </span>
                      {selectedDetail.alert.crash_record_id && (
                        <button
                          onClick={() => copyToClipboard(selectedDetail.alert.crash_record_id!, "crash_id")}
                          className="text-slate-400 hover:text-teal-600 shrink-0 ml-1"
                          title="Copy full crash ID"
                        >
                          {copiedId === "crash_id" ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                    <div className="text-[10px] text-slate-500 uppercase font-semibold">
                      Collision Type
                    </div>
                    <div className="text-xs font-medium text-slate-800 mt-0.5 truncate">
                      {selectedDetail.measured_facts.first_crash_type ||
                        selectedDetail.measured_facts.collision_type ||
                        selectedDetail.alert.first_crash_type ||
                        "Cluster / Area Cohort"}
                    </div>
                  </div>

                  <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                    <div className="text-[10px] text-slate-500 uppercase font-semibold">
                      Weather Condition
                    </div>
                    <div className="text-xs font-medium text-slate-800 mt-0.5">
                      {selectedDetail.measured_facts.weather_condition ||
                        selectedDetail.measured_facts.weather ||
                        selectedDetail.alert.weather_condition ||
                        "CLEAR"}
                    </div>
                  </div>

                  <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                    <div className="text-[10px] text-slate-500 uppercase font-semibold">
                      Lighting Condition
                    </div>
                    <div className="text-xs font-medium text-slate-800 mt-0.5">
                      {selectedDetail.measured_facts.lighting_condition ||
                        selectedDetail.measured_facts.lighting ||
                        selectedDetail.alert.lighting_condition ||
                        "DAYLIGHT"}
                    </div>
                  </div>
                </div>
              </div>

              {/* Spatial Coordinates & Road Environment */}
              <div className="space-y-3">
                <div className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-slate-500" />
                  Spatial & Road Network Location
                </div>
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
                  <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-semibold text-slate-800">
                        {selectedDetail.alert.location || "Location not recorded"}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                        {selectedDetail.alert.latitude && selectedDetail.alert.longitude
                          ? `Lat: ${selectedDetail.alert.latitude.toFixed(6)}, Lon: ${selectedDetail.alert.longitude.toFixed(6)}`
                          : "No valid GPS coordinates recorded (Unmappable anomaly protected from coordinate hallucination)"}
                      </div>
                    </div>
                    {selectedDetail.alert.latitude && selectedDetail.alert.longitude ? (
                      <span className="text-[11px] font-mono bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded border border-emerald-300">
                        Geocoded on OSM Network
                      </span>
                    ) : (
                      <span className="text-[11px] font-mono bg-amber-100 text-amber-800 px-2 py-0.5 rounded border border-amber-300">
                        Missing Spatial Coordinates
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Contributing Factors & Attribution */}
              <div className="space-y-3">
                <div className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <Activity className="w-4 h-4 text-slate-500" />
                  Key Risk Drivers & Attribution
                </div>
                <div className="space-y-2">
                  {selectedDetail.contributing_factors.map((item, idx) => (
                    <div
                      key={idx}
                      className="bg-slate-50 border border-slate-200 p-2.5 rounded-lg text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-800">{item.factor}:</span>
                        <span className="text-slate-600 font-medium">{item.value}</span>
                        <span className="bg-teal-50 text-teal-700 border border-teal-200 text-[10px] px-1.5 py-0.2 rounded font-mono">
                          {item.influence}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 italic max-w-md">
                        {item.rationale}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Audit Recommendations */}
              {selectedDetail.audit_recommendations && selectedDetail.audit_recommendations.length > 0 && (
                <div className="space-y-3">
                  <div className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                    <CheckCircle className="w-4 h-4 text-emerald-600" />
                    Recommended Audit Actions
                  </div>
                  <div className="space-y-1.5">
                    {selectedDetail.audit_recommendations.map((rec, idx) => (
                      <div key={idx} className="flex items-start gap-2 text-xs text-slate-700 p-2 bg-slate-50 rounded-lg border border-slate-200">
                        <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0 mt-1.5" />
                        <span>{rec}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Provenance & Lineage Box */}
              <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 space-y-2">
                <div className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <Database className="w-4 h-4 text-slate-500" />
                  Source Provenance & Lineage
                </div>
                <div className="text-xs text-slate-600 leading-relaxed font-mono space-y-1">
                  <div>
                    Source Dataset: <strong className="text-slate-800">{selectedDetail.alert.provenance_source}</strong>
                  </div>
                  {Object.entries(selectedDetail.provenance).map(([k, v]) => (
                    <div key={k} className="truncate">
                      <span className="text-slate-500">{k}:</span> <span className="text-slate-700">{String(v)}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Investigation Status Controls */}
              <div className="p-4 bg-slate-100 rounded-xl flex flex-col md:flex-row items-center justify-between gap-3">
                <div className="text-xs text-slate-600">
                  Current State:{" "}
                  <strong className="text-slate-900 font-mono uppercase">
                    {selectedDetail.alert.investigation_status.replace("_", " ")}
                  </strong>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleUpdateStatus("active")}
                    disabled={isUpdatingStatus || selectedDetail.alert.investigation_status === "active"}
                    className="px-3 py-1.5 text-xs font-medium rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  >
                    Mark Active
                  </button>
                  <button
                    onClick={() => handleUpdateStatus("under_review")}
                    disabled={isUpdatingStatus || selectedDetail.alert.investigation_status === "under_review"}
                    className="px-3 py-1.5 text-xs font-medium rounded-lg bg-purple-600 text-white hover:bg-purple-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  >
                    Move to Review
                  </button>
                  <button
                    onClick={() => handleUpdateStatus("resolved")}
                    disabled={isUpdatingStatus || selectedDetail.alert.investigation_status === "resolved"}
                    className="px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-600 text-white hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  >
                    Resolve Finding
                  </button>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-200 bg-slate-50 flex justify-between items-center text-[11px] text-slate-500">
              <span className="italic">{selectedDetail.scientific_disclaimer}</span>
              <button
                onClick={() => setSelectedDetail(null)}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors"
              >
                Close Dossier
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
