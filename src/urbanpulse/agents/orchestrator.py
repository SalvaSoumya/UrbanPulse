from dataclasses import dataclass, asdict
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
import threading
from typing import Dict, List, Optional
import uuid
import pandas as pd

from urbanpulse.agents.collection_agent import CollectionAgent, SourceMetadata
from urbanpulse.agents.integration_agent import IntegrationAgent, IntegrationResult
from urbanpulse.agents.llm_reasoning_agent import LLMReasoningAgent
from urbanpulse.agents.schema_mapping_agent import SchemaMappingAgent
from urbanpulse.agents.validation_agent import ValidationAgent

PROJECT_ROOT = Path(__file__).resolve().parents[3]


@dataclass
class WorkflowState:
    run_id: str
    created_at_utc: str
    updated_at_utc: str
    status: str  # "created" | "pending" | "in_progress" | "awaiting_approval" | "completed" | "failed"
    current_stage: str  # "discovery" | "mapping" | "validation" | "approval" | "integration" | "verification" | "provenance"
    selected_source_ids: List[str]
    discovered_sources: List[dict]
    proposed_mappings: List[dict]
    quality_findings: List[dict]
    integration_results: Optional[dict]
    provenance_manifest: Optional[dict]
    error_message: Optional[str] = None

    @property
    def sources(self) -> List[dict]:
        return self.discovered_sources

    @property
    def mappings(self) -> List[dict]:
        return self.proposed_mappings

    @property
    def quality_reports(self) -> List[dict]:
        return self.quality_findings

    @property
    def join_results(self) -> List[dict]:
        if self.integration_results and "join_steps" in self.integration_results:
            return self.integration_results["join_steps"]
        return []


class WorkflowOrchestrator:
    """
    Workflow Orchestrator for Agent-Assisted Data Integration.
    Coordinates: Source Discovery -> Schema Mapping -> Quality Validation ->
    Integration Planning -> Human Approval -> Integration -> Verification -> Provenance.
    """

    def __init__(self, root_dir: Optional[Path] = None):
        self.root_dir = root_dir or PROJECT_ROOT
        self.collector = CollectionAgent(self.root_dir)
        self.mapper = SchemaMappingAgent()
        self.validator = ValidationAgent()
        self.integrator = IntegrationAgent()
        self.llm = LLMReasoningAgent()
        self._runs: Dict[str, WorkflowState] = {}
        self._active_jobs = set()
        self._lock = threading.Lock()

    def get_run(self, run_id: str) -> Optional[WorkflowState]:
        return self._runs.get(run_id)

    def list_runs(self) -> List[WorkflowState]:
        return list(self._runs.values())

    def create_run(self, source_ids: Optional[List[str]] = None) -> WorkflowState:
        run_id = f"run_{datetime.now(timezone.utc).strftime('%Y%m%d_%H%M%S')}_{uuid.uuid4().hex[:6]}"
        now = datetime.now(timezone.utc).isoformat()
        selected = source_ids or ["chicago_crashes", "noaa_weather", "openaq_pm25", "osm_roads"]

        state = WorkflowState(
            run_id=run_id,
            created_at_utc=now,
            updated_at_utc=now,
            status="created",
            current_stage="init",
            selected_source_ids=selected,
            discovered_sources=[],
            proposed_mappings=[],
            quality_findings=[],
            integration_results=None,
            provenance_manifest=None,
        )
        with self._lock:
            self._runs[run_id] = state
        return state

    def start_discovery_job(self, run_id: str) -> WorkflowState:
        with self._lock:
            if run_id in self._active_jobs:
                return self._runs[run_id]
            self._active_jobs.add(run_id)

        try:
            return self.run_discovery_and_planning(run_id)
        finally:
            with self._lock:
                self._active_jobs.discard(run_id)

    def start_integration_job(self, run_id: str) -> WorkflowState:
        with self._lock:
            if run_id in self._active_jobs:
                return self._runs[run_id]
            self._active_jobs.add(run_id)

        try:
            return self.execute_integration(run_id)
        finally:
            with self._lock:
                self._active_jobs.discard(run_id)

    def run_discovery_and_planning(self, run_id: str) -> WorkflowState:
        state = self._runs.get(run_id)
        if not state:
            raise ValueError(f"Run '{run_id}' not found.")

        state.status = "in_progress"
        state.current_stage = "discovery"
        state.updated_at_utc = datetime.now(timezone.utc).isoformat()

        try:
            # 1. Source Discovery
            discovered_sources: List[dict] = []
            for s_id in state.selected_source_ids:
                meta = self.collector.discover_source(s_id)
                meta_dict = asdict(meta)
                discovered_sources.append(meta_dict)

            state.discovered_sources = discovered_sources

            # Check for unavailable primary source
            primary_source = next((s for s in discovered_sources if s["source_id"] == "chicago_crashes"), None)
            if not primary_source or primary_source["status"] != "available":
                state.status = "failed"
                state.error_message = "Primary dataset 'Chicago Traffic Crashes' is unavailable."
                return state

            # 2. Schema Mapping
            state.current_stage = "mapping"
            all_columns = []
            for src in discovered_sources:
                if src["status"] == "available":
                    all_columns.extend([c["name"] for c in src["columns"]])

            # Deduplicate column list while maintaining order
            unique_columns = list(dict.fromkeys(all_columns))
            mappings = self.mapper.map_columns(unique_columns)

            # Enhance with LLM explanation for uncertain candidates if available
            for m in mappings:
                if m["status"] == "uncertain":
                    llm_exp = self.llm.explain_candidate_mapping(
                        source_column=m["source_column"],
                        target_column=m["canonical_column"],
                        sample_values=[],
                    )
                    m["reason"] = f"{m['reason']} (AI Note: {llm_exp.rationale})"

            state.proposed_mappings = mappings

            # 3. Quality Validation
            state.current_stage = "validation"
            quality_reports: List[dict] = []
            for src in discovered_sources:
                if src["status"] == "available":
                    try:
                        df_sample = self.collector.load_dataframe(src["source_id"], limit=5000)
                        val_result = self.validator.validate_to_dict(
                            df=df_sample,
                            dataset_name=src["name"],
                            required_columns=["crash_record_id", "crash_date"] if src["source_id"] == "chicago_crashes" else [],
                        )
                        # Add LLM quality executive summary
                        llm_qual = self.llm.summarize_quality_findings(
                            dataset_name=src["name"],
                            records=val_result["records"],
                            missing_cells=val_result["missing_cells"],
                            duplicate_rows=val_result["duplicate_rows"],
                            coordinate_anomalies=val_result["coordinate_anomalies"],
                            timestamp_anomalies=val_result["timestamp_anomalies"],
                        )
                        val_result["executive_summary"] = llm_qual.summary
                        val_result["critical_risks"] = llm_qual.critical_risks
                        quality_reports.append(val_result)
                    except Exception as exc:
                        quality_reports.append({
                            "dataset_name": src["name"],
                            "passed": False,
                            "issues": [f"Validation failed: {str(exc)}"],
                        })

            state.quality_findings = quality_reports

            # 4. Check if human approval is required for uncertain mappings
            has_uncertain = any(m["needs_approval"] for m in mappings)
            if has_uncertain:
                state.status = "awaiting_approval"
                state.current_stage = "approval"
            else:
                state.status = "ready_to_integrate"
                state.current_stage = "integration"

            state.updated_at_utc = datetime.now(timezone.utc).isoformat()
            return state

        except Exception as exc:
            state.status = "failed"
            state.error_message = str(exc)
            state.updated_at_utc = datetime.now(timezone.utc).isoformat()
            return state

    def submit_mapping_decisions(
        self,
        run_id: str,
        approvals: Dict[str, Optional[str]],
    ) -> WorkflowState:
        """
        Record user approvals/rejections:
        approvals: {source_col: canonical_target or None to reject}
        """
        state = self._runs.get(run_id)
        if not state:
            raise ValueError(f"Run '{run_id}' not found.")

        for source_col, target in approvals.items():
            if target:
                self.mapper.approve_mapping(source_col, target)
            else:
                self.mapper.reject_mapping(source_col)

        # Refresh mappings
        all_columns = [m["source_column"] for m in state.proposed_mappings]
        state.proposed_mappings = self.mapper.map_columns(all_columns)

        has_uncertain = any(m["needs_approval"] for m in state.proposed_mappings)
        if not has_uncertain:
            state.status = "ready_to_integrate"
            state.current_stage = "integration"

        state.updated_at_utc = datetime.now(timezone.utc).isoformat()
        return state

    def execute_integration(self, run_id: str) -> WorkflowState:
        state = self._runs.get(run_id)
        if not state:
            raise ValueError(f"Run '{run_id}' not found.")

        state.status = "in_progress"
        state.current_stage = "integration"
        state.updated_at_utc = datetime.now(timezone.utc).isoformat()

        try:
            # Load input dataframes
            crashes_df = self.collector.load_dataframe("chicago_crashes")
            weather_df = self.collector.load_dataframe("noaa_weather") if "noaa_weather" in state.selected_source_ids else None
            pm25_df = self.collector.load_dataframe("openaq_pm25") if "openaq_pm25" in state.selected_source_ids else None
            osm_df = self.collector.load_dataframe("osm_roads") if "osm_roads" in state.selected_source_ids else None

            # Execute multi-domain join
            result = self.integrator.execute_multi_domain_integration(
                crashes_df=crashes_df,
                weather_df=weather_df,
                pm25_df=pm25_df,
                osm_df=osm_df,
            )

            result_dict = {
                "dataset_name": result.dataset_name,
                "input_records": result.input_records,
                "output_records": result.output_records,
                "row_multiplication_occurred": result.row_multiplication_occurred,
                "join_steps": [asdict(s) for s in result.join_steps],
                "canonical_validation": result.canonical_validation,
            }
            state.integration_results = result_dict

            # Verification Stage
            state.current_stage = "verification"
            if result.row_multiplication_occurred:
                state.status = "failed"
                state.error_message = "Join failed verification: row multiplication detected."
                return state

            # Provenance Stage
            state.current_stage = "provenance"
            output_path = self.root_dir / "data" / "interim" / f"integrated_{run_id}.csv"
            output_path.parent.mkdir(parents=True, exist_ok=True)
            if result.integrated_dataframe is not None:
                result.integrated_dataframe.to_csv(output_path, index=False)

            manifest = {
                "run_id": run_id,
                "created_at_utc": state.created_at_utc,
                "completed_at_utc": datetime.now(timezone.utc).isoformat(),
                "output_file": str(output_path),
                "total_rows": result.output_records,
                "source_fingerprints": {
                    s["source_id"]: s.get("sha256", "") for s in state.discovered_sources
                },
                "join_steps_executed": len(result.join_steps),
                "join_operations": [asdict(s) for s in result.join_steps],
                "mapping_rules_applied": sum(1 for m in state.proposed_mappings if m["status"] == "mapped"),
                "llm_reasoning_used": self.llm.successful_generations_count > 0,
                "llm_model": self.llm.model_name if self.llm.successful_generations_count > 0 else "Deterministic Rules Only",
                "limitations": [
                    "Weather & PM2.5 are daily station aggregates; local micro-climates are unobserved.",
                    "No synthetic imputation applied to missing temporal or spatial features.",
                ],
            }
            state.provenance_manifest = manifest

            # Persist manifest to disk
            manifest_file = self.root_dir / "data" / "manifests" / f"manifest_{run_id}.json"
            manifest_file.parent.mkdir(parents=True, exist_ok=True)
            manifest_file.write_text(json.dumps(manifest, indent=2), encoding="utf-8")

            state.status = "completed"
            state.updated_at_utc = datetime.now(timezone.utc).isoformat()
            return state

        except Exception as exc:
            state.status = "failed"
            state.error_message = str(exc)
            state.updated_at_utc = datetime.now(timezone.utc).isoformat()
            return state


orchestrator = WorkflowOrchestrator()
