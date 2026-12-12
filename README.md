# UrbanPulse

### Agent-Assisted Multi-Domain Urban Analytics, Crash Risk Modeling and Explainable AI

![Python](https://img.shields.io/badge/Python-Analytics-3776AB?logo=python&logoColor=white) ![FastAPI](https://img.shields.io/badge/FastAPI-Backend-009688?logo=fastapi) ![React](https://img.shields.io/badge/React-Frontend-61DAFB?logo=react) ![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white) ![Machine Learning](https://img.shields.io/badge/Machine%20Learning-scikit--learn-F7931E) ![Research](https://img.shields.io/badge/Research-Urban%20Safety-555555)

UrbanPulse is a research-oriented urban analytics framework that integrates heterogeneous city datasets, evaluates agent-assisted data integration, analyzes historical traffic crashes, and investigates machine learning approaches to injury involvement and future crash occurrence in Chicago, Illinois, USA.

The system brings together data engineering, spatial-temporal analytics, machine learning, explainable AI, agent-assisted workflows, and an interactive dashboard in a unified research environment.

> **Research scope:** UrbanPulse is a decision-support prototype, not an operational emergency response system. Historical crash patterns and statistical associations do not establish causality or guarantee future safety outcomes.

## Contents

- [Problem statement](#problem-statement)
- [Research objectives and contributions](#research-objectives-and-contributions)
- [Data sources](#data-sources)
- [System architecture](#system-architecture)
- [Agent-assisted integration](#agent-assisted-integration)
- [Dashboard modules](#dashboard-modules)
- [Machine learning and evaluation](#machine-learning-and-evaluation)
- [Technology stack](#technology-stack)
- [Repository structure](#repository-structure)
- [Getting started](#getting-started)
- [Reproducibility and limitations](#reproducibility-and-limitations)
- [Documentation and citation](#documentation-and-citation)

## Problem statement

Urban traffic safety analysis requires information from multiple domains, including crash records, weather observations, air quality and roadway infrastructure. These sources differ in schema, temporal resolution, geographic coverage and data quality. Conventional integration pipelines can introduce incorrect mappings, missing matches and unintended row duplication. Standalone predictive models also provide limited insight into the reliability of the underlying data and the reasons behind their predictions.

UrbanPulse investigates how agent-assisted integration, explicit quality checks, provenance tracking and controlled machine learning experiments can support a more transparent urban safety analysis workflow.

## Research objectives and contributions

- Integrate heterogeneous urban datasets using schema mapping, validation and spatial-temporal alignment.
- Compare conventional integration with agent-assisted integration under controlled conditions.
- Evaluate retrospective injury involvement classification separately from prospective crash occurrence prediction.
- Assess whether roadway and environmental features add measurable predictive value.
- Use SHAP to investigate model behavior and communicate feature contributions.
- Preserve integration provenance, evaluation evidence and reproducible experiment protocols.
- Provide an interactive interface for exploring data quality, geographic patterns, predictions and research results.

## Data sources

| Source | Domain | Role |
|---|---|---|
| [Chicago Data Portal](https://data.cityofchicago.org/) | Traffic crashes | Historical crash records, timestamps, locations and injury-related attributes |
| [NOAA NCEI](https://www.ncei.noaa.gov/) | Weather | Daily weather observations for the Chicago study area |
| [OpenAQ](https://openaq.org/) | Air quality | PM2.5 observations for environmental analysis |
| [OpenStreetMap](https://www.openstreetmap.org/) | Road infrastructure | Road-network context and spatial enrichment |

The evaluated crash snapshot contains approximately 50,000 records. Dataset coverage and availability vary by source and observation period. Refer to the data audit and experiment reports for the exact snapshot, join coverage and exclusions used in each experiment.

OpenStreetMap data is attributed to [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Third-party datasets remain subject to their respective licenses and usage terms.

## System architecture

![UrbanPulse system architecture](docs/diagrams/arch_system_overview.png)

```mermaid
flowchart TD
    A[Chicago crashes] --> E[Data ingestion]
    B[NOAA weather] --> E
    C[OpenAQ air quality] --> E
    D[OpenStreetMap roads] --> E
    E --> F[Agent-assisted schema mapping and validation]
    F --> G[Human approval and controlled integration]
    G --> H[Integrated datasets and provenance]
    H --> I[Spatial and cross-domain analytics]
    H --> J[Machine learning experiments]
    J --> K[SHAP and evaluation reports]
    I --> L[FastAPI backend]
    K --> L
    H --> L
    L --> M[React dashboard]
```

The diagram summarizes the conceptual research workflow; individual dashboard actions do not necessarily trigger the entire pipeline or retrain models automatically.

## Agent-assisted integration

![Integration pipeline](docs/diagrams/data_integration_pipeline.png)

| Stage | Purpose |
|---|---|
| Source discovery | Identify available sources and their schemas |
| Schema mapping | Propose mappings between heterogeneous fields and canonical attributes |
| Quality audit | Check missing values, schema consistency and integration risks |
| Human approval | Review proposed mappings before approved integration |
| Multi-domain join | Align datasets using appropriate temporal and spatial keys |
| Verification | Check coverage, cardinality and unintended row multiplication |
| Provenance manifest | Record evidence of integration and artifact integrity |

The repository includes collection, schema mapping, validation, integration and orchestration components, alongside LangGraph assistant and LLM reasoning components. Agent-assisted integration should not be confused with the predictive machine learning models. Human-approved results are reported separately from autonomous mapping performance.

## Dashboard modules

| Module | Purpose |
|---|---|
| City Overview | Summarize crash statistics, trends and source readiness |
| Live Data Centre | Inspect source availability and ingestion activity |
| Data Workspace | Explore the integration, mapping, validation and approval workflow |
| Geographic Risk Explorer | Explore historical crash locations, clusters and heatmaps |
| Cross-Domain Studio | Investigate relationships between urban variables |
| Research Evaluation | Compare integration methods, models, baselines and research evidence |
| Prediction Lab | Explore prediction-related outputs and model behavior |
| Explainable AI | Examine feature importance and SHAP-based explanations |
| Alerts & Investigations | Support review of flagged patterns and investigation workflows |
| Network & Scenarios | Explore network-related analysis and scenario workflows |
| UrbanPulse Assistant | Interact with the project's assistant and available analytical tools |
| Provenance & Health | Inspect artifact provenance and system readiness |

Module descriptions summarize their intended roles. See the implementation reports and source code for supported operations and limitations.

## Machine learning and evaluation

### Two distinct prediction tasks

| Task | Target | Approach |
|---|---|---|
| Retrospective injury involvement | Whether a recorded crash involves injury | Classification using available crash and contextual features |
| Prospective crash occurrence | Whether a spatial grid cell experiences a crash on the following day | Spatial-temporal pilot with chronological evaluation and persistence comparison |

The retrospective task is not a prediction of whether a crash will happen. The prospective task is evaluated separately to avoid conflating the two research questions.

### Models and baselines

- **Random Forest:** nonlinear classification and interactions between features.
- **Logistic Regression:** interpretable linear classification baseline.
- **Majority-class baseline:** reference performance without meaningful feature learning.
- **Persistence baseline:** reference for prospective prediction using recent occurrence patterns.
- **SHAP:** post-hoc model explanation, not a predictive model or proof of causality.

![Model training pipeline](docs/diagrams/model_training_pipeline.png)

### Evaluation metrics

| Metric | Interpretation |
|---|---|
| Accuracy | Fraction of correctly classified observations |
| Precision | Fraction of predicted positives that are actual positives |
| Recall | Fraction of actual positives detected by the model |
| F1-score | Harmonic mean of precision and recall |
| ROC-AUC | Ability to rank positive observations above negative observations across thresholds |
| Mapping accuracy | Fraction of benchmark schema mappings correctly identified |
| Join coverage | Fraction of eligible records matched to another source |
| Row-count change | Indicator of unintended record multiplication during integration |

### Research results

The repository preserves experiment-specific metrics rather than presenting a single universal accuracy figure. Consult the following evidence for exact values, thresholds, split definitions and comparisons:

| Experiment | Evidence |
|---|---|
| Agent vs. conventional integration | [Comparison metrics](reports/agent_vs_conventional_metrics.csv) |
| Schema mapping benchmark | [Benchmark summary](experiments/agent_evaluation/schema_mapping_benchmark_summary.csv) |
| Injury involvement classification | [Final model comparison](reports/final_model_comparison.csv) |
| Controlled feature experiments | [Controlled experiment metrics](reports/controlled_experiments_metrics.csv) |
| Prospective crash prediction | [Pilot metrics](reports/future_crash_prediction_metrics.csv) |
| Baselines and tuning | [Validation comparison](reports/future_crash_validation/baseline_and_tuning_comparison.csv) |
| Explainability | [SHAP feature importance](reports/shap_feature_importance.csv) |
| Consolidated research evidence | [Metrics ledger](reports/ieee_audit/METRICS_LEDGER.csv) |

![Model F1 comparison](reports/model_comparison_f1.png)

![SHAP global feature importance](reports/shap_global_importance.png)

Environmental features should not be assumed to improve performance merely because they provide additional context. Controlled comparisons, uncertainty estimates and baseline performance are essential to interpreting the results.

## Technology stack

| Layer | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite, Tailwind CSS |
| Backend and APIs | Python, FastAPI |
| Data analytics | pandas, NumPy, Jupyter notebooks |
| Machine learning | scikit-learn, Random Forest, Logistic Regression |
| Explainability | SHAP |
| Geographic analysis | OpenStreetMap, spatial-temporal processing and map visualization |
| Agent workflows | Python agents, LangGraph, LLM reasoning components |
| Development and testing | pytest, Git, GitHub Actions configuration |
| Packaging and deployment configuration | pyproject.toml, Docker, Docker Compose |

Refer to `pyproject.toml`, `frontend/package.json` and the setup guide for actual dependency versions and runtime requirements.

## Repository structure

```text
UrbanPulse/
├── backend/              # FastAPI routes, services and schemas
├── frontend/             # React and TypeScript dashboard
├── src/urbanpulse/       # Core research and analytics package
│   ├── agents/           # Agent workflows and orchestration
│   ├── ingestion/        # Source-specific data ingestion
│   ├── integration/      # Schema and spatial-temporal alignment
│   ├── validation/       # Data quality checks
│   ├── features/         # Feature engineering
│   ├── models/           # Training, prediction and evaluation
│   ├── explainability/   # SHAP-related components
│   ├── graph/            # Urban dependency analysis
│   ├── monitoring/       # Provenance
│   └── recommendations/  # Rule-based recommendations
├── notebooks/            # Research and validation notebooks
├── experiments/          # Controlled experiments and baselines
├── reports/              # Metrics, figures and research evidence
├── research/             # Methodology and research protocols
├── scripts/              # Data and experiment utilities
├── tests/                # Unit, agent and integration tests
├── docs/                 # Architecture, setup and project report
├── urbanpulse_dashboard/ # Additional dashboard implementation
├── .github/workflows/    # CI configuration
├── pyproject.toml
├── docker-compose.yml
└── README.md
```

## Getting started

### Prerequisites

- Git
- Python and Node.js versions compatible with the project dependencies
- npm
- Source credentials and local data/model artifacts where required
- Any local LLM runtime required by the selected assistant configuration

### 1. Clone the repository

Copy the HTTPS clone URL from the repository's **Code** menu and run:

```bash
git clone YOUR_REPOSITORY_HTTPS_URL
cd UrbanPulse
```

Private repositories require authorized GitHub access.

### 2. Configure the Python environment

Example for Windows PowerShell:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -e .
Copy-Item .env.example .env
```

Populate `.env` locally using the documented configuration. Never commit real API keys or access tokens. See [Setup guide](docs/setup_guide.md) for additional dependencies and environment requirements.

### 3. Restore required research artifacts

The initial repository excludes `data/`, `models/`, virtual environments and secret configuration files. Obtain the required dataset snapshots and trained artifacts through authorized project sources, or regenerate them using the documented ingestion and experiment workflows. Review `scripts/`, `notebooks/` and the research protocols before running experiments.

### 4. Start the backend

A typical local FastAPI launch command, from the repository root, is:

```powershell
python -m uvicorn app.main:app --app-dir backend --reload
```

Default API documentation: <http://127.0.0.1:8000/docs>.

### 5. Start the frontend

In a separate terminal:

```powershell
cd frontend
npm ci
Copy-Item .env.example .env
npm run dev
```

Open the URL printed by Vite (typically <http://localhost:5173>). Configure the frontend API base URL according to the environment template.

These are suggested local development commands; verify them against the setup guide and project configuration. A fresh clone is not guaranteed to provide all dashboard functionality until the required artifacts and services are restored.

### 6. Run tests

With the appropriate development dependencies and fixtures installed, run from the repository root:

```bash
python -m pytest tests
```

See [Testing and reproducibility](reports/ieee_audit/TESTING_AND_REPRODUCIBILITY.md) for the documented evaluation protocol. The presence of a CI workflow does not itself establish that all tests pass.

## Reproducibility and limitations

- Dataset coverage is limited to the selected study area and observation periods.
- Daily environmental observations may be shared across many crash records; these are not independent weather measurements.
- Historical geographic concentrations are not calibrated forecasts of future risk.
- Observational relationships and SHAP contributions do not establish causal effects.
- Prospective performance must be interpreted against chronological baselines and the selected spatial grid.
- Human-approved integration results must be distinguished from autonomous agent performance.
- Large datasets and trained models are not included in the initial Git repository; exact reproduction requires matching snapshots, configurations and artifacts.
- External validation and operational deployment evaluation remain necessary before real-world safety decisions rely on the system.

## Documentation and citation

| Resource | Link |
|---|---|
| Complete project report | [PDF](docs/UrbanPulse_Complete_Project_Report.pdf) |
| Architecture | [Architecture documentation](docs/architecture.md) |
| API | [API documentation](docs/api_documentation.md) |
| Data dictionary | [Data dictionary](docs/data_dictionary.md) |
| Setup | [Setup guide](docs/setup_guide.md) |
| Research methodology | [Methodology](research/methodology.md) |
| Experimental protocol | [Protocol](research/experimental_protocol.md) |
| Citation metadata | [CITATION.cff](CITATION.cff) |
| Contribution guidelines | [CONTRIBUTING.md](CONTRIBUTING.md) |
| Security | [SECURITY.md](SECURITY.md) |

For academic use, cite the project using the repository's citation metadata and acknowledge the original data providers. Publication and patent status should not be inferred from this repository.

## License and access

See [LICENSE](LICENSE) for the repository's license terms. Third-party data and dependencies retain their own licenses. Research materials should be shared only with appropriate authorization.

---

**UrbanPulse** · Data integration · Urban safety analytics · Agent-assisted workflows · Explainable machine learning
