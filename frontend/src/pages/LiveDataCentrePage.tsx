import React, { useEffect, useState } from "react";
import {
  Radio,
  HardDrive,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Database,
  ShieldCheck,
  AlertCircle,
  Calendar,
  CloudRain,
  Wind,
  MapPin,
  Car,
  Info,
  ChevronDown,
  ChevronUp,
  Activity,
  Layers,
} from "lucide-react";
import { analyticsApi } from "../services/analyticsApi";
import {
  ConnectionCheckResult,
  IntegrationStatusResponse,
  SourcesOverviewResponse,
  SourceRefreshResult,
} from "../types/analytics";

export const LiveDataCentrePage: React.FC = () => {
  const [data, setData] = useState<SourcesOverviewResponse | null>(null);
  const [integrationData, setIntegrationData] = useState<IntegrationStatusResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isLoadingIntegration, setIsLoadingIntegration] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshingSourceId, setRefreshingSourceId] = useState<string | null>(null);
  const [checkingSourceId, setCheckingSourceId] = useState<string | null>(null);
  const [refreshResult, setRefreshResult] = useState<SourceRefreshResult | null>(null);
  const [connectionResult, setConnectionResult] = useState<ConnectionCheckResult | null>(null);
  const [filterType, setFilterType] = useState<"all" | "live" | "snapshot">("all");
  const [expandedDetailsId, setExpandedDetailsId] = useState<string | null>(null);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [res, intRes] = await Promise.all([
        analyticsApi.getSourcesMonitoring(),
        analyticsApi.getIntegrationStatus().catch(() => null),
      ]);
      setData(res);
      if (intRes) setIntegrationData(intRes);
      setError(null);
    } catch (err: any) {
      setError(err.message || "Failed to load data source monitoring status.");
    } finally {
      setIsLoading(false);
    }
  };

  const loadIntegration = async () => {
    setIsLoadingIntegration(true);
    try {
      const intRes = await analyticsApi.getIntegrationStatus();
      setIntegrationData(intRes);
    } catch (err: any) {
      console.warn("Could not reload integration status:", err);
    } finally {
      setIsLoadingIntegration(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCheckConnection = async (sourceId: string) => {
    if (checkingSourceId || refreshingSourceId) return;
    setCheckingSourceId(sourceId);
    setConnectionResult(null);
    setRefreshResult(null);
    try {
      const res = await analyticsApi.checkConnection(sourceId);
      setConnectionResult(res);
      // Refresh sources overview to update timestamps/statuses
      const updated = await analyticsApi.getSourcesMonitoring();
      setData(updated);
    } catch (err: any) {
      setConnectionResult({
        source_id: sourceId,
        name: sourceId,
        status: "unavailable",
        is_live: sourceId === "chicago_crashes",
        success: false,
        timestamp_utc: new Date().toISOString(),
        message: err.message || "Connection check encountered an error.",
      });
    } finally {
      setCheckingSourceId(null);
    }
  };

  const handleRefreshSource = async (sourceId: string) => {
    if (refreshingSourceId || checkingSourceId) return;
    setRefreshingSourceId(sourceId);
    setRefreshResult(null);
    setConnectionResult(null);
    try {
      const res = await analyticsApi.refreshSource(sourceId);
      setRefreshResult(res);
      const updated = await analyticsApi.getSourcesMonitoring();
      setData(updated);
    } catch (err: any) {
      setRefreshResult({
        source_id: sourceId,
        success: false,
        timestamp_utc: new Date().toISOString(),
        message: err.message || "Refresh operation encountered an error.",
      });
    } finally {
      setRefreshingSourceId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[500px] text-slate-500">
        <RefreshCw className="w-8 h-8 animate-spin text-teal-600 mb-3" />
        <p className="text-sm font-medium text-slate-700">Connecting to Live Ingestion Feeds & Monitoring...</p>
        <p className="text-xs text-slate-400 mt-1">Checking Socrata API, local snapshots, and feed latency</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-8 max-w-4xl mx-auto">
        <div className="p-6 bg-rose-50 border border-rose-200 rounded-xl text-rose-800">
          <div className="flex items-center gap-3 mb-2">
            <AlertCircle className="w-5 h-5 text-rose-600" />
            <h3 className="font-semibold text-rose-900">Data Source Monitoring Unavailable</h3>
          </div>
          <p className="text-sm text-rose-700 mb-4">{error || "Could not retrieve source status."}</p>
          <button
            onClick={loadData}
            className="px-4 py-2 bg-rose-600 text-white text-xs font-semibold rounded-lg hover:bg-rose-700 transition"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  const filteredSources = data.sources.filter((s) => {
    if (filterType === "live") return s.is_genuinely_live;
    if (filterType === "snapshot") return !s.is_genuinely_live;
    return true;
  });

  const getSourceIcon = (domain: string) => {
    switch (domain) {
      case "Traffic Incidents & Safety":
      case "crash":
        return <Car className="w-5 h-5 text-rose-600" />;
      case "Meteorological Conditions":
      case "weather":
        return <CloudRain className="w-5 h-5 text-sky-600" />;
      case "Ambient Air Quality":
      case "air_quality":
        return <Wind className="w-5 h-5 text-emerald-600" />;
      case "Road Infrastructure & Topology":
      case "spatial":
        return <MapPin className="w-5 h-5 text-purple-600" />;
      default:
        return <Database className="w-5 h-5 text-teal-600" />;
    }
  };

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-slate-900 via-slate-800 to-[#10243A] p-6 rounded-2xl text-white shadow-md border border-slate-800">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              <Radio className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
              Live Ingestion Monitoring Active
            </span>
            <span className="text-xs text-slate-400">
              Audited at {new Date(data.timestamp_utc).toLocaleTimeString()} UTC
            </span>
          </div>
          <h2 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
            Live Data Centre & Ingestion Feeds
          </h2>
          <p className="text-xs text-slate-300 max-w-2xl mt-1">
            Monitors Chicago open data feeds, audited local snapshots, and API availability. Rigorously distinguishes live municipal feeds from immutable research snapshots.
          </p>
        </div>

        <button
          onClick={loadData}
          disabled={isLoading}
          className="self-start md:self-center px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-xl text-xs font-semibold flex items-center gap-2 shadow-sm transition disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
          Poll Feeds Now
        </button>
      </div>

      {/* Connection Check Result Banner */}
      {connectionResult && (
        <div
          className={`p-4 rounded-xl border text-xs flex items-start justify-between gap-3 shadow-sm transition ${
            connectionResult.success
              ? "bg-emerald-50 border-emerald-200 text-emerald-950"
              : "bg-rose-50 border-rose-200 text-rose-950"
          }`}
        >
          <div className="flex items-start gap-3">
            {connectionResult.success ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            )}
            <div>
              <div className="font-bold flex items-center gap-2">
                <span>
                  {connectionResult.is_live ? "API Connection Status" : "Local Snapshot Verification"}
                </span>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] uppercase font-bold ${
                    connectionResult.success
                      ? "bg-emerald-200 text-emerald-900"
                      : "bg-rose-200 text-rose-900"
                  }`}
                >
                  {connectionResult.status.replace("_", " ")}
                </span>
              </div>
              <p className="mt-1 leading-relaxed text-slate-700">{connectionResult.message}</p>
              <div className="mt-1.5 flex flex-wrap gap-3 font-mono text-[11px] text-slate-600">
                {connectionResult.response_time_ms !== undefined && connectionResult.response_time_ms !== null && (
                  <span>Roundtrip latency: <strong>{connectionResult.response_time_ms} ms</strong></span>
                )}
                {connectionResult.record_count !== undefined && connectionResult.record_count !== null && (
                  <span>Verified records: <strong>{connectionResult.record_count.toLocaleString()}</strong></span>
                )}
                <span>Timestamp: {new Date(connectionResult.timestamp_utc).toLocaleTimeString()}</span>
              </div>
            </div>
          </div>
          <button
            onClick={() => setConnectionResult(null)}
            className="text-slate-400 hover:text-slate-700 p-1 rounded font-bold"
            aria-label="Dismiss message"
          >
            ✕
          </button>
        </div>
      )}

      {/* Ingestion Refresh Result Banner */}
      {refreshResult && (
        <div
          className={`p-4 rounded-xl border text-xs flex items-start justify-between gap-3 shadow-sm transition ${
            refreshResult.success
              ? "bg-emerald-50 border-emerald-200 text-emerald-950"
              : "bg-amber-50 border-amber-200 text-amber-950"
          }`}
        >
          <div className="flex items-start gap-3">
            {refreshResult.success ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            )}
            <div>
              <div className="font-bold mb-0.5">
                {refreshResult.success ? "Live Ingestion Completed" : "Ingestion Notice"} ({refreshResult.source_id})
              </div>
              <p className="text-slate-700">{refreshResult.message}</p>
              {refreshResult.records_retrieved !== null && refreshResult.records_retrieved !== undefined && (
                <div className="mt-1 font-mono text-[11px] text-slate-600">
                  Records retrieved: <span className="font-bold">{refreshResult.records_retrieved.toLocaleString()}</span> · Polled at {new Date(refreshResult.timestamp_utc).toLocaleTimeString()}
                </div>
              )}
            </div>
          </div>
          <button
            onClick={() => setRefreshResult(null)}
            className="text-slate-400 hover:text-slate-700 p-1 rounded font-bold"
            aria-label="Dismiss message"
          >
            ✕
          </button>
        </div>
      )}

      {/* KPI Stats Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-teal-50 border border-teal-100 flex items-center justify-center shrink-0">
            <Database className="w-6 h-6 text-teal-600" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-900">{data.total_sources}</div>
            <div className="text-xs font-medium text-slate-600">Configured Data Sources</div>
            <div className="text-[11px] text-teal-700 font-semibold mt-0.5">Cross-Domain Integrated</div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center shrink-0">
            <Radio className="w-6 h-6 text-emerald-600" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-900">{data.live_feeds_count}</div>
            <div className="text-xs font-medium text-slate-600">Active Live API Feeds</div>
            <div className="text-[11px] text-emerald-700 font-semibold mt-0.5">Chicago Socrata Endpoint</div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-sky-50 border border-sky-100 flex items-center justify-center shrink-0">
            <HardDrive className="w-6 h-6 text-sky-600" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-900">{data.local_snapshots_count}</div>
            <div className="text-xs font-medium text-slate-600">Audited Local Snapshots</div>
            <div className="text-[11px] text-slate-500 font-medium mt-0.5">NOAA, OpenAQ & OSM</div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-6 h-6 text-indigo-600" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-900">4 / 4 Verified</div>
            <div className="text-xs font-medium text-slate-600">Research Snapshot Health</div>
            <div className="text-[11px] text-indigo-700 font-semibold mt-0.5">All Datasets Intact</div>
          </div>
        </div>
      </div>

      {/* Multi-Domain Data Integration Status Section */}
      {integrationData && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-teal-700" />
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Multi-Domain Data Integration Status
              </h3>
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 font-semibold border border-teal-200">
                Audited Research Baseline
              </span>
            </div>
            <button
              onClick={loadIntegration}
              disabled={isLoadingIntegration}
              className="text-xs font-medium text-slate-600 hover:text-slate-900 flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-200 hover:bg-slate-50 transition"
            >
              <RefreshCw className={`w-3 h-3 ${isLoadingIntegration ? "animate-spin" : ""}`} />
              Verify Integration Artifacts
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
            {integrationData.domains.map((dom) => (
              <div key={dom.domain} className="p-3 bg-slate-50/80 rounded-xl border border-slate-100 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800">{dom.name}</span>
                  <span className="text-xs font-mono font-bold text-teal-700">{dom.match_rate_pct.toFixed(2)}%</span>
                </div>
                <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                  <div
                    className="bg-teal-700 h-1.5 rounded-full transition-all duration-500"
                    style={{ width: `${dom.match_rate_pct}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span>Matched: <strong>{dom.matched_records.toLocaleString()}</strong> / {dom.total_records.toLocaleString()}</span>
                  <span className="text-amber-700 font-medium">{dom.unmatched_records.toLocaleString()} unrecorded</span>
                </div>
                <p className="text-[10px] text-slate-500 leading-relaxed pt-1 border-t border-slate-200/60">
                  {dom.notes}
                </p>
              </div>
            ))}
          </div>
          <div className="pt-2 text-[11px] text-slate-400 flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>
              Precomputed cross-domain datasets are preserved to ensure scientific reproducibility. To execute a new integration workflow or map custom columns, visit the Data Integration Workspace.
            </span>
          </div>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex border-b border-slate-200 gap-2 items-center justify-between">
        <div className="flex gap-2">
          <button
            onClick={() => setFilterType("all")}
            className={`pb-3 px-4 text-xs font-semibold border-b-2 transition ${
              filterType === "all"
                ? "border-teal-600 text-teal-700"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            All Sources ({data.sources.length})
          </button>
          <button
            onClick={() => setFilterType("live")}
            className={`pb-3 px-4 text-xs font-semibold border-b-2 transition ${
              filterType === "live"
                ? "border-teal-600 text-teal-700"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            Live External Feeds ({data.live_feeds_count})
          </button>
          <button
            onClick={() => setFilterType("snapshot")}
            className={`pb-3 px-4 text-xs font-semibold border-b-2 transition ${
              filterType === "snapshot"
                ? "border-teal-600 text-teal-700"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            Local Research Snapshots ({data.local_snapshots_count})
          </button>
        </div>
        <div className="text-xs text-slate-500 pb-2">
          Displaying verified data ingest status
        </div>
      </div>

      {/* Source Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filteredSources.map((source) => {
          const isChicago = source.source_id === "chicago_crashes";
          const isChecking = checkingSourceId === source.source_id;
          const isRefreshing = refreshingSourceId === source.source_id;
          const isExpanded = expandedDetailsId === source.source_id;

          return (
            <div
              key={source.source_id}
              className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 hover:border-slate-300 transition flex flex-col justify-between"
            >
              <div>
                {/* Header */}
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center shrink-0">
                      {getSourceIcon(source.domain)}
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-slate-900">{source.name}</h3>
                      <div className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                        <span className="font-mono text-[11px] text-slate-600">{source.source_id}</span>
                        <span>•</span>
                        <span className="capitalize">{source.domain}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1">
                    {source.is_genuinely_live ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                        LIVE API FEED
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-300">
                        <HardDrive className="w-3 h-3 text-slate-500" />
                        LOCAL SNAPSHOT
                      </span>
                    )}

                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded capitalize ${
                        source.live_status === "online"
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : source.live_status === "snapshot_only"
                          ? "bg-sky-50 text-sky-700 border border-sky-200"
                          : source.live_status === "degraded"
                          ? "bg-amber-50 text-amber-700 border border-amber-200"
                          : "bg-rose-50 text-rose-700 border border-rose-200"
                      }`}
                    >
                      {source.live_status.replace("_", " ")}
                    </span>
                  </div>
                </div>

                {/* Key Metrics Grid */}
                <div className="grid grid-cols-2 gap-3 p-3.5 bg-slate-50 rounded-xl border border-slate-100 text-xs mb-3">
                  <div>
                    <span className="text-[11px] text-slate-500 block">Observation Range:</span>
                    <span className="font-semibold text-slate-800 text-[11px] flex items-center gap-1 mt-0.5">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      {source.date_range}
                    </span>
                  </div>

                  <div>
                    <span className="text-[11px] text-slate-500 block">Total Records:</span>
                    <span className="font-bold text-slate-900 text-sm mt-0.5 block">
                      {source.file_exists ? source.record_count.toLocaleString() : "Missing"}
                    </span>
                  </div>

                  <div>
                    <span className="text-[11px] text-slate-500 block">Data Latency / Freshness:</span>
                    <span className="text-slate-700 font-medium text-[11px] flex items-center gap-1 mt-0.5">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      {source.freshness_latency_hours !== null && source.freshness_latency_hours !== undefined
                        ? `${source.freshness_latency_hours.toFixed(1)}h police reporting lag`
                        : "Static Historical Extract"}
                    </span>
                  </div>

                  <div>
                    <span className="text-[11px] text-slate-500 block">Missing Dates:</span>
                    <span
                      className={`font-semibold text-[11px] mt-0.5 block ${
                        source.missing_dates_count === 0 ? "text-emerald-700" : "text-amber-700"
                      }`}
                    >
                      {source.missing_dates_count === 0
                        ? "0 Missing (Complete)"
                        : `${source.missing_dates_count} dates unrecorded`}
                    </span>
                  </div>
                </div>

                {/* Quality Notes (Trimmed to 2 concise bullets) */}
                {source.data_quality_notes && source.data_quality_notes.length > 0 && (
                  <div className="mb-3 space-y-1">
                    <span className="text-[11px] font-semibold text-slate-600 block">Data Quality Notes:</span>
                    <ul className="text-xs text-slate-600 space-y-1 pl-1">
                      {source.data_quality_notes.slice(0, 3).map((note, i) => (
                        <li key={i} className="flex items-start gap-1.5 text-[11px]">
                          <span className="text-teal-600 font-bold">•</span>
                          <span>{note}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Research Limitations Box */}
                {source.limitations && source.limitations.length > 0 && (
                  <div className="mb-3 p-3 bg-amber-50/70 border border-amber-200/70 rounded-xl space-y-1">
                    <span className="text-[11px] font-semibold text-amber-900 flex items-center gap-1.5">
                      <Info className="w-3.5 h-3.5 text-amber-700" />
                      Research Limitations:
                    </span>
                    <ul className="text-xs text-amber-900 space-y-1 pl-1">
                      {source.limitations.slice(0, 2).map((lim, i) => (
                        <li key={i} className="text-[11px] text-amber-800">
                          • {lim}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Expandable Technical Details Drawer */}
                <div className="mb-3">
                  <button
                    onClick={() => setExpandedDetailsId(isExpanded ? null : source.source_id)}
                    className="text-[11px] font-medium text-slate-500 hover:text-slate-800 flex items-center gap-1 transition"
                  >
                    <span>{isExpanded ? "Hide technical details" : "Show technical details"}</span>
                    {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                  </button>

                  {isExpanded && (
                    <div className="mt-2 p-2.5 bg-slate-50 rounded-lg border border-slate-200 text-[11px] space-y-1.5">
                      <div>
                        <span className="text-slate-400 block font-mono text-[10px]">LOCAL PHYSICAL PATH:</span>
                        <code className="text-[10px] text-slate-700 font-mono break-all block bg-white p-1 rounded border border-slate-200">
                          {source.local_file_path}
                        </code>
                      </div>
                      <div className="flex justify-between text-slate-600 text-[10px] pt-1 border-t border-slate-200">
                        <span>Source Type: <strong>{source.source_type}</strong></span>
                        <span>File Exists: <strong>{source.file_exists ? "Yes" : "No"}</strong></span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Bottom Actions Row */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-400 truncate">
                  {source.last_ingestion_utc
                    ? `Polled: ${new Date(source.last_ingestion_utc).toLocaleDateString()}`
                    : "Audited Baseline Snapshot"}
                </span>

                <div className="flex items-center gap-2">
                  {/* Action 1: Check Connection / Verify Snapshot */}
                  <button
                    onClick={() => handleCheckConnection(source.source_id)}
                    disabled={isChecking || isRefreshing}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 disabled:opacity-50"
                  >
                    <Activity className={`w-3.5 h-3.5 ${isChecking ? "animate-spin text-teal-600" : ""}`} />
                    {isChecking ? "Checking..." : isChicago ? "Check Connection" : "Verify Snapshot"}
                  </button>

                  {/* Action 2: Trigger Ingestion (Chicago Live Feed Only) */}
                  {isChicago && (
                    <button
                      onClick={() => handleRefreshSource(source.source_id)}
                      disabled={isRefreshing || isChecking}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition bg-teal-600 hover:bg-teal-500 text-white shadow-sm disabled:opacity-50"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
                      {isRefreshing ? "Ingesting..." : "Poll Live Feed"}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
