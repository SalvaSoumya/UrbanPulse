import { fetchJson } from "./apiClient";
import {
  ArtifactsHealthResponse,
  CategoryCountItem,
  ColumnCompletenessResponse,
  CrossDomainResponse,
  LiveFeedResponse,
  OverviewAnalyticsResponse,
  SpatialDensityResponse,
  SpatialQueryResponse,
  SystemHealthResponse,
  VariableMetadata,
  DataSourcesListResponse,
  WorkflowStateResponse,
  ProvenanceManifest,
  ModelExplainabilityResponse,
  ResearchEvaluationData,
  ProvenanceOverviewResponse,
  SourcesOverviewResponse,
  SourceRefreshResult,
  ConnectionCheckResult,
  IntegrationStatusResponse,
  ModelInfoItem,
  RetrospectivePredictionRequest,
  RetrospectivePredictionResponse,
  AlertsListResponse,
  AlertsSummary,
  AlertInvestigationDetail,
  AlertItem,
  NetworkOverviewResponse,
  CorridorRiskProfile,
  NetworkScenarioRequest,
  NetworkScenarioResponse,
  AssistantChatRequest,
  AssistantChatResponse,
  AssistantSuggestionItem,
} from "../types/analytics";

export const analyticsApi = {
  getOverview: (forceRefresh = false): Promise<OverviewAnalyticsResponse> => {
    const q = forceRefresh ? "?force_refresh=true" : "";
    return fetchJson<OverviewAnalyticsResponse>(`/api/analytics/overview${q}`);
  },

  getLiveFeed: (limit = 1000, forceRefresh = false): Promise<LiveFeedResponse> => {
    const params = new URLSearchParams({
      limit: limit.toString(),
      force_refresh: forceRefresh.toString(),
    });
    return fetchJson<LiveFeedResponse>(`/api/ingestion/live-feed?${params.toString()}`);
  },

  getArtifactsHealth: (): Promise<ArtifactsHealthResponse> => {
    return fetchJson<ArtifactsHealthResponse>("/api/health/artifacts");
  },

  getSystemHealth: (): Promise<SystemHealthResponse> => {
    return fetchJson<SystemHealthResponse>("/api/health/system");
  },

  getSpatialCrashes: (params?: {
    min_lat?: number;
    max_lat?: number;
    min_lon?: number;
    max_lon?: number;
    crash_type?: string;
    injury_only?: boolean;
    limit?: number;
  }): Promise<SpatialQueryResponse> => {
    const q = new URLSearchParams();
    if (params?.min_lat !== undefined) q.append("min_lat", params.min_lat.toString());
    if (params?.max_lat !== undefined) q.append("max_lat", params.max_lat.toString());
    if (params?.min_lon !== undefined) q.append("min_lon", params.min_lon.toString());
    if (params?.max_lon !== undefined) q.append("max_lon", params.max_lon.toString());
    if (params?.crash_type && params.crash_type !== "ALL") q.append("crash_type", params.crash_type);
    if (params?.injury_only !== undefined) q.append("injury_only", params.injury_only.toString());
    if (params?.limit !== undefined) q.append("limit", params.limit.toString());
    const queryStr = q.toString() ? `?${q.toString()}` : "";
    return fetchJson<SpatialQueryResponse>(`/api/spatial/crashes${queryStr}`);
  },

  getSpatialDensityGrid: (resolution = 0.01): Promise<SpatialDensityResponse> => {
    return fetchJson<SpatialDensityResponse>(`/api/spatial/density-grid?grid_resolution_deg=${resolution}`);
  },

  getCrashTypes: (): Promise<CategoryCountItem[]> => {
    return fetchJson<CategoryCountItem[]>("/api/spatial/crash-types");
  },

  getCrossDomainVariables: (): Promise<VariableMetadata[]> => {
    return fetchJson<VariableMetadata[]>("/api/analytics/cross-domain-variables");
  },

  getCrossDomainData: (varX: string, varY: string, limit = 2000): Promise<CrossDomainResponse> => {
    const params = new URLSearchParams({
      var_x: varX,
      var_y: varY,
      limit: limit.toString(),
    });
    return fetchJson<CrossDomainResponse>(`/api/analytics/cross-domain-data?${params.toString()}`);
  },

  getColumnCompleteness: (): Promise<ColumnCompletenessResponse> => {
    return fetchJson<ColumnCompletenessResponse>("/api/analytics/column-completeness");
  },

  getDataSources: (): Promise<DataSourcesListResponse> => {
    return fetchJson<DataSourcesListResponse>("/api/data-sources/");
  },

  startIntegrationRun: (sourceIds?: string[]): Promise<WorkflowStateResponse> => {
    return fetchJson<WorkflowStateResponse>("/api/integration/runs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ source_ids: sourceIds }),
    });
  },

  listIntegrationRuns: (): Promise<WorkflowStateResponse[]> => {
    return fetchJson<WorkflowStateResponse[]>("/api/integration/runs");
  },

  getIntegrationRun: (runId: string): Promise<WorkflowStateResponse> => {
    return fetchJson<WorkflowStateResponse>(`/api/integration/runs/${runId}`);
  },


  approveMappings: (
    runId: string,
    decisions: { source_column: string; canonical_column?: string | null }[]
  ): Promise<WorkflowStateResponse> => {
    return fetchJson<WorkflowStateResponse>(`/api/integration/runs/${runId}/approve`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ decisions }),
    });
  },

  executeIntegration: (runId: string): Promise<WorkflowStateResponse> => {
    return fetchJson<WorkflowStateResponse>(`/api/integration/runs/${runId}/execute`, {
      method: "POST",
    });
  },

  getRunProvenance: (runId: string): Promise<ProvenanceManifest> => {
    return fetchJson<ProvenanceManifest>(`/api/integration/runs/${runId}/provenance`);
  },

  getModelExplainability: (): Promise<ModelExplainabilityResponse> => {
    return fetchJson<ModelExplainabilityResponse>("/api/analytics/model-explainability");
  },

  getResearchEvaluation: (): Promise<ResearchEvaluationData> => {
    return fetchJson<ResearchEvaluationData>("/api/analytics/research-evaluation");
  },

  // Module 1: Provenance & Health
  getProvenanceOverview: (forceRefresh = false): Promise<ProvenanceOverviewResponse> => {
    const url = forceRefresh ? "/api/health/provenance-overview?force_refresh=true" : "/api/health/provenance-overview";
    return fetchJson<ProvenanceOverviewResponse>(url);
  },

  // Module 2: Live Data Centre
  getSourcesMonitoring: (): Promise<SourcesOverviewResponse> => {
    return fetchJson<SourcesOverviewResponse>("/api/data-sources/monitoring");
  },

  checkConnection: (sourceId: string): Promise<ConnectionCheckResult> => {
    return fetchJson<ConnectionCheckResult>(`/api/data-sources/check-connection/${sourceId}`, {
      method: "POST",
    });
  },

  getIntegrationStatus: (): Promise<IntegrationStatusResponse> => {
    return fetchJson<IntegrationStatusResponse>("/api/data-sources/integration-status");
  },

  refreshSource: (sourceId: string): Promise<SourceRefreshResult> => {
    return fetchJson<SourceRefreshResult>(`/api/data-sources/refresh/${sourceId}`, {
      method: "POST",
    });
  },

  // Module 3: Prediction Lab
  getPredictionModels: (): Promise<ModelInfoItem[]> => {
    return fetchJson<ModelInfoItem[]>("/api/prediction/models");
  },

  makePrediction: (
    payload: RetrospectivePredictionRequest,
    modelId: string = "rf_retrospective_osm"
  ): Promise<RetrospectivePredictionResponse> => {
    return fetchJson<RetrospectivePredictionResponse>(
      `/api/prediction/predict?model_id=${encodeURIComponent(modelId)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }
    );
  },

  // Module A: Alerts & Investigations
  getAlerts: (params?: {
    category?: string;
    severity?: string;
    status?: string;
    search?: string;
    has_coords?: boolean;
    limit?: number;
    offset?: number;
  }): Promise<AlertsListResponse> => {
    const sp = new URLSearchParams();
    if (params?.category) sp.append("category", params.category);
    if (params?.severity) sp.append("severity", params.severity);
    if (params?.status) sp.append("status", params.status);
    if (params?.search) sp.append("search", params.search);
    if (params?.has_coords !== undefined) sp.append("has_coords", params.has_coords.toString());
    if (params?.limit) sp.append("limit", params.limit.toString());
    if (params?.offset) sp.append("offset", params.offset.toString());
    const qs = sp.toString() ? `?${sp.toString()}` : "";
    return fetchJson<AlertsListResponse>(`/api/alerts${qs}`);
  },

  getAlertsSummary: (): Promise<AlertsSummary> => {
    return fetchJson<AlertsSummary>("/api/alerts/summary");
  },

  getAlertDetail: (alertId: string): Promise<AlertInvestigationDetail> => {
    return fetchJson<AlertInvestigationDetail>(`/api/alerts/${alertId}`);
  },

  updateAlertStatus: (alertId: string, status: string, notes?: string): Promise<AlertItem> => {
    return fetchJson<AlertItem>(`/api/alerts/${alertId}/status`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, notes }),
    });
  },

  // Module B: Network & Scenarios
  getNetworkOverview: (): Promise<NetworkOverviewResponse> => {
    return fetchJson<NetworkOverviewResponse>("/api/network/overview");
  },

  getNetworkCorridors: (limit = 20): Promise<CorridorRiskProfile[]> => {
    return fetchJson<CorridorRiskProfile[]>(`/api/network/corridors?limit=${limit}`);
  },

  evaluateNetworkScenario: (payload: NetworkScenarioRequest): Promise<NetworkScenarioResponse> => {
    return fetchJson<NetworkScenarioResponse>("/api/network/scenarios/evaluate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  },

  // Module C: UrbanPulse Assistant
  askAssistant: (payload: AssistantChatRequest): Promise<AssistantChatResponse> => {
    return fetchJson<AssistantChatResponse>("/api/assistant/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      timeoutMs: 60000,
    });
  },

  getAssistantSuggestions: (): Promise<AssistantSuggestionItem[]> => {
    return fetchJson<AssistantSuggestionItem[]>("/api/assistant/suggestions");
  },
};


