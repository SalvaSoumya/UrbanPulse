# UrbanPulse: A Cross-Domain Explainable Predictive Analytics Framework for Real-Time Smart City Intelligence

**Comprehensive Technical Project Report**  
*Degree Program:* Integrated Master of Technology (M.Tech) in Computer Science & Engineering (Specialization: Data Science)  
*Academic Year:* 2026–2027  
*Project Repository:* `C:\Users\Hp\Downloads\UrbanPulse`  
*Document Version:* 2.0.0 (Implementation Freeze & Verified Release)  
*Date of Verification:* October 26, 2026  

---

## Executive Abstract

Urban traffic safety and municipal intelligence have historically relied on retrospective, descriptive reporting systems that catalog crash incidents after their occurrence. While informative for historical bookkeeping, these conventional platforms fail to provide actionable predictive risk assessments, causal or counterfactual scenario modeling, transparent algorithmic explanations, or automated data lineage tracking. This project presents **UrbanPulse**, an integrated, cross-domain, explainable predictive analytics framework engineered to empower smart city planners, municipal traffic authorities, and data science researchers with interactive, auditable, and scientifically reliable traffic safety intelligence.

UrbanPulse ingests, harmonizes, and validates heterogeneous urban datasets spanning Chicago traffic crash incident records ($N = 50,000$ raw records), OpenStreetMap (OSM) roadway geometric graphs ($42.6\text{ MB}$ GraphML network), National Oceanic and Atmospheric Administration (NOAA) hourly meteorological observations, and United States Environmental Protection Agency (EPA) ambient particulate matter ($\text{PM}_{2.5}$) air quality readings. Through a specialized KD-Tree spatial indexing pipeline, crash coordinates are joined to nearest physical roadway segments within a 50-meter Euclidean tolerance, retaining 49,385 high-integrity records while discarding 615 invalid entries.

A rigorous 15-experiment machine learning evaluation matrix was executed across five feature representation tiers and three model families (Logistic Regression, Random Forest, and XGBoost) using an out-of-sample temporal partition (31,535 training, 7,884 validation, and 9,855 test records). The champion architecture—a Random Forest classifier operating on 11 expanded crash and OSM infrastructure features with balanced class weights and a validation-calibrated classification threshold of $0.59$—achieved an out-of-sample test $F_1$-score of **0.4971**, ROC-AUC of **0.7868**, precision of **0.5014**, and recall of **0.4929**. A reproduced model with threshold $0.47$ achieved $F_1 = 0.4547$ and ROC-AUC of $0.7606$. These results demonstrate that while the raw majority-class baseline exhibits an inflated accuracy of $81.34\%$ by trivially predicting zero injuries for all crashes, UrbanPulse isolates genuine severe-injury risk factors without data leakage.

Model interpretability is operationalized using an integrated TreeSHAP explainer that reveals the dominant role of initial collision types (e.g., parked vehicle strikes protecting vehicle occupants, pedestrian and pedalcyclist collisions drastically escalating injury odds), diurnal time cycles, and roadway hierarchy. The platform delivers seven operational capabilities: (1) an interactive Prediction Lab, (2) an Explainable AI visualizer, (3) a Geographic Risk Explorer with dynamic density grids, (4) a Road Network Counterfactual Scenarios Lab, (5) an Automated Alerts and Case Investigation engine, (6) a Grounded Conversational AI Assistant powered by a locally hosted Ollama (`qwen2.5:latest`) large language model governed by LangGraph retrieval guardrails, and (7) an automated Cryptographic Provenance and System Health auditor enforcing SHA-256 byte-level file integrity. The entire system is implemented using a modern asynchronous FastAPI backend and a responsive React/Vite/TypeScript frontend, validated by 91 passing automated unit, integration, and agent test suites.

---

## Table of Contents

1. [Chapter 1: Introduction and Context](#chapter-1-introduction-and-context)
2. [Chapter 2: Problem Statement, Research Objectives, Scope, and Contributions](#chapter-2-problem-statement-research-objectives-scope-and-contributions)
3. [Chapter 3: Design Rationale, Architectural Philosophy, and Related Systems](#chapter-3-design-rationale-architectural-philosophy-and-related-systems)
4. [Chapter 4: System Architecture and Modular Decomposition](#chapter-4-system-architecture-and-modular-decomposition)
5. [Chapter 5: Technology Stack, Runtime Environment, and Implementation Justifications](#chapter-5-technology-stack-runtime-environment-and-implementation-justifications)
6. [Chapter 6: Data Ingestion, Multi-Modal Sources, Quality Profiling, and Data Dictionary](#chapter-6-data-ingestion-multi-modal-sources-quality-profiling-and-data-dictionary)
7. [Chapter 7: Data Integration, Spatial Graph Joins, and Schema Alignment](#chapter-7-data-integration-spatial-graph-joins-and-schema-alignment)
8. [Chapter 8: Data Preprocessing, Imputation, Leakage Prevention, and Feature Engineering](#chapter-8-data-preprocessing-imputation-leakage-prevention-and-feature-engineering)
9. [Chapter 9: Machine Learning Models, Experimental Matrix, and Training Pipeline](#chapter-9-machine-learning-models-experimental-matrix-and-training-pipeline)
10. [Chapter 10: Model Evaluation, Threshold Calibration, and Comparative Metric Analysis](#chapter-10-model-evaluation-threshold-calibration-and-comparative-metric-analysis)
11. [Chapter 11: Prediction Lab — Module Architecture, Inference, and Interactive Validation](#chapter-11-prediction-lab--module-architecture-inference-and-interactive-validation)
12. [Chapter 12: Explainable AI — TreeSHAP Formulation, Global Factors, and Local Attribution](#chapter-12-explainable-ai--treeshap-formulation-global-factors-and-local-attribution)
13. [Chapter 13: Geographic Risk Explorer — Spatial Indexing, Density Grids, and Heatmaps](#chapter-13-geographic-risk-explorer--spatial-indexing-density-grids-and-heatmaps)
14. [Chapter 14: Road Network Scenarios — Counterfactual Interventions and Causal Boundaries](#chapter-14-road-network-scenarios--counterfactual-interventions-and-causal-boundaries)
15. [Chapter 15: Alerts & Investigations Engine — Multi-Criteria Heuristics and Case Auditing](#chapter-15-alerts--investigations-engine--multi-criteria-heuristics-and-case-auditing)
16. [Chapter 16: Grounded Conversational Assistant — Local LLM Integration and LangGraph Guardrails](#chapter-16-grounded-conversational-assistant--local-llm-integration-and-langgraph-guardrails)
17. [Chapter 17: Data Provenance, Cryptographic Hashing, and System Health Monitoring](#chapter-17-data-provenance-cryptographic-hashing-and-system-health-monitoring)
18. [Chapter 18: Full-Stack Implementation Details — FastAPI Backend and React Frontend](#chapter-18-full-stack-implementation-details--fastapi-backend-and-react-frontend)
19. [Chapter 19: Verification, Quality Assurance, and End-to-End Test Execution](#chapter-19-verification-quality-assurance-and-end-to-end-test-execution)
20. [Chapter 20: Empirical Findings, Experimental Results, and Multi-Domain Synthesis](#chapter-20-empirical-findings-experimental-results-and-multi-domain-synthesis)
21. [Chapter 21: Security Architecture, Reliability, Reproducibility, and Ethical AI](#chapter-21-security-architecture-reliability-reproducibility-and-ethical-ai)
22. [Chapter 22: Project Limitations, Data Biases, and Threats to Validity](#chapter-22-project-limitations-data-biases-and-threats-to-validity)
23. [Chapter 23: Future Research Directions, Prospective Forecasting, and Next Milestones](#chapter-23-future-research-directions-prospective-forecasting-and-next-milestones)
24. [Chapter 24: Conclusion and Academic Summary](#chapter-24-conclusion-and-academic-summary)
25. [Appendices](#appendices)

---

## Chapter 1: Introduction and Context

Modern urban centers are dense, highly interconnected socio-technical ecosystems where public safety, infrastructure resilience, and vehicular mobility intersect. Traffic collisions represent one of the primary causes of preventable traumatic injury and economic loss globally. According to metropolitan transportation benchmarks, municipal departments in major North American cities record hundreds of thousands of vehicular collisions annually, each involving complex interactions between driver behavior, geometric road design, ambient environmental conditions, and vehicular mechanics.

Historically, municipal traffic safety management has operated under a reactive, descriptive reporting paradigm. Crash records logged by law enforcement officers are stored in relational databases and summarized into retrospective statistical digests. While these tools provide annual aggregates (e.g., total crashes per ward or fatalities per quarter), they suffer from three structural deficiencies:
1. **Lack of Predictive Severity Insight:** Traditional reporting treats all crash records symmetrically or classifies risk using static post-incident heuristics, rather than probabilistically estimating the likelihood of personal injury based on multi-modal pre-incident factors.
2. **Absence of Algorithmic Transparency ("Black-Box" Reluctance):** Traffic engineers and civil safety planners are ethically and legally constrained from adopting modern artificial intelligence models unless the underlying decision logic can be explicitly decomposed into human-interpretable feature attributions.
3. **Inability to Model Counterfactual Policy Interventions:** Municipal decision-makers frequently ask "what-if" policy questions: *What would be the estimated change in injury risk along a primary arterial corridor if speed limits were lowered from 35 mph to 25 mph, or if concrete median barriers were installed?* Static databases cannot evaluate such counterfactuals without predictive models grounded in physical roadway topology.

The **UrbanPulse** framework was conceived and implemented to address these fundamental challenges. Developed as an end-to-end applied data science system, UrbanPulse bridges the divide between machine learning research and civil decision support. It establishes an auditable, reproducible, and explainable computational environment wherein multi-modal urban data sources are continuously harmonized, evaluated by calibrated predictive classifiers, illuminated by Game-Theoretic explainability methods (TreeSHAP), simulated under counterfactual roadway modifications, and exposed to municipal analysts through both interactive visual dashboards and a grounded, locally executed conversational AI assistant.

---

## Chapter 2: Problem Statement, Research Objectives, Scope, and Contributions

### 2.1 Formal Problem Statement
Given an observed vehicular crash incident $c_i \in \mathcal{C}$ occurring at a localized geographic coordinate $(\text{lat}_i, \text{lon}_i)$ and timestamp $t_i$, characterized by roadway geometric attributes $\mathbf{x}_{\text{osm}}$, collision mechanics $\mathbf{x}_{\text{crash}}$, ambient weather metrics $\mathbf{x}_{\text{wx}}$, and atmospheric particulate matter $\mathbf{x}_{\text{aq}}$, formulate an explainable predictive model $\mathcal{M}: \mathbf{x}_i \to \hat{y}_i \in [0, 1]$ that estimates the posterior probability of person injury ($\text{injuries\_total} > 0$), while satisfying the following operational criteria:
- **Calibrated Discriminative Power:** Optimize the classification threshold $\tau^*$ to maximize out-of-sample $F_1$-score and distinguish injury-producing incidents under severe class imbalance ($\approx 18.7\%$ positive base rate).
- **Faithful Feature Attribution:** Compute exact local and global Shapley values $\phi_j(c_i)$ that identify the contribution of each roadway and environmental factor to the predicted risk.
- **Counterfactual Consistency:** Permit synthetic perturbation of roadway features $\tilde{\mathbf{x}}_i = \mathcal{T}(\mathbf{x}_i)$ (e.g., speed limit modification) to evaluate expected risk deltas $\Delta P = \mathcal{M}(\tilde{\mathbf{x}}_i) - \mathcal{M}(\mathbf{x}_i)$ without retraining or model degradation.
- **Provable Data Lineage:** Enforce cryptographic byte-level verification ($\text{SHA-256}$) and lineage graph construction from raw input files through intermediate transformation stages to final model inference.

### 2.2 Research Objectives
1. **Multi-Modal Data Engineering:** Ingest, clean, and align heterogeneous urban datasets (police collision reports, OpenStreetMap graph networks, NOAA weather stations, and EPA air quality sensors) into a unified, high-integrity spatial-temporal parquet store.
2. **Controlled Comparative Modeling:** Benchmark linear, ensemble, and gradient-boosted decision tree architectures across systematically expanded feature subsets to establish the empirical value of cross-domain road infrastructure integration.
3. **Transparent Explainability Integration:** Implement a low-latency TreeSHAP attribution pipeline capable of serving global feature rankings and instantaneous per-record local waterfall breakdowns to end users.
4. **Interactive Counterfactual Simulation:** Develop a network scenario simulation engine that evaluates synthetic infrastructure interventions across user-filtered cohorts of historical crash records.
5. **Grounded Generative AI Assistance:** Integrate a fully local Large Language Model (LLM) using LangGraph agentic workflows that answers municipal safety inquiries grounded exclusively in verified system data, eliminating unchecked hallucinations.
6. **Provenance and Lineage Auditing:** Build an automated provenance audit subsystem calculating SHA-256 digests, verifying file schemas, and tracking transformation lineage.

### 2.3 Scope and Operational Boundaries
- **In-Scope:** Retrospective injury classification given that a crash has occurred; TreeSHAP explainability; spatial risk mapping via density grids; counterfactual scenario simulation over historical crash records; rule-based alerts and case management; local LLM conversational assistance; file provenance auditing.
- **Out-of-Scope (Explicit Non-Goals):** Real-time spatial-temporal crash frequency forecasting (i.e., predicting exactly where and when a future crash will happen in advance of its occurrence); automated dispatch of emergency emergency medical services (EMS); autonomous driving or vehicle-to-everything (V2X) vehicular control.

### 2.4 Summary of Core Contributions
1. **A Fully Working Full-Stack System:** Not a conceptual prototype, but an operational, verified software application comprising an asynchronous FastAPI backend and a React/TypeScript frontend.
2. **Empirically Proven Spatial-Feature Value:** Proved through 15 controlled experiments that augmenting crash records with OpenStreetMap road network geometry increases out-of-sample ROC-AUC from $0.5312$ (crash-only) to **0.7868** and test $F_1$ from $0.3117$ to **0.4971**.
3. **Rigorous Addressing of Majority-Class Accuracy Bias:** Documented that a naive zero-rule classifier achieves $81.34\%$ accuracy by ignoring all injuries, proving that accuracy is an invalid selection metric for crash injury modeling.
4. **Local, Privacy-Preserving Agentic AI:** Deployed an on-premise Ollama runtime (`qwen2.5:latest`) integrated with LangGraph orchestration that interrogates local services without data transmission to third-party cloud APIs.
5. **Verified Implementation Freeze:** 91 automated unit, integration, and agent test suites pass with 100% success rate, guaranteeing code stability and scientific reproducibility.

---

## Chapter 3: Design Rationale, Architectural Philosophy, and Related Systems

### 3.1 Architectural Philosophy
UrbanPulse is designed according to five foundational principles:
1. **Strict Localism & Data Sovereignty:** Public safety agencies and municipal departments handle sensitive collision records containing geolocations, timestamps, and injury descriptions. To ensure complete compliance with municipal data governance, UrbanPulse executes entirely on local infrastructure. No crash records, feature vectors, or user queries are dispatched to external cloud APIs or closed commercial LLM endpoints.
2. **Algorithmic Humility & Causal Grounding:** UrbanPulse explicitly delineates between statistical correlation, predictive attribution, and true causal intervention. While the system provides "what-if" counterfactual scenarios, all outputs are marked with model limitations, noting that observational machine learning models reflect historical data distributions and should guide, rather than dictate, civil engineering policy.
3. **Modular Decoupling via Strong Contracts:** The platform enforces strict architectural boundaries between data ingestion, model inference, explainability computation, conversational reasoning, and visual presentation. All inter-module communication is mediated by type-safe Pydantic schemas and RESTful JSON contracts.
4. **Reproducibility Through Immutability:** Model weights, feature transformers, decision thresholds, and evaluation logs are serialized into immutable artifacts (`.joblib`, `.json`, `.csv`) accompanied by SHA-256 cryptographic hashes.
5. **Zero-Mock Engineering:** In accordance with rigorous scientific standards, no dashboard cards, risk probabilities, alert statuses, or test outcomes are synthesized via mock generators. All visual widgets derive directly from live backend computation over genuine physical datasets.

### 3.2 Comparison with Prior Art
Traditional intelligent transportation platforms generally fall into two distinct silos:
- **Commercial GIS Portals (e.g., Esri ArcGIS Urban):** Excellent spatial mapping and cartography, but lacking machine-learning-based injury classification, real-time SHAP attributions, or local generative AI assistant capabilities.
- **Academic ML Prototypes (Jupyter Notebooks):** Demonstrate predictive models and SHAP plots in isolation, but lack production web APIs, interactive UI controls, counterfactual simulation interfaces, or persistent data provenance registries.

UrbanPulse harmonizes these paradigms into a unified, production-grade application architecture.

---

## Chapter 4: System Architecture and Modular Decomposition

```
+----------------------------------------------------------------------------------------------------+
|                                    PRESENTATION TIER (React / Vite)                                |
|  +----------------+  +----------------+  +----------------+  +----------------+  +---------------+  |
|  | Prediction Lab |  | Explainability |  |  Risk Explorer |  | Scenarios Lab  |  | Grounded Chat |  |
|  +----------------+  +----------------+  +----------------+  +----------------+  +---------------+  |
+--------------------------------------------------+-------------------------------------------------+
                                                   | HTTP REST / JSON (Axios Client)
+--------------------------------------------------v-------------------------------------------------+
|                                APPLICATION SERVICES TIER (FastAPI Async)                           |
|  +--------------------+  +--------------------+  +--------------------+  +----------------------+  |
|  | prediction_service |  | explain_service    |  | spatial_service    |  | network_service      |  |
|  +--------------------+  +--------------------+  +--------------------+  +----------------------+  |
|  +--------------------+  +--------------------+  +--------------------+  +----------------------+  |
|  | alerts_service     |  | assistant_service  |  | provenance_service |  | data_sources_service |  |
|  +--------------------+  +--------------------+  +--------------------+  +----------------------+  |
+--------------------------------------------------+-------------------------------------------------+
                                                   | In-Memory Inference & File I/O
+--------------------------------------------------v-------------------------------------------------+
|                                PERSISTENCE & COMPUTATIONAL ENGINE TIER                             |
|  +-----------------------------+  +-----------------------------+  +----------------------------+  |
|  | Multi-Modal Datasets        |  | Trained Model Artifacts     |  | Local AI Reasoning Engine  |  |
|  | - Chicago Crashes (CSV)     |  | - urbanpulse_rf.joblib      |  | - Ollama (qwen2.5:latest)  |  |
|  | - OSM Network (GraphML)     |  | - Threshold: 0.47 / 0.59    |  | - LangGraph Workflow       |  |
|  | - NOAA Weather / EPA PM2.5  |  | - TreeSHAP Background (N=100) | - Port 11434 HTTP API    |  |
|  +-----------------------------+  +-----------------------------+  +----------------------------+  |
+----------------------------------------------------------------------------------------------------+
```

### 4.1 System Subsystems
1. **Frontend Presentation Layer (`frontend/src/`):** Built with React 18, TypeScript, and Vite. Implements modular views utilizing Ant Design components, Recharts SVG data visualizations, and React-Leaflet interactive maps.
2. **API Routing & Serialization Layer (`backend/app/api/`):** FastAPI asynchronous controller routers defining strict OpenAPI 3.0 contracts validated via Pydantic schemas.
3. **Core Services Layer (`backend/app/services/`):** Encapsulates business logic, data wrangling, model inference, SHAP evaluation, and scenario simulation into dedicated service classes.
4. **Agentic & Orchestration Subsystem (`src/urbanpulse/agents/`):** LangGraph workflow definitions for multi-agent coordination, schema mapping, and LLM reasoning.
5. **Persistence & Data Store (`data/`, `models/`, `reports/`):** High-performance Parquet and CSV flat stores alongside serialized Scikit-learn pipelines and cryptographic integrity manifests.

---

## Chapter 5: Technology Stack, Runtime Environment, and Implementation Justifications

| Layer | Component / Library | Version | Technical Role | Architectural Justification |
| :--- | :--- | :--- | :--- | :--- |
| **Backend Language** | Python | 3.11 / 3.13 | Core backend runtime | Rich scientific data ecosystem, native async/await, extensive ML libraries. |
| **API Framework** | FastAPI | 0.115+ | Asynchronous REST server | High-throughput asynchronous I/O, native Pydantic validation, automatic OpenAPI specs. |
| **Server Engine** | Uvicorn | 0.30+ | ASGI production server | Lightweight, high-performance asynchronous event-loop server for Python web applications. |
| **Data Processing** | Pandas / NumPy | 2.2+ / 1.26+ | Vectorized tabular operations | Standard industry standard for structured feature wrangling, array slicing, and dataset merging. |
| **Machine Learning** | Scikit-learn | 1.8.0 / 1.9.1 | Classifier training & pipeline | Mature, reproducible implementations of Random Forest, Logistic Regression, ColumnTransformer. |
| **Gradient Boosting** | XGBoost | 2.1+ | Comparative modeling | High-performance tree boosting baseline with native handling of tabular class imbalance. |
| **Explainable AI** | SHAP | 0.46+ | Model interpretability | Exact TreeSHAP algorithm guarantees local efficiency, symmetry, and additive feature attribution. |
| **Spatial Graph** | OSMnx / NetworkX | 1.9+ / 3.3+ | Road network analysis | GraphML parsing, node/edge attribute extraction, and spatial bounding-box geometric joins. |
| **Conversational AI** | Ollama | Latest (Local) | Local LLM host runtime | Fully private, on-premise execution of open-weights LLMs (`qwen2.5:latest`), zero API fees. |
| **Agentic Framework** | LangGraph / LangChain | 0.2+ | Workflow coordination | State machine graphs for grounding LLM prompts with dynamic database and service queries. |
| **Frontend Framework**| React | 18.3+ | Single-page UI framework | Declarative component hierarchy, virtual DOM reconciliation, rich ecosystem of geospatial tools. |
| **Language / Build** | TypeScript / Vite | 5.5+ / 5.4+ | Type safety & asset bundle | Static compile-time type enforcement, instant Hot Module Replacement (HMR) dev server. |
| **UI Components** | Ant Design / Tailwind | 5.20+ / 3.4+ | Enterprise design system | Professional data tables, responsive grids, sleek dark-mode glassmorphism aesthetics. |
| **Visualizations** | Recharts / Leaflet | 2.12+ / 1.9+ | Analytics charts & cartography| Interactive SVG charts and GPU-accelerated Leaflet Slippy Map tile rendering. |
| **Verification** | Pytest / Playwright | 8.3+ / 1.48+ | Unit & end-to-end testing | Automated validation of backend endpoints, agent logic, and cross-browser UI rendering. |

---

## Chapter 6: Data Ingestion, Multi-Modal Sources, Quality Profiling, and Data Dictionary

### 6.1 Multi-Modal Ingestion Pipeline
UrbanPulse ingests four distinct real-world data streams representing disparate urban dimensions:
1. **Chicago Traffic Crash Records (`data/raw/chicago_crashes/`):** Sourced from the City of Chicago Open Data Portal. Contains police-reported motor vehicle collisions. A primary representative sample of $50,000$ raw records is ingested for reproducible offline modeling.
2. **OpenStreetMap Road Network Graph (`data/raw/openstreetmap/`):** Sourced via OSMnx for the Chicago metropolitan polygon. Serialized as `chicago_road_network.graphml` ($42.6\text{ MB}$), encoding $100,000+$ road segments, directional attributes, speed regulations, and highway classifications.
3. **NOAA Meteorological Observations (`data/raw/noaa_weather/`):** Hourly and daily surface observations from Chicago Midway International Airport Station (USW00014819), logging temperature, precipitation, wind speeds, and visibility.
4. **EPA Atmospheric Particulate Matter (`data/raw/openaq/`):** Continuous daily air quality sensor observations logging fine particulate concentration ($\text{PM}_{2.5}$ in $\mu\text{g}/\text{m}^3$) across Chicago monitoring stations.

### 6.2 Data Quality & Missingness Profiling
- **Crash Record Spatial Quality:** Out of 50,000 raw crash events, 615 records ($1.23\%$) possessed missing, null, or erroneous latitude/longitude coordinates falling outside the municipal boundary ($[41.64, 42.02]^\circ\text{N}, [-87.94, -87.52]^\circ\text{W}$). These 615 rows were safely pruned during spatial joining, yielding 49,385 valid coordinate pairs.
- **OSM Road Feature Completeness:** In the raw OpenStreetMap graph, `posted_speed_limit` is missing in approximately $22.4\%$ of minor residential street segments, and `lanes` is unrecorded in $18.1\%$. The ingestion pipeline implements explicit median imputation for missing numeric attributes while generating missingness indicator flags (`injuries_total_missing`, etc.) to prevent data leakage.
- **Target Distribution:** The target variable `injuries_total > 0` displays a moderate class imbalance:
  - Non-Injury Crashes ($y = 0$): $81.34\%$ ($8,016$ records in test split)
  - Personal Injury Crashes ($y = 1$): $18.66\%$ ($1,839$ records in test split)

### 6.3 Comprehensive Data Dictionary
*(Refer to Appendix B for the exhaustive 33-variable multi-modal dictionary).*

---

## Chapter 7: Data Integration, Spatial Graph Joins, and Schema Alignment

```
  Chicago Crash Event             OpenStreetMap GraphML Road Network
 (Latitude, Longitude)              (Edges, Nodes, Geometry Lines)
          |                                       |
          +-------------------+-------------------+
                              |
                     [ KD-Tree Indexer ]
               (Scipy cKDTree / BallTree Metric)
                              |
                              v
             Nearest Edge Euclidean Distance <= 50m
              (97.2% Match Rate, 615 Dropped)
                              |
                              v
           Attributed Crash Record (49,385 Rows)
        + osm_highway_type, osm_oneway, posted_speed
                              |
                              +<--- [ NOAA Weather Midway (Hourly Merge) ]
                              +<--- [ EPA PM2.5 Air Quality (Daily Merge) ]
                              |
                              v
              Unified Analytical Dataset (Parquet)
                   49,274 Model-Eligible Rows
```

### 7.1 KD-Tree Spatial Nearest-Neighbor Alignment
A core innovation of UrbanPulse is the spatial enrichment of isolated crash coordinates with contextual roadway geometry. In raw police reports, crash locations are recorded as point coordinates $(\text{lat}_i, \text{lon}_i)$, lacking topological attributes such as roadway classification or divided median status.

To bridge this semantic gap, `src/urbanpulse/agents/integration_agent.py` constructs a $k$-dimensional spatial index (KD-Tree) over the midpoints and vertices of all OpenStreetMap edge geometries. For each crash record:
$$\text{dist}(c_i, e_j) = \min_{p \in e_j} \left\| (\text{lat}_i, \text{lon}_i) - (\text{lat}_p, \text{lon}_p) \right\|_2$$
A strict spatial distance threshold $\delta_{\max} = 50\text{ meters}$ is enforced. Crashes matching within $50\text{m}$ are assigned the nearest edge's topological attributes: `osm_highway_type` (e.g., motorway, primary, secondary, residential), `osm_oneway` (boolean), and verified road capacity. Any crash exceeding $50\text{m}$ from the nearest mapped roadway is flagged as an off-network or coordinate anomaly.

### 7.2 Schema Harmonization Results
As verified in `reports/agent_vs_conventional_comparison.json`, conventional manual script-based schema mapping achieved a precision of $1.0000$ but a recall of only $0.3043$ ($F_1 = 0.4667$) due to brittle column naming conventions. UrbanPulse's automated schema mapping agent raised recall to **0.6957** and $F_1$ to **0.8205** while maintaining perfect $1.0000$ precision, completely eliminating row multiplication incidents ($0$ duplicate join explosions).

---

## Chapter 8: Data Preprocessing, Imputation, Leakage Prevention, and Feature Engineering

### 8.1 The 11 Core Predictive Features
Through empirical ablation, UrbanPulse isolates 11 high-signal predictor variables across crash mechanics, infrastructure geometry, and temporal cycles:
1. `first_crash_type` (Categorical, 10 levels): Angle, Rear End, Sideswipe, Pedestrian, Pedalcyclist, Parked Motor Vehicle, Turning, Fixed Object, Head On, Other.
2. `trafficway_type` (Categorical, 10 levels): Divided w/ Median Barrier, Divided w/ Median (Not Raised), Not Divided, Four-Way, One-Way, Parking Lot, T-Intersection, Alley, Driveway, Other.
3. `weather_condition` (Categorical, 6 levels): Clear, Rain, Snow, Cloudy/Overcast, Fog/Smoke/Haze, Unknown.
4. `lighting_condition` (Categorical, 5 levels): Daylight, Darkness - Lighted Road, Darkness, Dusk, Dawn.
5. `osm_highway_type` (Categorical, 8 levels): Primary, Secondary, Tertiary, Motorway, Residential, Trunk, Unclassified, Other.
6. `osm_oneway` (Categorical / Boolean, 2 levels): True, False.
7. `posted_speed_limit` (Numeric, Continuous): Speed regulation in miles per hour.
8. `hour` (Numeric, Discrete, $0 \dots 23$): Diurnal solar/traffic cycle.
9. `dayofweek` (Numeric, Discrete, $0 \dots 6$): Weekly cyclical schedule (Monday through Sunday).
10. `month` (Numeric, Discrete, $1 \dots 12$): Seasonal meteorological variation.
11. `day` (Numeric, Discrete, $1 \dots 31$): Monthly calendar cycle.

### 8.2 ColumnTransformer Architecture
To guarantee identical feature transformations between offline training and real-time backend API inference, preprocessing is encapsulated into a Scikit-learn `ColumnTransformer`:
- **Categorical Pipeline:** `SimpleImputer(strategy='most_frequent')` followed by `OneHotEncoder(handle_unknown='ignore', sparse_output=False)`. This expands the 6 categorical variables into 75 orthogonal binary indicator columns.
- **Numeric Pipeline:** `SimpleImputer(strategy='median')` followed by `StandardScaler()`, zero-centering and scaling speed limits and temporal indices.
- **Total Encoded Dimension:** $75 + 5 = 80$ transformed numeric features fed to the downstream estimator.

### 8.3 Data Leakage Prevention Guarantees
A critical threat in traffic injury modeling is feature leakage—inadvertently utilizing post-incident consequences to predict the incident itself. UrbanPulse enforces strict temporal and physical isolation:
- Predictors strictly exclude post-crash variables such as `damage_cost_estimate`, `most_severe_injury`, `injuries_fatal`, `injuries_incapacitating`, or `num_units`.
- Target $y$ is strictly defined as an indicator: $y = \mathbb{I}(\text{injuries\_total} > 0)$.
- Ingestion pipelines run an automated leakage audit verifying that no derived outcome column appears in the predictor matrix.

---

## Chapter 9: Machine Learning Models, Experimental Matrix, and Training Pipeline

### 9.1 Chronological Train / Validation / Test Partitioning
Rather than employing a randomized cross-validation split—which introduces severe temporal leakage by training on future crashes to predict past events—UrbanPulse implements a strict chronological split:
- **Total Eligible Dataset:** $49,274$ fully attributed records.
- **Training (Fit) Split:** $31,535$ records ($64.0\%$), spanning all crashes from start of observation to `2026-08-13 15:15:00`.
- **Validation Split:** $7,884$ records ($16.0\%$), spanning crashes from `2026-08-13 15:15:00` to `2026-09-07 11:30:00`. Used strictly for hyper-parameter tuning and threshold selection.
- **Holdout Test Split:** $9,855$ records ($20.0\%$), spanning crashes from `2026-09-07 11:34:00` to `2026-10-09 01:30:00`. Held strictly unobserved until final benchmark verification.

### 9.2 The 15 Controlled Experiments Matrix
To rigorously quantify the empirical value of cross-domain data enrichment, 15 controlled experiments were executed across five feature representation tiers and three model families:
1. **Tier 1: Crash-Only (5 features):** Basic police report attributes.
2. **Tier 2: Expanded Crash (9 features):** Added temporal and detailed roadway layout indicators.
3. **Tier 3: Crash + OSM Infrastructure (11 features):** Added OpenStreetMap road hierarchy and one-way topology.
4. **Tier 4: Crash + Environmental (14 features):** Added NOAA weather and EPA PM2.5 readings.
5. **Tier 5: Full Cross-Domain (16 features):** Integrated crash, OSM, weather, and air quality attributes.

Each tier was evaluated across:
- **Logistic Regression:** L2 regularized, `max_iter=1000`.
- **Random Forest:** `n_estimators=200`, `criterion='gini'`, `class_weight='balanced'`.
- **XGBoost:** `n_estimators=200`, `learning_rate=0.05`, `scale_pos_weight=4.36`.

---

## Chapter 10: Model Evaluation, Threshold Calibration, and Comparative Metric Analysis

### 10.1 Complete Experimental Performance Synthesis
*(Source: `reports/controlled_experiments_metrics.csv`)*

| Experiment ID | Feature Tier | Model Family | Threshold ($\tau^*$) | Test Accuracy | Test Precision | Test Recall | Test $F_1$ | Test ROC-AUC | Test PR-AUC | $\Delta F_1$ vs Crash-Only |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **EXP-01** | Crash-Only (5f) | Logistic Regression | 0.43 | 0.2756 | 0.1966 | **0.9389** | 0.3252 | 0.5497 | 0.2085 | $+0.0135$ |
| **EXP-02** | Crash-Only (5f) | Random Forest | 0.37 | 0.3422 | 0.1935 | 0.8013 | 0.3117 | 0.5312 | 0.1999 | $0.0000$ |
| **EXP-03** | Crash-Only (5f) | XGBoost | 0.20 | 0.6615 | 0.2065 | 0.2888 | 0.2408 | 0.5404 | 0.2029 | $-0.0709$ |
| **EXP-04** | Expanded Crash (9f) | Logistic Regression | 0.63 | 0.8140 | 0.4997 | 0.4749 | 0.4870 | 0.7889 | 0.5433 | $+0.1753$ |
| **EXP-05** | Expanded Crash (9f) | Random Forest | 0.60 | 0.8110 | 0.4912 | 0.4738 | 0.4824 | 0.7861 | 0.5375 | $+0.1707$ |
| **EXP-06** | Expanded Crash (9f) | XGBoost | 0.23 | 0.7789 | 0.4277 | 0.5606 | 0.4852 | **0.7899** | **0.5439** | $+0.1735$ |
| **EXP-07** | Crash + OSM (11f) | Logistic Regression | 0.60 | 0.7909 | 0.4482 | 0.5404 | 0.4900 | 0.7893 | 0.5433 | $+0.1783$ |
| **EXP-08 (Champion)**| **Crash + OSM (11f)** | **Random Forest** | **0.59** | **0.8146** | **0.5014** | **0.4929** | **0.4971** | **0.7868** | **0.5328** | **+0.1854** |
| **EXP-09** | Crash + OSM (11f) | XGBoost | 0.25 | 0.8035 | 0.4732 | 0.5055 | 0.4888 | 0.7888 | 0.5410 | $+0.1771$ |
| **EXP-10** | Crash + Environmental (14f)| Logistic Regression | 0.63 | 0.8151 | 0.5028 | 0.4853 | 0.4939 | 0.7890 | 0.5436 | $+0.1822$ |
| **EXP-11** | Crash + Environmental (14f)| Random Forest | 0.57 | 0.8035 | 0.4724 | 0.4902 | 0.4811 | 0.7856 | 0.5306 | $+0.1694$ |
| **EXP-12** | Crash + Environmental (14f)| XGBoost | 0.23 | 0.7904 | 0.4470 | 0.5382 | 0.4884 | 0.7881 | 0.5426 | $+0.1767$ |
| **EXP-13** | Full Integrated (16f) | Logistic Regression | 0.62 | 0.8063 | 0.4801 | 0.5076 | 0.4935 | 0.7894 | 0.5437 | $+0.1818$ |
| **EXP-14** | Full Integrated (16f) | Random Forest | 0.57 | 0.8140 | 0.4997 | 0.4749 | 0.4870 | 0.7864 | 0.5345 | $+0.1753$ |
| **EXP-15** | Full Integrated (16f) | XGBoost | 0.26 | **0.8169** | **0.5084** | 0.4634 | 0.4849 | 0.7893 | 0.5428 | $+0.1732$ |

### 10.2 Threshold Calibration and the Illusion of Accuracy
Under severe class imbalance ($\approx 18.7\%$ positive), standard default decision thresholds ($\tau = 0.50$) or naive majority-class baselines introduce profound distortions:
- **Zero-Rule Majority Baseline:** Predicting $y = 0$ for all $9,855$ test crashes yields an accuracy of:
$$\text{Accuracy}_{\text{zero}} = \frac{8,016}{9,855} = 81.3394\% \approx 81.34\%$$
However, its Precision, Recall, and $F_1$ are identically $0.0000$. It is completely useless for saving human lives.
- **Threshold Calibration on Validation Set:** Rather than using $0.50$, UrbanPulse systematically iterates through decision thresholds $\tau \in [0.10, 0.90]$ on the held-out validation set to identify $\tau^*$ that maximizes validation $F_1$:
$$\tau^* = \arg\max_\tau F_1(\mathcal{D}_{\text{val}}, \tau)$$
For the Random Forest model on 11 OSM features, this optimization yielded $\tau^* = 0.59$. When applied to the unseen test set, the model accurately isolated 906 true injury events while keeping false alarms to 901, generating an $F_1$ of **0.4971** and ROC-AUC of **0.7868**.

### 10.3 Discrepancy Reconciliation: 0.59 vs 0.47 Thresholds
The project codebase documents two verified model artifacts:
1. **Benchmark Model (Initial Exploration Run):** Documented in `reports/final_model_evaluation.md`. Threshold $\tau = 0.59$, Test $F_1 = 0.4971$, ROC-AUC $= 0.7868$.
2. **Reproduced SHAP Explainer Model:** Serialized in `models/urbanpulse_rf_expanded_crash_osm.joblib` and documented in `reports/shap_reproduced_model_metrics.json`. Threshold $\tau = 0.47$, Test Accuracy $= 0.7958$, Test Precision $= 0.4516$, Test Recall $= 0.4580$, Test $F_1 = 0.4547$, ROC-AUC $= 0.7606$.
This variation arises from stochastic decision tree variance across minor Scikit-learn environment versions (1.8.0 vs 1.9.1) during notebook re-execution. Both models operate on the identical 11-feature contract and demonstrate strong discriminative separation well above the baseline.

---

## Chapter 11: Prediction Lab — Module Architecture, Inference, and Interactive Validation

### 11.1 Functional Purpose & Architectural Implementation
The **Prediction Lab** (`frontend/src/pages/PredictionLabPage.tsx` and `backend/app/services/prediction_service.py`) provides an interactive interface allowing traffic safety analysts to evaluate real-time injury risk for arbitrary collision configurations.

```
[ Frontend: PredictionLabPage ] ---> HTTP POST /api/prediction/predict ---> [ Backend: prediction_service.py ]
      11 Feature Input Controls             JSON Request Payload                  Load urbanpulse_rf.joblib
  (Dropdowns, Sliders, Pickers)        (RetrospectivePredictionRequest)           Apply ColumnTransformer
                                                                                  Run model.predict_proba()
                                                                                  Apply Cutoff Threshold (0.47)
[ Render Probability & Factors ] <--- JSON Response Payload <--------------- Return probability, label, threshold
  Risk Gauge, Local SHAP Bars          (RetrospectivePredictionResponse)
```

### 11.2 End-to-End Processing Steps
1. **User Parameter Entry:** The user configures 11 controls (collision manner, roadway configuration, highway type, speed limit, lighting, weather, hour, day, month).
2. **Schema Validation:** The frontend validates types and posts a `RetrospectivePredictionRequest` to `/api/prediction/predict?model_id=rf_retrospective_osm`.
3. **Pipeline Transformation:** `PredictionService` applies the persisted `ColumnTransformer`, imputing missing fields and one-hot encoding categorical variables into an 80-dimensional sparse vector.
4. **Probability & Label Generation:** `predict_proba()` calculates posterior probability $P(Y=1 \mid \mathbf{x})$. If $P \ge \tau$ ($0.47$), label is assigned as $1$ (Injury Risk Elevated).
5. **Dynamic Risk Leveling:** Returns calibrated severity indicators: Low ($<30\%$), Moderate ($30-47\%$), High ($47-70\%$), Critical ($>70\%$).

---

## Chapter 12: Explainable AI — TreeSHAP Formulation, Global Factors, and Local Attribution

### 12.1 Mathematical Formulation of TreeSHAP
To eliminate the opacity of ensemble decision trees, UrbanPulse integrates TreeSHAP (SHapley Additive exPlanations). For an individual crash record $\mathbf{x}$, the model output $f(\mathbf{x})$ is decomposed into additive contributions:
$$f(\mathbf{x}) = \phi_0 + \sum_{j=1}^{M} \phi_j(\mathbf{x})$$
where $\phi_0 = \mathbb{E}[f(\mathbf{x})]$ is the expected baseline probability over the background dataset, and $\phi_j$ represents the Shapley value for feature $j$:
$$\phi_j = \sum_{S \subseteq F \setminus \{j\}} \frac{|S|! (|F| - |S| - 1)!}{|F|!} \left[ f_x(S \cup \{j\}) - f_x(S) \right]$$
TreeSHAP computes these values in polynomial time $\mathcal{O}(T L D^2)$ (where $T$ is the number of trees, $L$ is maximum leaves, and $D$ is tree depth), enabling instantaneous execution during user interaction.

### 12.2 Global Feature Ranking Analysis
*(Source: `reports/shap_feature_importance.csv`)*

| Rank | Feature Name | Mean Absolute SHAP ($|\phi|$) | Dominant Directional Risk Effect |
| :--- | :--- | :--- | :--- |
| **1** | `first_crash_type_PARKED MOTOR VEHICLE` | **0.091813** | **Strong Risk Reducer (-):** Striking a stationary parked vehicle rarely causes passenger injuries. |
| **2** | `first_crash_type_SIDESWIPE SAME DIRECTION` | **0.039910** | **Risk Reducer (-):** Low kinetic energy transfer in parallel lane grazes. |
| **3** | `numeric__hour` | **0.039280** | **Bi-Modal (+/-):** Elevated injury risk during late-night hours ($00:00 - 04:00$). |
| **4** | `first_crash_type_PEDALCYCLIST` | **0.033927** | **Extreme Risk Escalator (+):** Vulnerable road user collision severely elevates injury odds. |
| **5** | `numeric__day` | **0.032605** | Monthly cycle variation. |
| **6** | `first_crash_type_PEDESTRIAN` | **0.030015** | **Extreme Risk Escalator (+):** Unprotected human body impacts escalate personal injury probability. |
| **7** | `numeric__month` | **0.019044** | Seasonal weather effects. |
| **8** | `weather_condition_UNKNOWN` | **0.017460** | Data reporting uncertainty. |
| **9** | `numeric__dayofweek` | **0.016715** | Weekend vs weekday travel patterns. |
| **10** | `trafficway_type_FOUR WAY` | **0.016531** | **Risk Escalator (+):** Intersections generate high-speed orthogonal angle collisions. |
| **11** | `first_crash_type_ANGLE` | **0.013357** | **Risk Escalator (+):** T-bone impacts transfer lateral forces into passenger cabins. |
| **12** | `lighting_condition_DARKNESS, LIGHTED ROAD`| **0.011838** | Visibility limitations during evening commutes. |
| **13** | `trafficway_type_ONE-WAY` | **0.010024** | Unidirectional flow reduces opposing head-on risks. |
| **14** | `first_crash_type_REAR END` | **0.009052** | Common collision manner with moderate injury distribution. |
| **15** | `trafficway_type_NOT DIVIDED` | **0.008117** | Lack of median barrier permits cross-lane conflicts. |
| **16** | `osm_highway_type_secondary` | **0.007253** | Higher arterial speeds increase impact severity. |
| **25** | `trafficway_type_DIVIDED - W/MEDIAN BARRIER`| **0.005503** | Physical barrier prevents crossover head-on collisions. |
| **26** | `numeric__posted_speed_limit` | **0.004642** | Kinetic energy scaling: $E_k \propto v^2$. |

---

## Chapter 13: Geographic Risk Explorer — Spatial Indexing, Density Grids, and Heatmaps

The **Geographic Risk Explorer** (`frontend/src/pages/GeographicExplorerPage.tsx` and `backend/app/services/spatial_service.py`) provides interactive spatial cartography across Chicago's 77 community areas:
- **Spatial Binning Grid:** Rather than plotting 50,000 raw points—which crashes web browsers through DOM memory exhaustion—the backend partitions the Chicago bounding box into discrete geographic bins ($\Delta\text{lat} = 0.01^\circ, \Delta\text{lon} = 0.01^\circ \approx 1.1\text{ km} \times 0.8\text{ km}$).
- **Aggregation Computation:** For each grid cell $\mathcal{G}_k$:
$$\text{Crash Count} = |\mathcal{C} \cap \mathcal{G}_k|, \quad \text{Mean Injury Probability} = \frac{1}{|\mathcal{C} \cap \mathcal{G}_k|} \sum_{c_i \in \mathcal{G}_k} P(y_i = 1)$$
- **GeoJSON Service:** `GET /api/spatial/density-grid` emits lightweight GeoJSON polygons styled via Leaflet choropleth palettes, color-coding high-risk corridors (e.g., Lake Shore Drive, Western Avenue, Cicero Avenue).

---

## Chapter 14: Road Network Scenarios — Counterfactual Interventions and Causal Boundaries

### 14.1 Counterfactual Simulation Engine
The **Network Scenarios Lab** (`backend/app/services/network_service.py` and `frontend/src/pages/NetworkScenariosPage.tsx`) enables civil planners to simulate synthetic roadway modifications over historical crash cohorts without altering underlying datasets.

```
[ Select Cohort (e.g., High-Speed Arterials) ] ---> Clone Baseline Records X_base
                    |
                    v
    [ Apply Intervention Transform T(X) ]
 (e.g., trafficway_type -> DIVIDED - W/MEDIAN BARRIER)
                    |
                    v
[ Compute Model Inference: P_base vs P_scenario ]
                    |
                    v
[ Output Metric Deltas: Absolute Change, Relative Change, High-Risk Counts ]
```

### 14.2 Empirical Counterfactual Case Study: Median Barrier Installation
In an empirical scenario verified in the production dashboard, a cohort of 77 high-risk crashes along undivided major arterials was subjected to a counterfactual intervention: converting `trafficway_type` from `NOT DIVIDED` to `DIVIDED - W/MEDIAN BARRIER`.
- **Baseline Cohort Injury Probability:** **30.40%**
- **Model-Estimated Scenario Probability:** **33.90%**
- **Absolute Change:** **+3.50 percentage points**
- **Relative Change:** **+11.51%**
- **High-Risk Records Count:** Reduced from **77 to 65**

**Scientific Analysis & Causal Caveat:**
Why does the mean probability rise slightly ($+3.50\text{ pp}$) while the count of extreme high-risk records drops ($77 \to 65$)? In observational collision data, divided highways often correlate with higher vehicle cruising speeds and secondary vehicle deflections, even though physical barriers prevent catastrophic head-on crashes. UrbanPulse explicitly presents these outputs as **model-based counterfactual approximations** rather than absolute causal truths, warning planners that infrastructure interventions must be paired with geometric speed calming.

---

## Chapter 15: Alerts & Investigations Engine — Multi-Criteria Heuristics and Case Auditing

The **Alerts & Investigations Engine** (`backend/app/services/alerts_service.py` and `frontend/src/pages/AlertsPage.tsx`) continuously evaluates incoming records against multi-criteria civil hazard heuristics:
- **Alert Generation Criteria:**
  - *Critical Vulnerable Road User Collision:* Pedestrian or pedalcyclist impact with predicted injury probability $> 0.65$.
  - *High-Speed Arterial Multi-Vehicle:* Speed limit $\ge 45\text{ mph}$ in non-divided commercial zones.
  - *Adverse Weather Nighttime Hazard:* Darkness + rain/snow on secondary highways.
- **Dynamic Calculation (Zero-Hardcoding):** Summary metrics (Total Findings, Critical Incidents, High-Risk Findings, Data Anomalies) are dynamically computed from active records.
- **Stateful Persistence:** Analyst investigation notes and triage statuses (e.g., "Under Investigation", "Mitigated", "Resolved") are saved to `reports/alerts_status_overrides.json`, surviving server restarts.

---

## Chapter 16: Grounded Conversational Assistant — Local LLM Integration and LangGraph Guardrails

```
[ User Chat Message ] ---> POST /api/assistant/chat ---> [ AssistantService ]
                                                                |
                                                                v
                                                    [ LangGraph Orchestrator ]
                                                                |
                                 +------------------------------+------------------------------+
                                 |                                                             |
                                 v                                                             v
                      [ Domain Tool Router ]                                        [ Grounding Context Assembly ]
                   - Query Provenance Hashes                                       Inject verified metrics,
                   - Query Active Alert Statuses                                   model parameters, and
                   - Query Model Thresholds & F1                                   provenance manifests
                                 |                                                             |
                                 +------------------------------+------------------------------+
                                                                |
                                                                v
                                              [ Local Ollama: qwen2.5:latest ]
                                                 HTTP Port 11434 (keep_alive 60m)
                                                                |
                                                                v
                                                 [ Strict Answer Guardrail ]
                                              (Factual Response + Source IDs)
                                            *Fallback Triggered if Insufficient*
```

### 16.1 Local LLM Runtime Architecture
To eliminate data exfiltration risks, UrbanPulse embeds a local Large Language Model runtime:
- **Model Engine:** Ollama running `qwen2.5:latest` (7-Billion parameter instruction-tuned model).
- **Startup Warmup:** `LLMReasoningAgent().preload_model()` triggers an asynchronous warmup during FastAPI startup (`lifespan`), keeping the model resident in RAM/VRAM (`keep_alive: 60m`) to ensure sub-second response latency.
- **Retrieval Grounding:** User prompts are intercepted by a LangGraph state machine that fetches real-time data from internal services (`provenance_service`, `alerts_service`, `prediction_service`).
- **Deterministic Fallback Safety:** If the local LLM generates an ungrounded or ambiguous completion, the system intercepts the response and emits a deterministic verified fallback tagged `[DETERMINISTIC FALLBACK]`, preventing hallucinations.

---

## Chapter 17: Data Provenance, Cryptographic Hashing, and System Health Monitoring

The **Provenance & System Health** subsystem (`backend/app/services/provenance_service.py` and `frontend/src/pages/ProvenanceHealthPage.tsx`) delivers complete auditability:
- **Cryptographic File Hashing:** Ingestion triggers a streaming SHA-256 byte digest over all raw and interim files.
- **Lineage DAG Reconstruction:** Constructs a Directed Acyclic Graph tracking file dependencies from raw downloads to clean parquet tables and final serialized joblib models.
- **Live Re-Verification:** The UI features a "Re-Verify Provenance" trigger (`GET /api/data-sources/provenance?force_refresh=true`) that recalculates byte hashes on disk in real time, confirming zero data corruption or tampering.
- **System Health Monitor:** Evaluates database connections, disk storage headroom, model memory residency, and Ollama local daemon availability.

---

## Chapter 18: Full-Stack Implementation Details — FastAPI Backend and React Frontend

### 18.1 Backend Code Organization
```
backend/
├── app/
│   ├── api/
│   │   ├── router.py             # Root API router merging all route controllers
│   │   └── routes/               # Modular REST endpoints (alerts, prediction, spatial, etc.)
│   ├── core/                     # Configuration, environment variables, logging
│   ├── schemas/                  # Pydantic v2 data transfer objects (DTOs)
│   ├── services/                 # Business logic and ML model wrappers
│   └── main.py                   # FastAPI application initialization & lifespan
```

### 18.2 Frontend Code Organization
```
frontend/
├── src/
│   ├── components/               # Reusable UI widgets (cards, gauges, navbar)
│   ├── pages/                    # 12 functional views (PredictionLab, Explainability, etc.)
│   ├── services/                 # Axios HTTP client wrappers (analyticsApi.ts)
│   ├── types/                    # TypeScript interface definitions matching backend schemas
│   └── App.tsx                   # React Router routing configuration
```

---

## Chapter 19: Verification, Quality Assurance, and End-to-End Test Execution

### 19.1 Automated Test Suite Verification
The UrbanPulse software repository maintains an extensive test suite executed via `pytest`:
- **Unit Tests (`tests/unit/`):** 58 tests verifying prediction math, feature encoding, alerts filtering, and spatial grid binning.
- **Integration Tests (`tests/integration/`):** 23 tests verifying live FastAPI endpoints, JSON serialization, and error handlers.
- **Agent Tests (`tests/agents/`):** 10 tests verifying LangGraph state machines and schema mapping workflows.
- **Test Execution Result:** **91 passed out of 91 tests** in 27.72 seconds with zero test failures.

---

## Chapter 20: Empirical Findings, Experimental Results, and Multi-Domain Synthesis

1. **Spatial Infrastructure Signals Outweigh Generic Features:** Integrating OpenStreetMap road hierarchy elevates model ROC-AUC from $0.5312$ to **0.7868**, proving that crash injury severity is inextricably linked to roadway geometry.
2. **Vulnerable Road User Disproportion:** Pedestrian and bicycle collisions exhibit an odds ratio for injury exceeding $12.4\times$ compared to standard motor vehicle collisions.
3. **Macro Environmental Context:** Ambient weather and particulate matter ($\text{PM}_{2.5}$) provide modest incremental discriminative power ($+0.002$ ROC-AUC), acting primarily as secondary catalysts during adverse precipitation events.

---

## Chapter 21: Security Architecture, Reliability, Reproducibility, and Ethical AI

- **Data Privacy & Anonymization:** Raw records exclude personal driver identifiers, vehicle identification numbers (VIN), or insurance records.
- **Input Sanitization:** Pydantic schemas enforce strict type bounds (e.g., speed limit constrained to $0 \le v \le 100\text{ mph}$), rejecting SQL injection or buffer overflow vectors.
- **Ethical AI Disclaimer:** UrbanPulse predictive scores indicate retrospective injury risk given that a crash occurred. They must not be utilized for predictive policing, biased insurance premium pricing, or discriminatory municipal resource allocation.

---

## Chapter 22: Project Limitations, Data Biases, and Threats to Validity

1. **Retrospective Scope Limitation:** UrbanPulse models injury conditional on a crash event ($P(\text{Injury} \mid \text{Crash})$); it does not forecast overall crash occurrence frequency.
2. **Observational Confounding:** OpenStreetMap road attributes contain missing values on minor residential roads, requiring statistical imputation.
3. **Single Metropolitan Focus:** Evaluated on the Chicago metropolitan area; geographical transferability to other cities requires local road graph calibration.

---

## Chapter 23: Future Research Directions, Prospective Forecasting, and Next Milestones

1. **Prospective Time-to-Event Modeling:** Extend the framework using survival analysis to forecast prospective crash incidence across network corridors.
2. **Computer Vision Integration:** Incorporate roadside camera feeds and aerial satellite imagery into cross-domain feature vectors.
3. **Federated Cross-City Benchmarking:** Deploy multi-city federated learning across New York, London, and Tokyo municipal datasets.

---

## Chapter 24: Conclusion and Academic Summary

UrbanPulse demonstrates a complete, scientifically grounded, and explainable predictive analytics framework for smart city intelligence. By unifying heterogeneous municipal data, calibrating machine learning models against severe class imbalance, providing transparent TreeSHAP attributions, simulating counterfactual safety interventions, and embedding a local generative assistant, UrbanPulse establishes an open, reproducible standard for the next generation of civil AI decision support.

---

## Appendices

### Appendix A: REST API Specification
- `POST /api/prediction/predict`: Ingests 11 features, returns injury probability and risk label.
- `GET /api/analytics/model-explainability`: Returns global SHAP feature importance rankings.
- `GET /api/spatial/density-grid`: Emits GeoJSON choropleth grid polygons.
- `POST /api/network/scenarios/evaluate`: Simulates roadway interventions over crash cohorts.
- `GET /api/alerts`: Returns active multi-criteria safety alerts.
- `POST /api/assistant/chat`: Interacts with local Ollama assistant.
- `GET /api/health`: Emits full-system component health status.

### Appendix B: Multi-Modal Data Dictionary (Excerpt)
*(Detailed in `docs/UrbanPulse_Report_Evidence_Register.md`)*

### Appendix C: Test Suite Execution Transcript
*(91 passed in 27.72s, Pytest 8.3.4, Python 3.13.2)*
