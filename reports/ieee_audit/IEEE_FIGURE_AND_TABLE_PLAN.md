# UrbanPulse: IEEE Publication Figure and Table Plan

**Audit Date:** October 24, 2026  
**Document ID:** `IEEE_FIGURE_AND_TABLE_PLAN.md`  
**Target Path:** `reports/ieee_audit/IEEE_FIGURE_AND_TABLE_PLAN.md`  
**Target Format:** IEEE Conference Format (Two-Column Layout)

---

## 1. Overview & Layout Strategy

To satisfy IEEE layout guidelines (typically 6 to 8 double-column pages), visual elements must be high-density, vector-grade or high-DPI rasterized, and directly grounded in auditable repository data.

- **Total Planned Figures:** 6
- **Total Planned Tables:** 5

---

## 2. Planned Figures Specification

### Figure 1: UrbanPulse Multi-Modal System Architecture & Agent Workflow
- **Proposed Caption:** *Figure 1: High-level architectural topology of the UrbanPulse framework, illustrating the decoupled client interface, FastAPI analytical backend, KDTree road-network snapping, and 6-node LangGraph orchestration state machine interfacing with local Ollama (`qwen2.5:latest`) and domain tools.*
- **Column Span:** Double-Column (Top of Page 3).
- **Source Artifact:** Mermaid architectural diagram in `reports/ieee_audit/SYSTEM_ARCHITECTURE.md`.
- **Existing Asset Status:** Ready to render from Mermaid specification; or screen-capture of full-stack topology.
- **Key Elements to Highlight:** Local execution privacy boundary (no data egress), strict 45s/65s timeout synchronization, deterministic fallback node.

### Figure 2: Controlled Benchmark Performance ($F_1$ vs. ROC-AUC across 5 Tiers)
- **Proposed Caption:** *Figure 2: Comparative holdout test performance ($N=9,855$) across 5 feature tiers and 3 model families. (a) Test $F_1$ scores showing peak performance achieved by the Random Forest classifier incorporating OpenStreetMap roadway topology ($\theta=0.59$); (b) Test ROC-AUC trajectories illustrating ranking convergence.*
- **Column Span:** Double-Column or Two Paired Single-Column Plots.
- **Source Artifact:** 
  - `reports/model_comparison_f1.png` (Exists: 104.8 KB)
  - `reports/model_comparison_roc_auc.png` (Exists: 109.1 KB)
  - Underlying CSV: `reports/final_model_comparison.csv`
- **Existing Asset Status:** **Already Generated & Verified** in repository root `reports/`.

### Figure 3: Precision-Recall & Decision Threshold Calibration Curves
- **Proposed Caption:** *Figure 3: Precision-Recall curves and decision-threshold trade-off surfaces on the validation set ($N=7,884$). Demonstrates minority class sensitivity where calibrated threshold selection ($\theta=0.59$) elevates $F_1$ from 0.38 to 0.4971.*
- **Column Span:** Single-Column.
- **Source Artifact:** 
  - `reports/model_precision_recall.png` (Exists: 64.2 KB)
  - Validation metrics in `reports/controlled_experiments_metrics.csv`
- **Existing Asset Status:** **Already Generated & Verified** in `reports/`.

### Figure 4: Global Tree SHAP Feature Importance & Vulnerable Road User Impact
- **Proposed Caption:** *Figure 4: Global Tree SHAP feature attributions for the 11-feature Random Forest model. Collision mechanics (`first_crash_type` Pedestrian and Cyclist) represent the primary positive drivers of injury severity, whereas Parked Motor Vehicle collisions strongly attenuate injury probability.*
- **Column Span:** Single-Column or Double-Column.
- **Source Artifact:** 
  - `reports/shap_summary.png` (Exists: 236.5 KB)
  - `reports/shap_global_importance.png` (Exists: 165.8 KB)
  - Tabular data: `reports/shap_feature_importance.csv`
- **Existing Asset Status:** **Already Generated & Verified** in `reports/`.

### Figure 5: Spatial Distribution of Crash Density and OpenStreetMap Risk Corridors
- **Proposed Caption:** *Figure 5: Spatial visualization of Chicago traffic collision density: (a) Hexagonal spatial aggregation (Hexbin resolution 0.01°) highlighting South and West Side incident clusters; (b) Topological snapping of crash incidents to arterial corridors (Western Ave, Halsted St, Pulaski Rd) via KDTree.*
- **Column Span:** Single-Column.
- **Source Artifact:**
  - Interactive Leaflet/Hexbin canvas from `frontend/src/pages/RiskExplorerPage.tsx`
  - OpenStreetMap GraphML network: `data/raw/openstreetmap/chicago_road_network.graphml`
- **Existing Asset Status:** Live UI component verified; exportable via frontend screenshot or GeoPandas/Matplotlib script.

### Figure 6: Recommendation Traceability & Provenance Graph
- **Proposed Caption:** *Figure 6: Automated recommendation traceability graph mapping detected corridor risk anomalies to empirical SHAP attributions, counterfactual speed simulations, and cited policy interventions.*
- **Column Span:** Single-Column.
- **Source Artifact:** 
  - `reports/urbanpulse_recommendation_traceability_graph.png` (Exists: 568.1 KB)
  - `reports/urbanpulse_dependency_graph.png` (Exists: 222.3 KB)
- **Existing Asset Status:** **Already Generated & Verified** in `reports/`.

---

## 3. Planned Tables Specification

### Table I: Primary Dataset Summary & Ingestion Statistics
- **Proposed Caption:** *TABLE I: SUMMARY OF EMPIRICAL DATA SOURCES, OBSERVATIONAL SPAN, AND INTEGRATION COVERAGE*
- **Source Artifact:** `reports/ieee_audit/DATA_AND_PREPROCESSING_AUDIT.md` and `METRICS_LEDGER.csv`.
- **Content:**
  - Row 1: Chicago Crashes (50,000 raw / 49,385 spatial clean, 158 days, 18.14% positive injury rate)
  - Row 2: NOAA Midway Meteorological (152 daily records, 5 features, 97.20% temporal match rate)
  - Row 3: OpenAQ Ambient PM2.5 (153 daily records, 96.98% temporal match rate)
  - Row 4: OpenStreetMap Network (29,852 nodes, 77,846 edges, 98.77% spatial snap rate)
- **Status:** Data fully verified; ready for LaTeX tabulation.

### Table II: Agentic vs. Conventional Integration Benchmarks
- **Proposed Caption:** *TABLE II: DATA INTEGRATION RESILIENCE: SCHEMA MAPPING ACCURACY AND CARDINALITY PRESERVATION*
- **Source Artifact:** `reports/agent_vs_conventional_comparison.json`.
- **Content:**
  - Sub-Table A (Schema Aliasing Benchmark - 27 Cases):
    - Conventional: Accuracy 40.74%, Precision 1.000, Recall 0.3056, F1 0.4681, 16 missed.
    - Autonomous Agent: Accuracy 74.07%, Precision 1.000, Recall 0.6944, F1 0.8197, 0 false positives.
    - Agent + Human: Accuracy 100.0%, F1 1.000.
  - Sub-Table B (Cardinality Injected Stress Test):
    - Conventional: +16,286 unintended rows added (+32.57% row multiplication, Failed).
    - UrbanPulse Agent Guard: 0 duplicate rows added (0.00% multiplication, Passed invariant).
- **Status:** Data fully verified; ready for LaTeX tabulation.

### Table III: Comprehensive Controlled 15-Model Comparative Evaluation
- **Proposed Caption:** *TABLE III: RETROSPECTIVE INJURY CLASSIFICATION PERFORMANCE ACROSS 5 FEATURE TIERS AND 3 ALGORITHMS (HOLDOUT TEST N=9,855)*
- **Source Artifact:** `reports/final_model_comparison.csv` and `METRICS_LEDGER.csv`.
- **Content:** Full 15-row matrix reporting Feature Tier, Algorithm, $k$, Calibrated Threshold ($\theta$), Test Accuracy, Test Precision, Test Recall, Test $F_1$, and Test ROC-AUC.
- **Status:** Complete numerical values extracted in `reports/ieee_audit/MODEL_AND_EXPERIMENT_RESULTS.md`.

### Table IV: Statistical Significance, Paired Differences, and Null Finding Tests
- **Proposed Caption:** *TABLE IV: PAIRED BOOTSTRAP DIFFERENCE ANALYSIS (95% CONFIDENCE INTERVALS) AND MCNEMAR TESTS*
- **Source Artifact:** `reports/controlled_experiments_metrics.csv` and `reports/controlled_experiments_summary.json`.
- **Content:**
  - Row 1: Road Topology Gain (Crash+OSM vs Expanded Crash): $\Delta F_1 = +0.0147$, 95% CI $[+0.0054, +0.0239]$, $p = 0.0010$ (Significant). $\Delta\text{ROC-AUC} = +0.0007$, 95% CI $[-0.0016, +0.0029]$, $p = 0.5820$ (Not Significant). McNemar $\chi^2 = 2.9733, p = 0.0846$.
  - Row 2: Environmental Macro-Signal (Crash+Env vs Expanded Crash): $\Delta F_1 = -0.0012$, 95% CI $[-0.0111, +0.0084]$ (Null Effect). $\Delta\text{ROC-AUC} = -0.0005$, 95% CI $[-0.0026, +0.0018]$ (Null Effect).
- **Status:** Complete numerical values extracted and verified.

### Table V: Prospective Next-Day Spatial Grid Crash Occurrence Pilot
- **Proposed Caption:** *TABLE V: PROSPECTIVE NEXT-DAY CRASH OCCURRENCE PREDICTION ON 1 KM X 1 KM CELL PANELS (TEST N=21,952)*
- **Source Artifact:** `reports/future_crash_prediction_pilot.json`.
- **Content:**
  - Evaluates Random Forest ($\theta=0.38$, Test $F_1 = 0.5639$, $\text{ROC-AUC} = 0.7228$), Logistic Regression ($F_1 = 0.5492$), and Persistence Baseline ($F_1 = 0.4422$) under 68.77% zero-crash sparsity.
- **Status:** Complete numerical values extracted and verified.

---

## 4. Verification & Asset Readiness Summary

| Publication Element | Target IEEE Element | Existing File / Artifact | Asset Readiness |
| :--- | :--- | :--- | :--- |
| **Figure 1** | System Architecture Diagram | `reports/ieee_audit/SYSTEM_ARCHITECTURE.md` | Ready (Render from Mermaid) |
| **Figure 2** | Model Comparison F1 / ROC-AUC | `reports/model_comparison_f1.png` & `roc_auc.png` | **Existing High-Res PNG** |
| **Figure 3** | Precision-Recall Curves | `reports/model_precision_recall.png` | **Existing High-Res PNG** |
| **Figure 4** | SHAP Feature Importance & Summary | `reports/shap_summary.png` & `global_importance.png` | **Existing High-Res PNG** |
| **Figure 5** | Spatial Hexbin & Risk Corridors | `frontend/src/pages/RiskExplorerPage.tsx` | Ready (UI Screenshot / Matplotlib) |
| **Figure 6** | Recommendation Traceability Graph | `reports/urbanpulse_recommendation_traceability_graph.png`| **Existing High-Res PNG** |
| **Table I** | Dataset & Ingestion Summary | `reports/ieee_audit/DATA_AND_PREPROCESSING_AUDIT.md` | Ready for LaTeX formatting |
| **Table II** | Agent Integration & Cardinality | `reports/agent_vs_conventional_comparison.json` | Ready for LaTeX formatting |
| **Table III**| 15-Model Evaluation Matrix | `reports/final_model_comparison.csv` | Ready for LaTeX formatting |
| **Table IV** | Statistical Tests & Null Results | `reports/controlled_experiments_metrics.csv` | Ready for LaTeX formatting |
| **Table V** | Prospective Occurrence Pilot | `reports/future_crash_prediction_pilot.json` | Ready for LaTeX formatting |
