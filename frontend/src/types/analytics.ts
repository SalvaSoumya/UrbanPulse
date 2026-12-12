export interface DateCountItem {
  date: string;
  count: number;
}

export interface CategoryCountItem {
  category: string;
  count: number;
  percentage: number;
}

export interface CoverageItem {
  name: string;
  matched_count: number;
  total_count: number;
  coverage_pct: number;
  notes: string;
}

export interface OverviewAnalyticsResponse {
  total_records: number;
  eligible_records: number;
  injury_records_count: number;
  injury_prevalence_pct: number;
  fatal_injury_count: number;
  missing_injury_records: number;
  mappable_records_count: number;
  mappable_pct: number;
  missing_coordinates_count: number;
  date_min: string;
  date_max: string;
  latest_recorded_event: string;
  time_series_daily: DateCountItem[];
  time_series_weekly: DateCountItem[];
  time_series_monthly: DateCountItem[];
  top_crash_types: CategoryCountItem[];
  coverage_indicators: CoverageItem[];
  available_artifacts_count: number;
  total_tracked_artifacts: number;
  dataset_source: string;
  computed_at_utc: string;
  caveats: string[];
}

export interface ComparisonSignal {
  last_24h_count: number;
  prev_24h_count: number;
  change_pct: number | null;
  signal_level: "stable" | "warning" | "info";
  message: string;
}

export interface LiveFeedRecord {
  crash_record_id: string;
  crash_date: string;
  posted_speed_limit?: string | number;
  first_crash_type?: string;
  weather_condition?: string;
  lighting_condition?: string;
  injuries_total?: string | number;
  latitude?: string | number;
  longitude?: string | number;
}

export interface LiveFeedResponse {
  status: "available" | "unavailable" | "delayed";
  fetched_at_utc: string | null;
  record_count: number;
  latest_source_event: string | null;
  source_latency_hours: number | null;
  is_stale: boolean;
  injury_rate_pct: number | null;
  comparison_signal: ComparisonSignal | null;
  error_message: string | null;
  source_url: string;
  recent_records: LiveFeedRecord[];
}

export interface ArtifactItem {
  name: string;
  path: string;
  exists: boolean;
  size_kb: number | null;
  description: string;
}

export interface ArtifactsHealthResponse {
  total_tracked: number;
  available_count: number;
  missing_count: number;
  artifacts: ArtifactItem[];
}

export interface SystemHealthResponse {
  status: string;
  project: string;
  version: string;
  python_version: string;
  timestamp_utc: string;
  datasets_ready: boolean;
  artifacts_available: number;
  artifacts_tracked: number;
}

export interface SpatialPointItem {
  id: string;
  lat: number;
  lon: number;
  date?: string;
  crash_date?: string;
  first_crash_type: string;
  injury_occurred: boolean;
  injuries_total?: number | null;
  posted_speed_limit?: number | null;
  weather_condition?: string | null;
  lighting_condition?: string | null;
}

export interface SpatialQueryResponse {
  total_matching: number;
  returned_count: number;
  is_sampled: boolean;
  sampling_ratio: number;
  min_lat: number;
  max_lat: number;
  min_lon: number;
  max_lon: number;
  applied_filter_crash_type?: string | null;
  applied_filter_injury_only: boolean;
  points: SpatialPointItem[];
  caveats: string[];
}

export interface GridCellItem {
  cell_id: string;
  center_lat: number;
  center_lon: number;
  crash_count: number;
  injury_count: number;
  injury_rate_pct: number;
}

export interface SpatialDensityResponse {
  grid_resolution_deg: number;
  total_cells: number;
  total_spatial_records: number;
  max_count_in_cell: number;
  cells: GridCellItem[];
  caveats: string[];
}

export interface VariableMetadata {
  id: string;
  label: string;
  domain: string;
  unit: string;
  description: string;
}

export interface DataPoint {
  x: number;
  y: number;
}

export interface TrendlinePoint {
  x: number;
  y: number;
}

export interface VariableStats {
  name: string;
  label: string;
  unit: string;
  mean: number;
  std: number;
  min: number;
  max: number;
  valid_n: number;
  missing_n: number;
  missing_pct: number;
}

export interface CrossDomainResponse {
  var_x: string;
  var_y: string;
  dataset_name: string;
  valid_sample_n: number;
  total_dataset_n: number;
  missing_rate_pct: number;
  pearson_r: number;
  r_squared: number;
  linear_slope: number;
  linear_intercept: number;
  trendline_points: TrendlinePoint[];
  sample_points: DataPoint[];
  stats_x: VariableStats;
  stats_y: VariableStats;
  caveats: string[];
}

export interface ColumnCompletenessItem {
  column_name: string;
  data_type: string;
  domain: string;
  valid_count: number;
  missing_count: number;
  missing_pct: number;
}

export interface ColumnCompletenessResponse {
  total_rows: number;
  total_columns: number;
  columns: ColumnCompletenessItem[];
}

// -------------------------------------------------------------
// Phase 3: Agent Integration & Explainability Interfaces
// -------------------------------------------------------------

export interface ColumnInfoItem {
  name: string;
  dtype: string;
  sample_values: string[];
}

export interface DataSourceItem {
  source_id: string;
  name: string;
  domain: string;
  file_path: string;
  status: "available" | "unavailable" | "invalid";
  row_count: number;
  column_count: number;
  columns: ColumnInfoItem[];
  date_min?: string | null;
  date_max?: string | null;
  file_size_kb: number;
  sha256: string;
  sha256_hash?: string;
  retrieved_at_utc: string;
  error_message?: string | null;
}

export interface DataSourcesListResponse {
  total_sources: number;
  available_sources: number;
  sources: DataSourceItem[];
}

export interface ColumnMappingItem {
  source_column: string;
  canonical_column?: string | null;
  status: "mapped" | "uncertain" | "unmapped" | "approved" | "rejected";
  match_type: string;
  confidence: number;
  reason: string;
  needs_approval: boolean;
  requires_approval?: boolean;
  is_approved: boolean;
}

export interface ColumnQualityDetailItem {
  missing_count: number;
  missing_pct: number;
  valid_count: number;
  zero_count: number;
  dtype: string;
}

export interface QualityFindingItem {
  dataset_name: string;
  records: number;
  columns: number;
  missing_cells: number;
  duplicate_rows: number;
  missing_required_columns: string[];
  coordinate_anomalies: number;
  timestamp_anomalies: number;
  duplicate_keys: number;
  column_details?: Record<string, ColumnQualityDetailItem>;
  issues: string[];
  passed: boolean;
  executive_summary?: string;
  critical_risks?: string[];
}

export interface JoinStepItem {
  step_name: string;
  target_domain: string;
  join_key: string;
  join_type: string;
  rows_before: number;
  rows_after: number;
  matched_rows: number;
  unmatched_rows: number;
  match_rate_pct: number;
  cardinality: string;
  row_multiplication_prevented: boolean;
  assumptions_and_limitations: string[];
}

export interface IntegrationResultsData {
  dataset_name: string;
  input_records: number;
  output_records: number;
  row_multiplication_occurred: boolean;
  join_steps: JoinStepItem[];
  canonical_validation?: any;
}

export interface ProvenanceManifest {
  run_id: string;
  created_at_utc: string;
  completed_at_utc: string;
  output_file: string;
  total_rows: number;
  source_fingerprints: Record<string, string>;
  join_steps_executed: number;
  join_operations?: JoinStepItem[];
  mapping_rules_applied: number;
  llm_reasoning_used: boolean;
  llm_model: string;
  limitations: string[];
}

export interface WorkflowStateResponse {
  run_id: string;
  created_at_utc: string;
  updated_at_utc: string;
  status: "created" | "pending" | "in_progress" | "awaiting_approval" | "ready_to_integrate" | "completed" | "failed";
  current_stage: "init" | "discovery" | "mapping" | "validation" | "approval" | "integration" | "verification" | "provenance" | "completed";
  selected_source_ids: string[];
  discovered_sources: DataSourceItem[];
  proposed_mappings: ColumnMappingItem[];
  quality_findings: QualityFindingItem[];
  sources?: DataSourceItem[];
  mappings?: ColumnMappingItem[];
  quality_reports?: QualityFindingItem[];
  join_results?: JoinStepItem[];
  integration_results?: IntegrationResultsData | null;
  provenance_manifest?: ProvenanceManifest | null;
  error_message?: string | null;
}

export interface FeatureImportanceItem {
  feature: string;
  feature_clean: string;
  feature_group: string;
  mean_absolute_shap: number;
  importance_rank: number;
}

export interface ModelMetricsData {
  feature_group: string;
  model: string;
  n_features: number;
  fit_records: number;
  validation_records: number;
  test_records: number;
  selected_threshold: number;
  validation_f1: number;
  test_accuracy: number;
  test_precision: number;
  test_recall: number;
  test_f1: number;
  test_roc_auc: number;
  test_average_precision: number;
}

export interface FeatureSummaryPoint {
  record_id: number;
  shap_value: number;
  feature_value: number;
  feature_level_num: number;
  feature_level: "Low" | "Medium" | "High";
}

export interface FeatureSummaryItem {
  feature: string;
  feature_clean: string;
  feature_group: string;
  mean_absolute_shap: number;
  points: FeatureSummaryPoint[];
}

export interface LocalContributionItem {
  feature: string;
  feature_clean: string;
  feature_group: string;
  shap_value: number;
  direction: "increases_injury_risk" | "decreases_injury_risk";
}

export interface IndividualPredictionExplanation {
  record_id: number;
  predicted_probability: number;
  classification: string;
  primary_crash_type: string;
  weather: string;
  lighting: string;
  roadway: string;
  top_contributions: LocalContributionItem[];
}

export interface ModelExplainabilityResponse {
  model_name: string;
  target_variable: string;
  target_definition: string;
  analysis_type: string;
  dataset_split: {
    train_records: number;
    validation_records: number;
    test_records: number;
    total_records: number;
  };
  metrics: ModelMetricsData;
  top_features: FeatureImportanceItem[];
  scientific_caveats: string[];
  is_prospective_forecasting: boolean;
  summary_plot?: FeatureSummaryItem[] | null;
  individual_predictions?: IndividualPredictionExplanation[] | null;
}

export interface ConfusionMatrixData {
  tp: number;
  fp: number;
  tn: number;
  fn: number;
}

export interface ExperimentAModelData {
  tier: string;
  feature_group: string;
  model: string;
  n_features: number;
  threshold: number;
  test_accuracy: number;
  test_precision: number;
  test_recall: number;
  test_f1: number;
  test_roc_auc: number;
  test_average_precision: number;
  f1_ci_95: number[];
  roc_auc_ci_95: number[];
  delta_f1_vs_crash_only: number;
  delta_f1_vs_expanded_crash: number;
  confusion_matrix: ConfusionMatrixData;
}

export interface ExperimentBModelData {
  model: string;
  threshold: number;
  test_records: number;
  test_accuracy: number;
  test_precision: number;
  test_recall: number;
  test_f1: number;
  test_roc_auc: number;
  test_average_precision: number;
  f1_ci_95: number[];
  roc_auc_ci_95: number[];
  delta_f1_vs_persistence?: number | null;
  delta_roc_vs_persistence?: number | null;
  confusion_matrix: ConfusionMatrixData;
}

export interface ExperimentBResponseData {
  target: string;
  spatial_resolution: string;
  temporal_resolution: string;
  total_panel_rows: number;
  test_records: number;
  test_positive_rate: number;
  exploratory_status: boolean;
  status_notice: string;
  models: ExperimentBModelData[];
  limitations: string[];
}

export interface IntegrationComparisonMetricsData {
  approach: string;
  accuracy: number;
  precision: number;
  recall: number;
  f1: number;
  correctly_mapped: number;
  incorrectly_mapped: number;
  unmapped: number;
  join_success_rate: number;
  unmatched_record_rate: number;
  duplicate_key_incidents: number;
  unintended_row_multiplication: number;
  execution_time_seconds: number;
  manual_approval_required: boolean;
  provenance_generated: boolean;
  details?: string;
}

export interface EnvironmentalSourceAuditData {
  source: string;
  spatial_coverage: string;
  independent_daily_observations: number;
  temporal_range: string;
  crash_match_rate_pct: number;
  unmatched_crashes: number;
  limitation: string;
}

export interface ResearchEvaluationData {
  core_research_question: string;
  executive_verdict: {
    integration_reliability: {
      verdict: string;
      evidence: string[];
    };
    predictive_utility: {
      verdict: string;
      evidence: string[];
    };
  };
  integration_comparison: IntegrationComparisonMetricsData[];
  environmental_audit: Record<string, EnvironmentalSourceAuditData>;
  experiment_a_retrospective: ExperimentAModelData[];
  experiment_b_prospective: ExperimentBResponseData;
  reproducibility: {
    protocol_document: string;
    fixed_partitions: {
      retrospective_fit: number;
      retrospective_val: number;
      retrospective_test: number;
      random_seed: number;
    };
    target_definitions: {
      experiment_a: string;
      experiment_b: string;
    };
    anti_leakage_guarantee: string;
  };
  phase5_validation?: any;
}

// -------------------------------------------------------------
// Phase 6: Provenance, Live Data Centre, and Prediction Lab
// -------------------------------------------------------------

export interface DatasetInventoryItem {
  name: string;
  category: string;
  file_path: string;
  exists: boolean;
  size_bytes: number;
  size_formatted: string;
  row_count?: number | null;
  column_count?: number | null;
  sha256: string;
  status: "verified" | "warning" | "unavailable";
  last_modified?: string | null;
  description: string;
}

export interface LineageNode {
  step: number;
  stage_name: string;
  source_datasets: string[];
  output_dataset: string;
  operation: string;
  records_in: number;
  records_out: number;
  cardinality: string;
  safety_check: string;
  status: string;
}

export interface JoinOperationSummary {
  step_name: string;
  target_domain: string;
  join_key: string;
  join_type: string;
  rows_before: number;
  rows_after: number;
  matched_rows: number;
  unmatched_rows: number;
  match_rate_pct: number;
  cardinality: string;
  row_multiplication_prevented: boolean;
  assumptions_and_limitations: string[];
}

export interface IntegrationRunRecord {
  run_id: string;
  created_at: string;
  completed_at?: string | null;
  status: string;
  output_file?: string | null;
  total_rows: number;
  join_steps_executed: number;
  operations: JoinOperationSummary[];
  mapping_rules_applied?: number | null;
  source_fingerprints: Record<string, string>;
}

export interface ServiceHealthItem {
  service_name: string;
  status: "operational" | "degraded" | "unavailable";
  latency_ms: number;
  details: string;
}

export interface JoinSafetyStats {
  clean_baseline_crashes_rows: number;
  clean_baseline_weather_rows: number;
  clean_baseline_join_multiplication: number;
  synthetic_duplicate_weather_rows: number;
  synthetic_stress_test_unintended_rows: number;
  agent_multiplication_prevented: number;
  cardinality_guard_enforced: boolean;
  status_summary: string;
}

export interface ProvenanceOverviewResponse {
  timestamp_utc: string;
  system_status: string;
  inventory: DatasetInventoryItem[];
  lineage: LineageNode[];
  recent_runs: IntegrationRunRecord[];
  total_manifests_count?: number;
  services: ServiceHealthItem[];
  join_safety_stats: JoinSafetyStats;
}

export interface DataSourceStatusItem {
  source_id: string;
  name: string;
  domain: string;
  source_type: string;
  is_genuinely_live: boolean;
  live_status: "online" | "snapshot_only" | "unavailable" | "degraded";
  local_file_path: string;
  file_exists: boolean;
  record_count: number;
  date_range: string;
  freshness_latency_hours?: number | null;
  last_ingestion_utc?: string | null;
  missing_dates_count: number;
  data_quality_notes: string[];
  limitations: string[];
  can_refresh: boolean;
  refresh_endpoint?: string | null;
}

export interface SourceRefreshResult {
  source_id: string;
  success: boolean;
  timestamp_utc: string;
  message: string;
  records_retrieved?: number | null;
  latency_hours?: number | null;
}

export interface SourcesOverviewResponse {
  timestamp_utc: string;
  total_sources: number;
  live_feeds_count: number;
  local_snapshots_count: number;
  sources: DataSourceStatusItem[];
}

export interface ConnectionCheckResult {
  source_id: string;
  name: string;
  status: "connected" | "snapshot_verified" | "unavailable" | "file_missing";
  is_live: boolean;
  success: boolean;
  timestamp_utc: string;
  message: string;
  response_time_ms?: number | null;
  record_count?: number | null;
  file_path?: string | null;
}

export interface DomainIntegrationItem {
  domain: string;
  name: string;
  join_type: string;
  join_key: string;
  total_records: number;
  matched_records: number;
  unmatched_records: number;
  match_rate_pct: number;
  output_dataset: string;
  status: "verified_intact" | "missing" | "unverified";
  notes: string;
}

export interface IntegrationStatusResponse {
  timestamp_utc: string;
  all_artifacts_intact: boolean;
  total_base_crashes: number;
  domains: DomainIntegrationItem[];
}


export interface ModelFeatureSchemaItem {
  name: string;
  label: string;
  feature_type: "categorical" | "numeric" | "boolean";
  options?: string[];
  min_value?: number;
  max_value?: number;
  default_value: any;
  description: string;
}

export interface ModelMetricsDetails {
  f1_score: number;
  roc_auc: number;
  precision: number;
  recall: number;
  accuracy: number;
  decision_threshold: number;
  sample_fit_count: number;
  sample_val_count: number;
  sample_test_count: number;
}

export interface ModelInfoItem {
  model_id: string;
  name: string;
  tier_name: string;
  analysis_type: string;
  architecture: string;
  is_interactive_prediction_ready: boolean;
  disabled_reason?: string | null;
  target_variable: string;
  target_definition: string;
  decision_threshold: number;
  metrics: ModelMetricsDetails;
  features_schema: ModelFeatureSchemaItem[];
  scientific_boundary: string;
  limitations: string[];
}

export interface RetrospectivePredictionRequest {
  weather_condition: string;
  lighting_condition: string;
  first_crash_type: string;
  trafficway_type: string;
  osm_highway_type: string;
  osm_oneway: boolean;
  posted_speed_limit: number;
  hour: number;
  dayofweek: number;
  month: number;
  day: number;
}

export interface ContributingFactorItem {
  factor_name: string;
  feature_value: string;
  influence_direction: "increases_injury_risk" | "decreases_injury_risk" | "neutral";
  impact_level: "High" | "Moderate" | "Low";
  rationale: string;
}

export interface RetrospectivePredictionResponse {
  model_id: string;
  model_name: string;
  prediction: number;
  prediction_label: string;
  probability: number;
  probability_percentage: number;
  threshold: number;
  risk_tier: string;
  explanation: string;
  contributing_factors: ContributingFactorItem[];
  target_definition: string;
  scientific_caveat: string;
  computation_time_ms: number;
}

// ==========================================
// Phase 7: Alerts & Investigations Types
// ==========================================

export interface AlertItem {
  id: string;
  title: string;
  category: "severe_injury" | "vulnerable_road_user" | "corridor_cluster" | "disproportionate_risk" | "reporting_anomaly" | string;
  severity: "critical" | "high" | "moderate";
  timestamp: string;
  location: string;
  latitude?: number | null;
  longitude?: number | null;
  coordinates_missing: boolean;
  crash_record_id?: string | null;
  first_crash_type?: string | null;
  injuries_total: number;
  injuries_fatal: number;
  posted_speed_limit?: number | null;
  osm_road_name?: string | null;
  osm_highway_type?: string | null;
  weather_condition?: string | null;
  lighting_condition?: string | null;
  model_calibrated_probability?: number | null;
  threshold_exceeded: string;
  summary: string;
  provenance_source: string;
  investigation_status: "active" | "under_review" | "resolved";
}

export interface AlertInvestigationDetail {
  alert: AlertItem;
  measured_facts: Record<string, any>;
  model_derived_scores: Record<string, any>;
  analyst_thresholds: Record<string, any>;
  contributing_factors: Array<{
    factor: string;
    value: string;
    influence: string;
    rationale: string;
  }>;
  audit_recommendations: string[];
  provenance: Record<string, any>;
  scientific_disclaimer: string;
}

export interface AlertsSummary {
  total_findings: number;
  critical_count: number;
  high_count: number;
  moderate_count: number;
  categories_breakdown: Record<string, number>;
  missing_coordinates_count: number;
  last_evaluated_utc: string;
}

export interface AlertsListResponse {
  total: number;
  filtered_count: number;
  summary: AlertsSummary;
  alerts: AlertItem[];
}

// ==========================================
// Phase 7: Network & Scenarios Types
// ==========================================

export interface HighwayClassMetric {
  highway_type: string;
  total_crashes: number;
  injury_crashes: number;
  injury_rate_pct: number;
  avg_speed_limit_mph: number;
  avg_distance_to_edge_m?: number | null;
  one_way_pct: number;
}

export interface CorridorRiskProfile {
  corridor_name: string;
  highway_type: string;
  total_crashes: number;
  injury_crashes: number;
  injury_rate_pct: number;
  avg_speed_limit_mph: number;
  primary_collision_manner: string;
  pedestrian_crashes_count: number;
  cyclist_crashes_count: number;
  fatal_crashes_count: number;
}

export interface NetworkOverviewResponse {
  total_network_crashes: number;
  spatial_edge_match_rate_pct: number;
  total_unique_corridors: number;
  highway_classes: HighwayClassMetric[];
  top_corridors: CorridorRiskProfile[];
  osm_graph_artifact: {
    file_path: string;
    size_bytes: number;
    size_formatted: string;
    format: string;
    coordinate_reference: string;
  };
  data_limitations: string[];
}

export interface NetworkScenarioRequest {
  scenario_id: string;
  target_corridors?: string[] | null;
  target_highway_types?: string[] | null;
  speed_reduction_mph: number;
  install_median_barrier: boolean;
  trafficway_type_override?: string | null;
}

export interface ScenarioEvaluationOutcome {
  cohort_crashes_count: number;
  baseline_avg_injury_probability: number;
  counterfactual_avg_injury_probability: number;
  probability_reduction_pct: number;
  decision_threshold?: number;
  baseline_high_risk_count: number;
  counterfactual_high_risk_count: number;
  crashes_shifted_below_threshold: number;
  shift_percentage: number;
}

export interface NetworkScenarioResponse {
  scenario_id: string;
  scenario_title: string;
  target_description: string;
  baseline_metrics: Record<string, any>;
  counterfactual_metrics: Record<string, any>;
  outcome: ScenarioEvaluationOutcome;
  assumptions: string[];
  methodology_and_limitations: string[];
  evaluation_timestamp_utc: string;
  model_used: string;
}

// ==========================================
// Phase 7: UrbanPulse Assistant Types
// ==========================================

export interface CitationReference {
  title: string;
  source_type: string;
  path: string;
  metric_or_fact: string;
}

export interface AssistantMessage {
  role: "user" | "assistant";
  content: string;
  timestamp_utc: string;
  citations?: CitationReference[];
  data_points?: Record<string, any>;
}

export interface AssistantChatRequest {
  query: string;
  conversation_history?: AssistantMessage[];
  topic_category?: string | null;
}

export interface AssistantChatResponse {
  query: string;
  answer: string;
  topic_category: string;
  confidence_level: string;
  citations: CitationReference[];
  verified_data_points: Record<string, any>;
  is_llm_augmented: boolean;
  execution_mode?: "ollama_langgraph" | "deterministic_fallback" | "error";
  model_name?: string | null;
  graph_nodes_executed?: string[];
  scientific_disclaimer: string;
  timestamp_utc: string;
}

export interface AssistantSuggestionItem {
  id: string;
  title: string;
  query: string;
  category: string;
  description: string;
}

