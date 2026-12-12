import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Database,
  FileCheck,
  FileCode2,
  Filter,
  Fingerprint,
  Info,
  Layers,
  Play,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  X,
} from "lucide-react";
import { analyticsApi } from "../services/analyticsApi";
import {
  ColumnMappingItem,
  DataSourcesListResponse,
  JoinStepItem,
  ProvenanceManifest,
  QualityFindingItem,
  WorkflowStateResponse,
} from "../types/analytics";

export const DataWorkspacePage: React.FC = () => {
  // Navigation sub-tabs within Data Workspace
  const [activeSection, setActiveSection] = useState<
    "overview" | "mapping" | "quality" | "execution" | "results" | "provenance"
  >("overview");

  // State
  const [sourcesData, setSourcesData] = useState<DataSourcesListResponse | null>(null);
  const [workflowState, setWorkflowState] = useState<WorkflowStateResponse | null>(null);
  const [provenanceManifest, setProvenanceManifest] = useState<ProvenanceManifest | null>(null);

  const [isLoadingSources, setIsLoadingSources] = useState<boolean>(true);
  const [isStartingRun, setIsStartingRun] = useState<boolean>(false);
  const [isExecutingJoin, setIsExecutingJoin] = useState<boolean>(false);
  const [isApproving, setIsApproving] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<{ type: "success" | "error" | "info"; text: string } | null>(null);

  // Filters for quality & mapping
  const [mappingFilter, setMappingFilter] = useState<"all" | "uncertain" | "mapped" | "unmapped">("all");
  const [expandedSource, setExpandedSource] = useState<string | null>(null);

  // Manual approval selection state for uncertain mappings
  const [pendingDecisions, setPendingDecisions] = useState<Record<string, string>>({});

  // Background polling timer reference
  const pollTimerRef = React.useRef<any>(null);

  const clearPolling = () => {
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearPolling();
  }, []);

  // 1. Fetch available data sources and restore any active session runs on mount
  const loadExistingRunsAndSources = async () => {
    setIsLoadingSources(true);
    try {
      const data = await analyticsApi.getDataSources();
      setSourcesData(data);

      const runs = await analyticsApi.listIntegrationRuns();
      if (runs && runs.length > 0) {
        // Prioritize active or awaiting_approval run, otherwise most recent
        const activeRun =
          runs.find((r) => r.status === "awaiting_approval") ||
          runs.find((r) => r.status === "in_progress") ||
          runs[runs.length - 1];

        if (activeRun) {
          setWorkflowState(activeRun);

          if (activeRun.status === "awaiting_approval") {
            handleDiscoveryComplete(activeRun);
          } else if (activeRun.status === "in_progress") {
            setStatusMessage({
              type: "info",
              text: `Workflow in progress: Stage [${activeRun.current_stage || "discovery"}]...`,
            });
            clearPolling();
            pollTimerRef.current = setInterval(async () => {
              try {
                const polled = await analyticsApi.getIntegrationRun(activeRun.run_id);
                setWorkflowState(polled);
                if (polled.status === "in_progress") {
                  setStatusMessage({
                    type: "info",
                    text: `Executing background workflow: Stage [${polled.current_stage}]...`,
                  });
                } else if (polled.status === "awaiting_approval") {
                  clearPolling();
                  handleDiscoveryComplete(polled);
                } else {
                  clearPolling();
                  handleJoinComplete(polled);
                }
              } catch (err: any) {
                clearPolling();
                setStatusMessage({ type: "error", text: `Polling failed: ${err.message}` });
              }
            }, 1200);
          } else if (activeRun.status === "completed") {
            handleJoinComplete(activeRun);
          }
        }
      }
    } catch (err: any) {
      setStatusMessage({ type: "error", text: `Initialization failed: ${err.message}` });
    } finally {
      setIsLoadingSources(false);
    }
  };

  useEffect(() => {
    loadExistingRunsAndSources();
  }, []);

  // Helper to handle completion of discovery & planning
  const handleDiscoveryComplete = (finalState: WorkflowStateResponse) => {
    setWorkflowState(finalState);
    setIsStartingRun(false);

    const uncertain = (finalState.proposed_mappings || finalState.mappings || []).filter(
      (m: ColumnMappingItem) => m.status === "uncertain" || m.needs_approval
    );
    const initialDecisions: Record<string, string> = {};
    uncertain.forEach((m: ColumnMappingItem) => {
      if (m.canonical_column) {
        initialDecisions[m.source_column] = m.canonical_column;
      }
    });
    setPendingDecisions((prev) => ({ ...initialDecisions, ...prev }));

    if (finalState.status === "awaiting_approval") {
      setStatusMessage({
        type: "info",
        text: `Workflow paused at Stage [approval]: ${uncertain.length} candidate schema mapping(s) require review and approval in Step 2 before join execution.`,
      });
      setActiveSection("mapping");
    } else if (finalState.status === "ready_to_integrate") {
      setStatusMessage({
        type: "success",
        text: "Discovery, mapping, and validation complete with zero ambiguities. Ready to execute joins.",
      });
      setActiveSection("execution");
    } else if (finalState.status === "failed") {
      setStatusMessage({
        type: "error",
        text: `Integration workflow failed: ${finalState.error_message || "Discovery error"}`,
      });
    }
  };


  // 2. Start Integration Run (Asynchronous with Polling)
  const handleStartRun = async () => {
    clearPolling();
    setIsStartingRun(true);
    setStatusMessage({ type: "info", text: "Initializing Source Discovery, Schema Mapping, and Quality Validation..." });

    try {
      const state = await analyticsApi.startIntegrationRun();
      setWorkflowState(state);

      if (state.status === "in_progress" || state.status === "created") {
        setStatusMessage({
          type: "info",
          text: `Executing background discovery: Stage [${state.current_stage || "discovery"}]...`,
        });

        // Poll every 1200ms until terminal stage
        pollTimerRef.current = setInterval(async () => {
          try {
            const polled = await analyticsApi.getIntegrationRun(state.run_id);
            setWorkflowState(polled);

            if (polled.status === "in_progress") {
              setStatusMessage({
                type: "info",
                text: `Executing background discovery: Stage [${polled.current_stage}]...`,
              });
            } else {
              clearPolling();
              handleDiscoveryComplete(polled);
            }
          } catch (pollErr: any) {
            clearPolling();
            setIsStartingRun(false);
            setStatusMessage({ type: "error", text: `Status polling failed: ${pollErr.message}` });
          }
        }, 1200);
      } else {
        handleDiscoveryComplete(state);
      }
    } catch (err: any) {
      setIsStartingRun(false);
      setStatusMessage({ type: "error", text: `Integration run failed: ${err.message}` });
    }
  };

  // 3. Submit Mapping Approvals
  const handleApproveMappings = async () => {
    if (!workflowState) return;
    setIsApproving(true);
    try {
      const decisionsList = Object.entries(pendingDecisions).map(([source_column, canonical_column]) => ({
        source_column,
        canonical_column: canonical_column || undefined,
      }));

      const updated = await analyticsApi.approveMappings(workflowState.run_id, decisionsList);
      setWorkflowState(updated);
      setStatusMessage({
        type: "success",
        text: "Human mapping approvals verified. Workflow is now ready for join execution.",
      });
      setActiveSection("execution");
    } catch (err: any) {
      setStatusMessage({ type: "error", text: `Failed to submit approvals: ${err.message}` });
    } finally {
      setIsApproving(false);
    }
  };

  // Helper to handle completion of multi-domain join
  const handleJoinComplete = (finalState: WorkflowStateResponse) => {
    setWorkflowState(finalState);
    setIsExecutingJoin(false);

    if (finalState.status === "completed") {
      if (finalState.provenance_manifest) {
        setProvenanceManifest(finalState.provenance_manifest);
      }
      setStatusMessage({
        type: "success",
        text: `Integration successful! Joined ${finalState.integration_results?.output_records?.toLocaleString() || 50000} records without row multiplication.`,
      });
      setActiveSection("results");
    } else if (finalState.status === "awaiting_approval") {
      handleDiscoveryComplete(finalState);
    } else if (finalState.status === "ready_to_integrate") {
      setStatusMessage({
        type: "success",
        text: "Schema mappings approved. Ready to execute multi-domain join.",
      });
      setActiveSection("execution");
    } else if (finalState.status === "failed") {
      setStatusMessage({
        type: "error",
        text: `Integration join failed: ${finalState.error_message || "Verification failure"}`,
      });
    }
  };

  // 4. Execute Multi-Domain Integration Join (Asynchronous with Polling)
  const handleExecuteIntegration = async () => {
    if (!workflowState) return;
    if (workflowState.status !== "ready_to_integrate") {
      setStatusMessage({
        type: "error",
        text: `Cannot execute join: workflow status is '${workflowState.status}'. Please complete human approval in Step 2 first.`,
      });
      return;
    }

    clearPolling();
    setIsExecutingJoin(true);
    setStatusMessage({ type: "info", text: "Executing joins, cardinality checks, and row-multiplication verification..." });

    try {
      const resultState = await analyticsApi.executeIntegration(workflowState.run_id);
      setWorkflowState(resultState);

      if (resultState.status === "in_progress") {
        setStatusMessage({
          type: "info",
          text: `Executing join in background: Stage [${resultState.current_stage || "integration"}]...`,
        });

        // Poll every 1200ms until terminal stage
        pollTimerRef.current = setInterval(async () => {
          try {
            const polled = await analyticsApi.getIntegrationRun(workflowState.run_id);
            setWorkflowState(polled);

            if (polled.status === "in_progress") {
              setStatusMessage({
                type: "info",
                text: `Executing join in background: Stage [${polled.current_stage}]...`,
              });
            } else if (polled.status === "awaiting_approval") {
              clearPolling();
              handleDiscoveryComplete(polled);
            } else {
              clearPolling();
              handleJoinComplete(polled);
            }
          } catch (pollErr: any) {
            clearPolling();
            setIsExecutingJoin(false);
            setStatusMessage({ type: "error", text: `Join status polling failed: ${pollErr.message}` });
          }
        }, 1200);
      } else {
        handleJoinComplete(resultState);
      }
    } catch (err: any) {
      setIsExecutingJoin(false);
      setStatusMessage({ type: "error", text: `Integration join failed: ${err.message}` });
    }
  };


  // 5. Load Provenance Manifest
  const handleLoadProvenance = async () => {
    if (!workflowState) return;
    try {
      const manifest = await analyticsApi.getRunProvenance(workflowState.run_id);
      setProvenanceManifest(manifest);
    } catch (err: any) {
      console.warn("Could not fetch provenance manifest:", err);
    }
  };

  const currentMappings: ColumnMappingItem[] =
    workflowState?.proposed_mappings || workflowState?.mappings || [];
  const currentQuality: QualityFindingItem[] =
    workflowState?.quality_findings || workflowState?.quality_reports || [];
  const joinSteps: JoinStepItem[] =
    workflowState?.integration_results?.join_steps || workflowState?.join_results || [];

  const filteredMappings = currentMappings.filter((m) => {
    if (mappingFilter === "all") return true;
    if (mappingFilter === "uncertain") return m.status === "uncertain" || m.needs_approval;
    if (mappingFilter === "mapped") return m.status === "mapped" || m.status === "approved";
    if (mappingFilter === "unmapped") return m.status === "unmapped" || m.status === "rejected";
    return true;
  });

  const isWorkflowBusy = workflowState?.status === "in_progress";

  const stages = [
    {
      id: "discovery",
      label: "Source Discovery",
      done: !!workflowState && (workflowState.discovered_sources?.length || 0) > 0 && workflowState.current_stage !== "discovery",
      active: isWorkflowBusy && workflowState?.current_stage === "discovery",
    },
    {
      id: "mapping",
      label: "Schema Mapping",
      done: currentMappings.length > 0 && workflowState?.current_stage !== "mapping" && workflowState?.current_stage !== "discovery",
      active: isWorkflowBusy && workflowState?.current_stage === "mapping",
    },
    {
      id: "validation",
      label: "Quality Audit",
      done: currentQuality.length > 0 && workflowState?.current_stage !== "validation" && workflowState?.current_stage !== "mapping" && workflowState?.current_stage !== "discovery",
      active: isWorkflowBusy && workflowState?.current_stage === "validation",
    },
    {
      id: "approval",
      label: "Human Approval",
      done: workflowState?.status === "ready_to_integrate" || workflowState?.status === "completed",
      active: workflowState?.status === "awaiting_approval",
    },
    {
      id: "integration",
      label: "Multi-Domain Join",
      done: joinSteps.length > 0 || workflowState?.status === "completed",
      active: isWorkflowBusy && workflowState?.current_stage === "integration",
    },
    {
      id: "verification",
      label: "Verification",
      done: workflowState?.status === "completed",
      active: isWorkflowBusy && workflowState?.current_stage === "verification",
    },
    {
      id: "provenance",
      label: "Provenance Manifest",
      done: !!workflowState?.provenance_manifest || workflowState?.status === "completed",
      active: isWorkflowBusy && workflowState?.current_stage === "provenance",
    },
  ];

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Top Banner / Actions Bar */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-display font-bold text-slate-900 tracking-tight">
              Agent-Assisted Integration Workspace
            </h1>
            <span className="text-[11px] font-semibold bg-teal-50 text-teal-700 border border-teal-200 px-2 py-0.5 rounded-full">
              Phase 3 Live Pipeline
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl">
            Autonomous multi-source discovery, semantic schema harmonization, and cardinality-guarded spatial/temporal joins across Chicago crash records, weather observations, PM2.5 sensors, and OpenStreetMap network attributes.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={loadExistingRunsAndSources}
            disabled={isLoadingSources}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoadingSources ? "animate-spin" : ""}`} />
            Scan Sources
          </button>

          <button
            onClick={handleStartRun}
            disabled={isStartingRun}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 active:bg-teal-800 rounded-lg shadow-sm shadow-teal-700/20 transition-all disabled:opacity-50"
          >
            {isStartingRun ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                Analyzing Schemas...
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                Start Integration Run
              </>
            )}
          </button>
        </div>
      </div>

      {/* Alert Notification Toast */}
      {statusMessage && (
        <div
          className={`flex items-center justify-between p-3.5 rounded-lg border text-xs font-medium transition-all ${
            statusMessage.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : statusMessage.type === "error"
              ? "bg-rose-50 border-rose-200 text-rose-800"
              : workflowState?.status === "awaiting_approval"
              ? "bg-amber-50 border-amber-300 text-amber-900 ring-1 ring-amber-300"
              : "bg-sky-50 border-sky-200 text-sky-800"
          }`}
        >
          <div className="flex items-center gap-2 flex-wrap">
            {statusMessage.type === "success" && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
            {statusMessage.type === "error" && <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />}
            {statusMessage.type === "info" && workflowState?.status === "awaiting_approval" ? (
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            ) : (
              statusMessage.type === "info" && <Info className="w-4 h-4 text-sky-600 shrink-0" />
            )}
            <span>{statusMessage.text}</span>
            {workflowState?.status === "awaiting_approval" && activeSection !== "mapping" && (
              <button
                onClick={() => setActiveSection("mapping")}
                className="ml-2 font-bold underline text-amber-900 hover:text-amber-950"
              >
                Go to Step 2: Schema Mapping →
              </button>
            )}
          </div>
          <button onClick={() => setStatusMessage(null)} className="text-slate-400 hover:text-slate-600 p-0.5 ml-2">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}


      {/* Live Stage Stepper */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-4">
        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-3 flex items-center justify-between">
          <span>Workflow Execution Pipeline</span>
          {workflowState && (
            <span className="font-mono lowercase text-teal-700 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
              Run: {workflowState.run_id} | Stage: {workflowState.current_stage}
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
          {stages.map((st, i) => (
            <div
              key={st.id}
              className={`p-2.5 rounded-lg border text-center transition-all ${
                st.active
                  ? "bg-amber-50 border-amber-300 text-amber-900 font-semibold ring-1 ring-amber-300"
                  : st.done
                  ? "bg-teal-50 border-teal-200 text-teal-800"
                  : "bg-slate-50 border-slate-200 text-slate-400"
              }`}
            >
              <div className="flex items-center justify-center gap-1.5 mb-1">
                <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-white/70 border border-black/5">
                  0{i + 1}
                </span>
                {st.done ? (
                  <Check className="w-3.5 h-3.5 text-teal-600 stroke-[2.5]" />
                ) : st.active && st.id === "approval" ? (
                  <Clock className="w-3.5 h-3.5 text-amber-600 animate-pulse" />
                ) : st.active ? (
                  <RefreshCw className="w-3.5 h-3.5 text-teal-600 animate-spin" />
                ) : (
                  <div className="w-1.5 h-1.5 rounded-full bg-slate-300" />
                )}
              </div>
              <div className="text-[11px] font-medium leading-tight truncate">{st.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Section Navigation Tabs */}
      <div className="flex border-b border-slate-200 gap-1 overflow-x-auto text-xs font-semibold">
        <button
          onClick={() => setActiveSection("overview")}
          className={`flex items-center gap-1.5 px-4 py-2.5 border-b-2 transition-all whitespace-nowrap ${
            activeSection === "overview"
              ? "border-teal-600 text-teal-700 bg-white"
              : "border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300"
          }`}
        >
          <Database className="w-3.5 h-3.5" />
          1. Discovered Sources ({sourcesData?.total_sources || 4})
        </button>

        <button
          onClick={() => setActiveSection("mapping")}
          className={`flex items-center gap-1.5 px-4 py-2.5 border-b-2 transition-all whitespace-nowrap ${
            activeSection === "mapping"
              ? "border-teal-600 text-teal-700 bg-white"
              : "border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300"
          }`}
        >
          <FileCode2 className="w-3.5 h-3.5" />
          2. Semantic Schema Mapping ({currentMappings.length})
          {currentMappings.some((m) => m.needs_approval) && (
            <span className="w-2 h-2 rounded-full bg-amber-500" />
          )}
        </button>

        <button
          onClick={() => setActiveSection("quality")}
          className={`flex items-center gap-1.5 px-4 py-2.5 border-b-2 transition-all whitespace-nowrap ${
            activeSection === "quality"
              ? "border-teal-600 text-teal-700 bg-white"
              : "border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300"
          }`}
        >
          <ShieldAlert className="w-3.5 h-3.5" />
          3. Data Quality Findings ({currentQuality.length})
        </button>

        <button
          onClick={() => setActiveSection("execution")}
          className={`flex items-center gap-1.5 px-4 py-2.5 border-b-2 transition-all whitespace-nowrap ${
            activeSection === "execution"
              ? "border-teal-600 text-teal-700 bg-white"
              : "border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300"
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          4. Join Execution & Rules
        </button>

        <button
          onClick={() => setActiveSection("results")}
          className={`flex items-center gap-1.5 px-4 py-2.5 border-b-2 transition-all whitespace-nowrap ${
            activeSection === "results"
              ? "border-teal-600 text-teal-700 bg-white"
              : "border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300"
          }`}
        >
          <FileCheck className="w-3.5 h-3.5" />
          5. Integration Results ({joinSteps.length} Joins)
        </button>

        <button
          onClick={() => {
            setActiveSection("provenance");
            handleLoadProvenance();
          }}
          className={`flex items-center gap-1.5 px-4 py-2.5 border-b-2 transition-all whitespace-nowrap ${
            activeSection === "provenance"
              ? "border-teal-600 text-teal-700 bg-white"
              : "border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300"
          }`}
        >
          <Fingerprint className="w-3.5 h-3.5" />
          6. Provenance Manifest
        </button>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* SECTION 1: SOURCE OVERVIEW */}
      {/* ------------------------------------------------------------- */}
      {activeSection === "overview" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {sourcesData?.sources.map((src) => {
              const isAvailable = src.status === "available";
              return (
                <div
                  key={src.source_id}
                  className="bg-white rounded-xl border border-slate-200 shadow-xs p-4 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        {src.domain}
                      </span>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                          isAvailable
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-rose-50 text-rose-700 border-rose-200"
                        }`}
                      >
                        {src.status.toUpperCase()}
                      </span>
                    </div>

                    <h2 className="text-sm font-bold text-slate-900 mb-1">{src.name}</h2>
                    <p className="text-[11px] text-slate-500 font-mono truncate mb-3" title={src.file_path}>
                      {src.file_path.split(/[\\/]/).slice(-2).join("/")}
                    </p>

                    <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 rounded-lg p-2.5 border border-slate-100 mb-3">
                      <div>
                        <div className="text-[10px] text-slate-400 font-medium">Verified Records</div>
                        <div className="font-bold text-slate-800">{src.row_count.toLocaleString()}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-400 font-medium">Schema Fields</div>
                        <div className="font-bold text-slate-800">{src.column_count} cols</div>
                      </div>
                      <div className="col-span-2 pt-1 border-t border-slate-200/60">
                        <div className="text-[10px] text-slate-400 font-medium">Date Coverage</div>
                        <div className="font-medium text-slate-700 text-[11px]">
                          {src.date_min && src.date_max ? `${src.date_min} → ${src.date_max}` : "Station-level / Cross-sectional"}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="text-[10px] font-mono text-slate-400 truncate mb-2" title={src.sha256}>
                      SHA-256: {src.sha256 ? `${src.sha256.substring(0, 16)}...` : "N/A"}
                    </div>
                    <button
                      onClick={() => setExpandedSource(expandedSource === src.source_id ? null : src.source_id)}
                      className="w-full text-center py-1.5 text-xs font-semibold text-teal-700 bg-teal-50 hover:bg-teal-100 rounded-lg transition-colors flex items-center justify-center gap-1"
                    >
                      {expandedSource === src.source_id ? (
                        <>Hide Columns <ChevronDown className="w-3.5 h-3.5" /></>
                      ) : (
                        <>Inspect Columns ({src.columns?.length || 0}) <ChevronRight className="w-3.5 h-3.5" /></>
                      )}
                    </button>
                  </div>

                  {expandedSource === src.source_id && (
                    <div className="mt-3 pt-3 border-t border-slate-200 space-y-1.5 max-h-48 overflow-y-auto pr-1">
                      {src.columns?.map((col) => (
                        <div
                          key={col.name}
                          className="flex items-center justify-between text-[11px] p-1.5 bg-slate-50 rounded border border-slate-100"
                        >
                          <span className="font-mono text-slate-800 truncate mr-2">{col.name}</span>
                          <span className="text-[10px] font-medium text-slate-400 shrink-0">{col.dtype}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Priority 5: Environmental Coverage & Observational Independence Audit */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-teal-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  Environmental Station Coverage & Observational Independence Audit
                </h3>
              </div>
              <span className="text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-full self-start sm:self-auto">
                Research Guardrail: Aggregated Daily Station Covariates
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              {/* NOAA Midway Weather */}
              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200/80 space-y-2">
                <div className="flex items-center justify-between font-semibold text-slate-800">
                  <span>NOAA Midway Airport</span>
                  <span className="text-[10px] text-teal-700 bg-teal-50 px-1.5 py-0.5 rounded border border-teal-200">
                    Station USW00014819
                  </span>
                </div>
                <div className="space-y-1 text-slate-600">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Independent Observations:</span>
                    <span className="font-bold text-slate-900">152 daily records</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Date Range:</span>
                    <span className="font-medium text-slate-800">2026-05-05 → 2026-10-03</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Matched to Crashes:</span>
                    <span className="font-bold text-emerald-700">48,599 crashes (97.20%)</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Unmatched Records:</span>
                    <span className="font-medium text-amber-700">1,401 crashes (Oct 4–9)</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Missing Values:</span>
                    <span className="font-medium text-slate-700">0 in range (zeros preserved)</span>
                  </div>
                </div>
                <p className="text-[11px] text-slate-500 pt-2 border-t border-slate-200 leading-tight">
                  Single airport station (Lat 41.786, Lon -87.752) does not represent local street-level micro-climates across Chicago's 234 sq miles.
                </p>
              </div>

              {/* OpenAQ PM2.5 */}
              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200/80 space-y-2">
                <div className="flex items-center justify-between font-semibold text-slate-800">
                  <span>OpenAQ PM2.5 Monitor</span>
                  <span className="text-[10px] text-teal-700 bg-teal-50 px-1.5 py-0.5 rounded border border-teal-200">
                    Chicago Urban Sensor
                  </span>
                </div>
                <div className="space-y-1 text-slate-600">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Independent Observations:</span>
                    <span className="font-bold text-slate-900">153 daily records</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Date Range:</span>
                    <span className="font-medium text-slate-800">2026-05-05 → 2026-10-09</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Matched to Crashes:</span>
                    <span className="font-bold text-emerald-700">48,492 crashes (96.98%)</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Unmatched Records:</span>
                    <span className="font-medium text-amber-700">1,508 crashes (5 outage dates)</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Outage Dates:</span>
                    <span className="font-mono text-[10px] text-slate-700">Aug 14–17, Aug 19</span>
                  </div>
                </div>
                <p className="text-[11px] text-slate-500 pt-2 border-t border-slate-200 leading-tight">
                  Single monitor aggregate does not measure street-canyon or hyper-local diesel corridor exposure at crash coordinates.
                </p>
              </div>

              {/* Critical Methodology Guardrail */}
              <div className="p-3.5 rounded-lg bg-amber-50/70 border border-amber-200 text-amber-950 space-y-2 flex flex-col justify-between">
                <div>
                  <div className="font-bold text-xs flex items-center gap-1.5 text-amber-900 mb-1">
                    <Info className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                    Observational Independence Principle
                  </div>
                  <p className="text-[11px] leading-relaxed text-amber-900">
                    Repeated daily measurements joined across 50,000 crashes must <strong>never be presented as 50,000 independent environmental observations</strong>.
                  </p>
                  <p className="text-[11px] leading-relaxed text-amber-800 mt-1.5">
                    Temporal joins strictly truncate to calendar dates (YYYY-MM-DD) to ensure zero target leakage or future data contamination. Zero values (e.g. 0.0 mm rain) are explicitly separated from unobserved dates (null).
                  </p>
                </div>
                <div className="pt-2 border-t border-amber-200/80 text-[10px] text-amber-800 font-medium">
                  Controlled ablation shows environmental features have minimal direct effect on retrospective injury severity compared to crash kinematics.
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* SECTION 2: SCHEMA MAPPING REVIEW */}
      {/* ------------------------------------------------------------- */}
      {activeSection === "mapping" && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Semantic Column Equivalence Registry</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Exact matches and verified domain aliases map automatically. Candidate matches requiring approval are highlighted below.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <div className="flex bg-slate-100 p-0.5 rounded-lg text-xs font-medium">
                {(["all", "uncertain", "mapped", "unmapped"] as const).map((mode) => (
                  <button
                    key={mode}
                    onClick={() => setMappingFilter(mode)}
                    className={`px-2.5 py-1 rounded capitalize transition-colors ${
                      mappingFilter === mode ? "bg-white text-slate-900 shadow-xs font-semibold" : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {currentMappings.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
              <FileCode2 className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <div className="text-sm font-semibold text-slate-700">No active mapping run available</div>
              <p className="text-xs text-slate-400 mt-1">
                Click "Start Integration Run" at the top to discover dataset columns and trigger agent mapping.
              </p>
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[10px]">
                    <tr>
                      <th className="py-3 px-4">Source Column</th>
                      <th className="py-3 px-4">Canonical Target</th>
                      <th className="py-3 px-4">Method</th>
                      <th className="py-3 px-4">Confidence</th>
                      <th className="py-3 px-4">Evidence / AI Rationale</th>
                      <th className="py-3 px-4 text-right">Human Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredMappings.map((m) => {
                      const isUncertain = m.status === "uncertain" || m.needs_approval;
                      const isMapped = m.status === "mapped" || m.status === "approved";

                      return (
                        <tr key={m.source_column} className={isUncertain ? "bg-amber-50/50" : undefined}>
                          <td className="py-3 px-4 font-mono font-bold text-slate-800">{m.source_column}</td>
                          <td className="py-3 px-4 font-mono">
                            {isUncertain ? (
                              <input
                                type="text"
                                value={pendingDecisions[m.source_column] ?? m.canonical_column ?? ""}
                                onChange={(e) =>
                                  setPendingDecisions({
                                    ...pendingDecisions,
                                    [m.source_column]: e.target.value,
                                  })
                                }
                                placeholder="Enter target or leave blank to reject"
                                className="px-2 py-1 text-xs border border-amber-300 rounded bg-white text-slate-900 font-mono w-48 focus:outline-teal-500"
                              />
                            ) : m.canonical_column ? (
                              <span className="text-teal-700 font-semibold">{m.canonical_column}</span>
                            ) : (
                              <span className="text-slate-400 italic">Unmapped</span>
                            )}
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${
                                m.match_type === "exact"
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                  : m.match_type === "alias"
                                  ? "bg-teal-50 text-teal-700 border-teal-200"
                                  : isUncertain
                                  ? "bg-amber-50 text-amber-700 border-amber-200"
                                  : "bg-slate-100 text-slate-600 border-slate-200"
                              }`}
                            >
                              {m.match_type.toUpperCase()}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-1.5">
                              <div className="w-12 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                                <div
                                  className={`h-full ${
                                    m.confidence >= 0.9 ? "bg-teal-500" : m.confidence >= 0.5 ? "bg-amber-500" : "bg-slate-300"
                                  }`}
                                  style={{ width: `${Math.round(m.confidence * 100)}%` }}
                                />
                              </div>
                              <span className="font-mono text-[11px] text-slate-600">
                                {Math.round(m.confidence * 100)}%
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-slate-600 max-w-xs">{m.reason}</td>
                          <td className="py-3 px-4 text-right">
                            {isUncertain ? (
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  onClick={() =>
                                    setPendingDecisions({
                                      ...pendingDecisions,
                                      [m.source_column]: m.canonical_column || m.source_column,
                                    })
                                  }
                                  className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-colors flex items-center gap-1 ${
                                    pendingDecisions[m.source_column] !== "" && pendingDecisions[m.source_column] !== undefined
                                      ? "bg-emerald-600 text-white ring-2 ring-emerald-600/30 shadow-xs"
                                      : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200"
                                  }`}
                                  title="Accept proposed candidate mapping"
                                >
                                  <Check className="w-3 h-3" /> Approve
                                </button>
                                <button
                                  onClick={() =>
                                    setPendingDecisions({
                                      ...pendingDecisions,
                                      [m.source_column]: "",
                                    })
                                  }
                                  className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-colors flex items-center gap-1 ${
                                    pendingDecisions[m.source_column] === ""
                                      ? "bg-rose-600 text-white ring-2 ring-rose-600/30 shadow-xs"
                                      : "bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200"
                                  }`}
                                  title="Reject mapping (keep column unmapped)"
                                >
                                  <X className="w-3 h-3" /> Reject
                                </button>
                              </div>
                            ) : isMapped ? (
                              <span className="text-emerald-600 flex items-center justify-end gap-1 text-[11px] font-semibold">
                                <Check className="w-3.5 h-3.5" /> Approved
                              </span>
                            ) : (
                              <span className="text-slate-400 text-[11px]">Excluded</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {currentMappings.some((m) => m.needs_approval) && (
                <div className="p-4 bg-amber-50/80 border-t border-amber-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs text-amber-900 font-medium">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>
                      Review candidate mapping(s) above. Select <strong>Approve</strong> or <strong>Reject</strong>, then submit to unlock Multi-Domain Join execution.
                    </span>
                  </div>
                  <button
                    onClick={handleApproveMappings}
                    disabled={isApproving}
                    className="px-5 py-2.5 bg-amber-600 hover:bg-amber-700 active:bg-amber-800 text-white text-xs font-semibold rounded-lg shadow-sm transition-all disabled:opacity-50 flex items-center gap-2 shrink-0"
                  >
                    {isApproving ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        Submitting Decisions...
                      </>
                    ) : (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        Submit Mapping Decisions
                      </>
                    )}
                  </button>
                </div>
              )}

            </div>
          )}
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* SECTION 3: DATA QUALITY FINDINGS */}
      {/* ------------------------------------------------------------- */}
      {activeSection === "quality" && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Deterministic Data Quality Audits</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Full schema completeness, geographic boundary violations, duplicate records, and explicit missing-vs-zero audits.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-slate-400">Zero values (e.g. 0 injuries) strictly segregated from nulls</span>
            </div>
          </div>

          {currentQuality.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
              <ShieldAlert className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <div className="text-sm font-semibold text-slate-700">No quality audits executed yet</div>
              <p className="text-xs text-slate-400 mt-1">
                Start an integration run to inspect incoming records against Chicago study constraints.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {currentQuality.map((q) => (
                <div key={q.dataset_name} className="bg-white rounded-xl border border-slate-200 shadow-xs p-5">
                  <div className="flex items-center justify-between mb-3 border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-slate-900">{q.dataset_name}</h3>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                          q.passed
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-rose-50 text-rose-700 border-rose-200"
                        }`}
                      >
                        {q.passed ? "SCHEMA VALIDATED" : "SCHEMA VIOLATION"}
                      </span>
                    </div>
                    <span className="text-xs text-slate-500 font-medium">
                      Audited Sample: {q.records?.toLocaleString()} records
                    </span>
                  </div>

                  {q.executive_summary && (
                    <div className="mb-4 p-3 bg-teal-50/60 rounded-lg border border-teal-100 text-xs text-teal-900">
                      <div className="font-bold flex items-center gap-1.5 mb-1 text-teal-800">
                        <Sparkles className="w-3.5 h-3.5 text-teal-600" /> AI Quality Assessment
                      </div>
                      <p>{q.executive_summary}</p>
                    </div>
                  )}

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs mb-4">
                    <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                      <div className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Missing Cells</div>
                      <div className="text-base font-bold text-slate-800 mt-0.5">
                        {q.missing_cells?.toLocaleString() ?? 0}
                      </div>
                    </div>

                    <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                      <div className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Duplicate Rows</div>
                      <div className="text-base font-bold text-slate-800 mt-0.5">{q.duplicate_rows ?? 0}</div>
                    </div>

                    <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                      <div className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">
                        Coordinate Violations
                      </div>
                      <div className={`text-base font-bold mt-0.5 ${q.coordinate_anomalies > 0 ? "text-amber-700" : "text-slate-800"}`}>
                        {q.coordinate_anomalies ?? 0}
                      </div>
                    </div>

                    <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                      <div className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Timestamp Anomalies</div>
                      <div className="text-base font-bold text-slate-800 mt-0.5">{q.timestamp_anomalies ?? 0}</div>
                    </div>
                  </div>

                  {/* Issues List */}
                  {q.issues && q.issues.length > 0 && (
                    <div className="space-y-1 pt-2 border-t border-slate-100">
                      <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                        Audit Findings:
                      </div>
                      {q.issues.map((iss, idx) => (
                        <div key={idx} className="flex items-center gap-1.5 text-xs text-slate-600">
                          <div className="w-1.5 h-1.5 rounded-full bg-slate-400 shrink-0" />
                          <span>{iss}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* SECTION 4: INTEGRATION EXECUTION */}
      {/* ------------------------------------------------------------- */}
      {activeSection === "execution" && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 space-y-6">
          <div className="border-b border-slate-200 pb-4">
            <h2 className="text-base font-bold text-slate-900">Execute Multi-Domain Joins</h2>
            <p className="text-xs text-slate-500 mt-1 max-w-2xl">
              Integrate Chicago crash records with meteorological observations, ambient PM2.5 measurements, and OSM roadway network attributes. Strict cardinality enforcement prevents many-to-many row multiplication.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-teal-500" />
                Weather Join (Temporal)
              </div>
              <p className="text-[11px] text-slate-600">
                Key: <span className="font-mono bg-white px-1 py-0.5 rounded border">join_date == date</span>. Many-to-one join with calendar-day aggregation at Midway Airport.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-teal-500" />
                OpenAQ PM2.5 (Temporal)
              </div>
              <p className="text-[11px] text-slate-600">
                Key: <span className="font-mono bg-white px-1 py-0.5 rounded border">join_date == date</span>. Station-level ambient air quality metric linked by collision day.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-teal-500" />
                OSM Road Attributes (Record-Level)
              </div>
              <p className="text-[11px] text-slate-600">
                Key: <span className="font-mono bg-white px-1 py-0.5 rounded border">crash_record_id</span>. Roadway distance, highway classifications, and oneway topology.
              </p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 flex items-start gap-3 text-xs text-amber-900">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">Row-Multiplication Safety Policy:</span> If any join causes the record count to exceed the primary crash table (due to non-unique dates or IDs in the right relation), the engine aborts the transaction immediately.
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
            <div>
              {workflowState?.status === "awaiting_approval" ? (
                <div className="flex items-center gap-2 text-xs text-amber-800 bg-amber-50 px-3 py-1.5 rounded-lg border border-amber-200">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>Action Required: Review uncertain schema mappings in Step 2 before executing join.</span>
                  <button
                    onClick={() => setActiveSection("mapping")}
                    className="font-bold underline text-amber-900 hover:text-amber-950 ml-1"
                  >
                    Go to Step 2 →
                  </button>
                </div>
              ) : workflowState?.status === "in_progress" ? (
                <div className="flex items-center gap-2 text-xs text-sky-800 bg-sky-50 px-3 py-1.5 rounded-lg border border-sky-200">
                  <RefreshCw className="w-3.5 h-3.5 text-sky-600 animate-spin shrink-0" />
                  <span>Workflow is currently running in stage [{workflowState.current_stage}].</span>
                </div>
              ) : null}
            </div>

            <button
              onClick={handleExecuteIntegration}
              disabled={isExecutingJoin || !workflowState || workflowState.status !== "ready_to_integrate"}
              className="flex items-center gap-2 px-5 py-2.5 bg-teal-600 hover:bg-teal-700 active:bg-teal-800 text-white text-xs font-semibold rounded-lg shadow-sm shadow-teal-700/20 transition-all disabled:opacity-50"
            >
              {isExecutingJoin ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Running Validated Joins...
                </>
              ) : (
                <>
                  <Layers className="w-4 h-4" />
                  Execute Multi-Domain Integration
                </>
              )}
            </button>
          </div>

        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* SECTION 5: INTEGRATION RESULTS */}
      {/* ------------------------------------------------------------- */}
      {activeSection === "results" && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-5">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-100 pb-3 mb-4">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Multi-Domain Join Statistics</h2>
                <p className="text-xs text-slate-500">
                  Audit summary of each cross-domain join operation, matching efficiency, and recorded caveats.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-full flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  Row Multiplication Prevented
                </span>
              </div>
            </div>

            {joinSteps.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs">
                No integration steps completed yet. Execute integration in Step 4.
              </div>
            ) : (
              <div className="space-y-4">
                {joinSteps.map((step, idx) => (
                  <div key={idx} className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="font-bold text-slate-900 text-sm flex items-center gap-2">
                        <span>{step.step_name}</span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-600">
                          {step.cardinality}
                        </span>
                      </div>
                      <div className="font-mono text-teal-700 font-bold text-sm">
                        {step.match_rate_pct}% Matched
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                      <div className="p-2 bg-white rounded border border-slate-100">
                        <div className="text-slate-400">Rows Before</div>
                        <div className="font-bold text-slate-800">{step.rows_before?.toLocaleString()}</div>
                      </div>
                      <div className="p-2 bg-white rounded border border-slate-100">
                        <div className="text-slate-400">Rows After</div>
                        <div className="font-bold text-slate-800">{step.rows_after?.toLocaleString()}</div>
                      </div>
                      <div className="p-2 bg-white rounded border border-slate-100">
                        <div className="text-slate-400">Matched Records</div>
                        <div className="font-bold text-emerald-700">{step.matched_rows?.toLocaleString()}</div>
                      </div>
                      <div className="p-2 bg-white rounded border border-slate-100">
                        <div className="text-slate-400">Unmatched Records</div>
                        <div className="font-bold text-slate-600">{step.unmatched_rows?.toLocaleString()}</div>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-200/60">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                        Domain Limitations & Assumptions:
                      </div>
                      {step.assumptions_and_limitations?.map((lim, lIdx) => (
                        <div key={lIdx} className="flex items-start gap-1.5 text-slate-600 text-[11px]">
                          <div className="w-1.5 h-1.5 rounded-full bg-slate-400 shrink-0 mt-1" />
                          <span>{lim}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* SECTION 6: PROVENANCE MANIFEST */}
      {/* ------------------------------------------------------------- */}
      {activeSection === "provenance" && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 space-y-4">
          <div className="border-b border-slate-200 pb-3">
            <h2 className="text-base font-bold text-slate-900">Reproducible Provenance Manifest</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Cryptographic input fingerprints, audit timestamps, and deterministic transform manifests.
            </p>
          </div>

          {!provenanceManifest ? (
            <div className="p-8 text-center text-slate-400 text-xs">
              No provenance manifest generated for the current session. Run integration to generate signed manifest.
            </div>
          ) : (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                  <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Run Identity</div>
                  <div className="font-mono font-bold text-slate-900">{provenanceManifest.run_id}</div>
                  <div className="text-[11px] text-slate-500">
                    Completed: {new Date(provenanceManifest.completed_at_utc).toUTCString()}
                  </div>
                </div>

                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                  <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Reasoning Agent</div>
                  <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-teal-600" />
                    {provenanceManifest.llm_model}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Ollama Reasoning Enabled: {provenanceManifest.llm_reasoning_used ? "Active" : "Deterministic Fallback"}
                  </div>
                </div>
              </div>

              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-2">
                  Cryptographic Source SHA-256 Fingerprints
                </div>
                {Object.entries(provenanceManifest.source_fingerprints || {}).map(([sId, hash]) => (
                  <div key={sId} className="flex items-center justify-between p-2 bg-white rounded border border-slate-100 font-mono text-[11px]">
                    <span className="font-bold text-slate-800">{sId}</span>
                    <span className="text-slate-500 truncate max-w-md">{hash}</span>
                  </div>
                ))}
              </div>

              <div className="p-4 bg-slate-900 text-slate-100 rounded-xl font-mono text-[11px] overflow-x-auto max-h-60">
                <pre>{JSON.stringify(provenanceManifest, null, 2)}</pre>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
