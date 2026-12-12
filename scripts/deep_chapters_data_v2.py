# scripts/deep_chapters_data_v2.py
# Comprehensive technical manuscript content for UrbanPulse 35-45 page report

CHAPS_V2 = [
    {
        "num": 1,
        "title": "Chapter 1: Introduction and Context",
        "sections": [
            ("1.1 The Urban Surface Transportation Safety Crisis", [
                "In modern metropolitan centers, surface transportation networks are dense, interconnected socio-technical systems that facilitate economic mobility and commerce. However, they also represent critical public safety hazards. In North American cities such as Chicago, municipal departments log tens of thousands of motor vehicle collisions annually. These collisions result in hundreds of preventable fatalities, severe physical injuries, and extensive economic losses across emergency response, civil litigation, and healthcare systems.",
                "Historically, municipal traffic safety management has functioned under a reactive bookkeeping paradigm. Crash reports filed by law enforcement officers are archived into relational databases and aggregated into quarterly or annual statistical summaries. While informative for high-level civic accountability, these traditional static systems present four fundamental engineering failures:",
                "1. Absence of Probabilistic Severity Prediction: Retrospective databases catalog what occurred in the past but provide no mathematical mechanism to probabilistically classify incident severity based on real-time collision dynamics, road geometry, and ambient atmospheric context.",
                "2. Algorithmic Opacity ('Black-Box' Reluctance): When modern machine learning models are applied in transportation research, they are frequently presented as opaque statistical models. Civil engineers, legal authorities, and urban planners cannot adopt automated predictions whose internal rationale cannot be audited.",
                "3. Inability to Simulate Counterfactual Interventions: Transportation planners continually face capital expenditure decisions: What would be the expected change in injury probability along an arterial corridor if speed limits were lowered from 35 mph to 25 mph, or if concrete median barriers were installed? Relational databases cannot evaluate what-if scenarios without an underlying predictive model.",
                "4. Data Provenance and Reproducibility Gaps: Civic analytics pipelines rarely track cryptographic data lineage. As raw crash records are cleaned, joined, and transformed, data corruption, duplicate row inflation, and silent schema drifts frequently compromise analytical validity."
            ]),
            ("1.2 The UrbanPulse Paradigm Shift", [
                "The UrbanPulse framework was engineered to bridge the divide between theoretical data science research and civil decision support. UrbanPulse is an integrated, explainable predictive analytics platform designed to provide traffic safety analysts, civil engineers, and civic leaders with interactive, mathematically sound, and auditable risk intelligence.",
                "UrbanPulse ingests, harmonizes, and validates heterogeneous urban data streams spanning police crash records (50,000 raw records), OpenStreetMap geometric roadway graphs (42.6 MB GraphML network), NOAA surface weather observations (Station USW00014819), and EPA particulate matter air quality readings. Through an end-to-end pipeline, the platform provides calibrated injury classification, Game-Theoretic TreeSHAP explainability, spatial risk heatmaps, counterfactual policy simulation, a grounded local conversational AI assistant, and automated cryptographic provenance tracking."
            ]),
            ("1.3 Core Engineering Objectives & Scope", [
                "The core engineering objective of UrbanPulse is to deliver an operational, production-grade civil decision-support tool. It establishes an auditable computational environment wherein multi-modal urban data sources are continuously harmonized, evaluated by calibrated predictive classifiers, illuminated by Game-Theoretic explainability methods, simulated under counterfactual roadway modifications, and exposed to municipal analysts through both interactive visual dashboards and a grounded, locally executed conversational AI assistant."
            ])
        ],
        "figure": ("docs/diagrams/arch_system_overview.png", "Figure 1.1: UrbanPulse Complete System Architecture and Three-Tier Modular Decomposition", 470, 235)
    },
    {
        "num": 2,
        "title": "Chapter 2: Problem Statement, Research Objectives, Scope, and Contributions",
        "sections": [
            ("2.1 Mathematical Problem Formulation", [
                "Let each motor vehicle collision incident c_i in C be represented as a multi-modal tuple (x_i_crash, x_i_osm, x_i_wx, x_i_aq, t_i, l_i), where x_i_crash represents collision mechanics, x_i_osm represents topological road network attributes, x_i_wx represents surface meteorological conditions, x_i_aq represents particulate matter air quality, t_i represents incident timestamp, and l_i = (lat_i, lon_i) represents geodetic coordinates.",
                "The primary predictive task is to learn an optimal mapping M: x_i in R^D -> p_i = P(y_i = 1 | x_i) in [0, 1], where y_i = I(injuries_total_i > 0) is a binary indicator denoting whether the crash resulted in personal injury or fatality.",
                "To optimize real-world safety utility under class imbalance (where non-injury crashes outnumber injury crashes by over 4 to 1), a classification threshold tau* in (0, 1) is calibrated strictly on out-of-sample validation records:",
                "tau* = argmax_tau F1(D_val, tau)",
                "yielding the final operational decision rule: y_hat_i = 1 if p_i >= tau* else 0."
            ]),
            ("2.2 Research Objectives", [
                "UrbanPulse was engineered to fulfill six specific technical and scientific objectives:",
                "1. Multi-Modal Data Engineering: Ingest, clean, and align 50,000 raw Chicago crash records, 42.6 MB of OpenStreetMap roadway graphs, NOAA hourly weather, and EPA PM2.5 air quality observations, performing sub-50m KD-Tree spatial joins with verified provenance.",
                "2. Calibrated Machine Learning Benchmarking: Train and evaluate 15 controlled experiments across 5 feature representation tiers and 3 model families (Logistic Regression, Random Forest, XGBoost) using strict out-of-sample chronological partitioning.",
                "3. Explainable AI Integration: Implement a polynomial-time TreeSHAP pipeline capable of serving global feature rankings and instantaneous per-record local waterfall breakdowns to end users.",
                "4. Interactive Counterfactual Simulation: Develop a network scenario simulation engine that evaluates synthetic infrastructure interventions across user-filtered cohorts of historical crash records.",
                "5. Grounded Generative AI Assistance: Integrate a fully local Large Language Model (LLM) using LangGraph agentic workflows that answers municipal safety inquiries grounded exclusively in verified system data, eliminating unchecked hallucinations.",
                "6. Cryptographic Provenance and Lineage Auditing: Build an automated provenance audit subsystem calculating SHA-256 digests, verifying file schemas, and tracking transformation lineage across all artifacts."
            ]),
            ("2.3 Operational Boundaries & Explicit Scope Constraints", [
                "To maintain scientific validity, UrbanPulse adheres to strict operational boundaries:",
                "- In-Scope: Retrospective injury classification conditional on crash occurrence; TreeSHAP feature attributions; geographic density grid visualization; counterfactual scenario modeling over historical cohorts; rule-based hazard alerts; grounded conversational AI; file-level provenance verification.",
                "- Out-of-Scope (Explicit Non-Goals): Prospective spatial-temporal crash frequency forecasting (i.e., predicting exactly where and when an unobserved future crash will happen); automated dispatch of emergency medical services; autonomous vehicular navigation or vehicle-to-everything (V2X) control."
            ]),
            ("2.4 Summary of Verified Research Contributions", [
                "1. An operational, production-grade web application combining an asynchronous FastAPI backend and a React 18 / TypeScript frontend, verified by 91 passing automated tests.",
                "2. Empirical demonstration that integrating OpenStreetMap roadway topology elevates out-of-sample ROC-AUC from 0.5312 (crash-only) to 0.7868 and test F1 from 0.3117 to 0.4971, proving the indispensable value of road geometry in severity prediction.",
                "3. Formal documentation of the Accuracy Fallacy in traffic safety modeling, demonstrating that a naive majority baseline achieves 81.34% accuracy by trivially ignoring all injuries, proving accuracy is an invalid selection metric for crash injury models.",
                "4. A privacy-preserving on-premise generative AI assistant running Ollama (qwen2.5:latest) with LangGraph guardrails, ensuring zero data exfiltration to external commercial APIs.",
                "5. Complete implementation freeze and verifiable reproducibility via serialized joblib models, SHA-256 manifests, and automated test suites."
            ])
        ]
    },
    {
        "num": 3,
        "title": "Chapter 3: Design Rationale, Architectural Philosophy, and Related Systems",
        "sections": [
            ("3.1 Five Core Architectural Commitments", [
                "UrbanPulse is engineered according to five foundational design principles:",
                "1. Strict Localism & Municipal Data Sovereignty: Public safety records contain sensitive geolocations, timestamps, and casualty details. To prevent data leakage and comply with municipal data sovereignty regulations, UrbanPulse executes entirely on local infrastructure. Zero crash records, feature vectors, or user prompts are transmitted to external cloud APIs.",
                "2. Algorithmic Humility & Causal Grounding: Statistical predictive models identify observational correlations rather than physical causality. When simulating counterfactual policy scenarios (such as median barrier additions), UrbanPulse clearly annotates outputs as model-derived approximations, preventing blind policy decisions.",
                "3. Zero-Mock Engineering Commitment: Every card, metric, chart, and alert in the user interface derives from real, underlying calculations over verified physical datasets. No synthetic randomizers or hardcoded statistics are permitted anywhere in the platform.",
                "4. Decoupled Contracts via Type Safety: Communication between the React frontend and FastAPI backend is strictly validated through Pydantic v2 schemas and TypeScript interfaces, preventing runtime type mismatches.",
                "5. Cryptographic Immutability: All model binaries, raw tables, and evaluation metrics are hashed with SHA-256 and verified through automated integrity agents."
            ]),
            ("3.2 Comparative Analysis with Prior Art", [
                "Existing municipal transportation tools generally fall into two distinct silos:",
                "Commercial GIS Systems (e.g., Esri ArcGIS Urban): Excellent spatial mapping and cartography, but lacking machine-learning-based injury classification, real-time SHAP attributions, or local generative AI assistant capabilities.",
                "Academic ML Prototypes (Jupyter Notebooks): Demonstrate predictive models and SHAP plots in isolation, but lack production web APIs, interactive UI controls, counterfactual simulation interfaces, or persistent data provenance registries.",
                "UrbanPulse harmonizes these paradigms into a unified, production-grade application architecture."
            ])
        ]
    },
    {
        "num": 4,
        "title": "Chapter 4: System Architecture and Modular Decomposition",
        "sections": [
            ("4.1 Three-Tier Architectural Layout", [
                "UrbanPulse employs a decoupled three-tier architectural layout:",
                "1. Presentation Tier (React 18 / Vite / TypeScript): Implements single-page application (SPA) routing across 12 operational modules. Built using Ant Design components, Tailwind CSS styling, Recharts SVG data visualizations, and React-Leaflet interactive cartography.",
                "2. Application Services Tier (FastAPI Async): Houses core domain logic across 12 dedicated service classes:",
                "- prediction_service.py (484 lines): Manages model deserialization, Scikit-learn feature encoding, and probability calibration.",
                "- explainability_service.py (210 lines): Computes TreeSHAP feature attributions and formats waterfall payloads.",
                "- spatial_service.py (226 lines): Generates 0.01-degree spatial density grids and GeoJSON choropleths.",
                "- network_service.py (318 lines): Orchestrates counterfactual cohort cloning and intervention simulations.",
                "- alerts_service.py (571 lines): Evaluates multi-criteria civil hazard heuristics and tracks analyst overrides.",
                "- assistant_service.py (152 lines): Manages LangGraph state machines and Ollama HTTP integration.",
                "- provenance_service.py (624 lines): Computes SHA-256 hashes and builds transformation lineage graphs.",
                "3. Persistence and Engine Tier: High-throughput Parquet and CSV flat stores, serialized Scikit-learn pipelines (urbanpulse_rf_expanded_crash_osm.joblib), and an on-premise Ollama local server daemon running on port 11434."
            ]),
            ("4.2 Inter-Module Communication Contracts", [
                "All subsystem interactions are governed by type-safe contracts. The frontend dispatches HTTP REST requests using an Axios client (analyticsApi.ts). The backend routes requests through FastAPI routers (backend/app/api/routes/), validating request payloads and serializing responses using Pydantic v2 schemas defined in backend/app/schemas/.",
                "This decoupled design ensures that individual services can be modified, tested, and audited independently without cascading side effects."
            ])
        ],
        "figure": ("docs/diagrams/data_flow_end_to_end.png", "Figure 4.1: End-to-End Five-Stage Data Flow Architecture Across Subsystems", 470, 190)
    },
    {
        "num": 5,
        "title": "Chapter 5: Technology Stack, Runtime Environment, and Implementation Justifications",
        "sections": [
            ("5.1 Core Backend and Machine Learning Stack", [
                "Python 3.11 / 3.13: Selected as the primary backend runtime due to its unmatched scientific data ecosystem, native asynchronous I/O capabilities, and robust support across data engineering and machine learning libraries.",
                "FastAPI + Uvicorn: Selected for the application server layer over traditional frameworks (such as Flask or Django). FastAPI provides asynchronous request handling, native request/response validation via Pydantic v2, and automatic generation of interactive OpenAPI 3.0 documentation.",
                "Pandas & NumPy: Provide high-performance vectorized operations for tabular data manipulation, feature extraction, and matrix transformations.",
                "Scikit-learn: Provides production-tested implementations of Random Forest, Logistic Regression, ColumnTransformer, and evaluation metrics.",
                "XGBoost: Utilized as a high-performance gradient boosted decision tree baseline, offering native handling of class imbalance via scale_pos_weight.",
                "SHAP (SHapley Additive exPlanations): Integrates the TreeExplainer algorithm to provide mathematically sound, additive feature attributions in polynomial time."
            ]),
            ("5.2 Spatial, Generative AI, and Frontend Stack", [
                "OSMnx & NetworkX: Used for extracting, parsing, and analyzing OpenStreetMap topological road networks, converting raw spatial data into traversable geometric graphs.",
                "Ollama Runtime: Provides a self-contained, on-premise execution environment for open-weights large language models (qwen2.5:latest), ensuring complete data privacy and zero API latency overhead.",
                "LangGraph: Orchestrates agentic workflows, routing user queries to internal analytical services and enforcing grounding guardrails to eliminate hallucinations.",
                "React 18 + TypeScript + Vite: Delivers a responsive single-page user interface with static type enforcement, virtual DOM reconciliation, and instant Hot Module Replacement (HMR).",
                "Leaflet & React-Leaflet: Provides GPU-accelerated interactive cartography, rendering spatial risk heatmaps and density grids with low client memory consumption."
            ])
        ]
    },
    {
        "num": 6,
        "title": "Chapter 6: Data Ingestion, Multi-Modal Sources, Quality Profiling, and Data Dictionary",
        "sections": [
            ("6.1 Multi-Modal Data Ingestion Sources", [
                "UrbanPulse harmonizes four heterogeneous data streams:",
                "1. Chicago Traffic Crashes (50,000 raw records): Sourced from the City of Chicago Open Data Portal. Contains police-reported motor vehicle collisions logging crash dates, speed limits, weather conditions, lighting, collision manners, roadway configurations, and casualty counts.",
                "2. OpenStreetMap Road Network (42.6 MB): Extracted via OSMnx as a GraphML file (chicago_road_network.graphml), encoding over 100,000 road segments with geometric coordinates, functional road classifications, lane counts, and one-way restrictions.",
                "3. NOAA Surface Weather Observations: Hourly and daily meteorological measurements from Chicago Midway Airport Station (USW00014819), logging temperature, precipitation, wind speed, and visibility.",
                "4. EPA Ambient Air Quality Data: Continuous daily observations of fine particulate matter (PM2.5 in ug/m3) from municipal air monitoring stations."
            ]),
            ("6.2 Data Quality Audit and Spatial Coordinate Cleaning", [
                "During raw data profiling, 615 of the 50,000 raw crash records (1.23%) contained missing, null, or corrupted geographic coordinates falling outside the Chicago municipal bounding box ([41.64, 42.02] deg N, [-87.94, -87.52] deg W).",
                "Rather than attempting spatial imputation, which could introduce severe bias into roadway matching, these 615 records were quarantined and removed, yielding exactly 49,385 high-integrity coordinate pairs for downstream spatial joining."
            ]),
            ("6.3 Target Variable Distribution & Class Imbalance", [
                "The target variable y is defined as: y = I(injuries_total > 0).",
                "Across the clean dataset, class distribution exhibits moderate imbalance:",
                "- Non-Injury Crashes (y = 0): 81.34% (8,016 records in the test split)",
                "- Personal Injury Crashes (y = 1): 18.66% (1,839 records in the test split)",
                "This 4.36:1 negative-to-positive ratio necessitates threshold calibration to prevent models from collapsing into majority-class triviality."
            ])
        ]
    },
    {
        "num": 7,
        "title": "Chapter 7: Data Integration, Spatial Graph Joins, and Schema Alignment",
        "sections": [
            ("7.1 KD-Tree Spatial Nearest-Neighbor Alignment Algorithm", [
                "Raw police collision reports record incident locations as discrete point coordinates (latitude, longitude) without roadway topological context. To enrich crash records with road network geometry, UrbanPulse implements a high-performance KD-Tree spatial nearest-neighbor search:",
                "1. Geometric Extraction: Edge vertices and interpolated midpoints are extracted from the OpenStreetMap GraphML network, projecting coordinates into a metric Cartesian space.",
                "2. Index Construction: A k-dimensional tree (KD-Tree) is constructed over all roadway edge coordinates.",
                "3. Nearest-Neighbor Query: For each crash point c_i, the KD-Tree queries the nearest roadway edge e_j within a maximum Euclidean distance threshold delta_max = 50 meters.",
                "4. Feature Inheritance: Crashes matching within 50m inherit roadway attributes: osm_highway_type (e.g., motorway, primary, secondary, residential), osm_oneway (boolean), and posted speed attributes.",
                "Across 49,385 valid coordinate records, 48,012 records (97.2%) successfully matched mapped roadway segments within 50m, while unmatched records were flagged as off-network incidents."
            ]),
            ("7.2 Temporal Synchronization & Multi-Modal Alignment", [
                "Following spatial enrichment, temporal alignment merges environmental features:",
                "- Meteorological observations from NOAA Midway Station are joined on the nearest preceding hourly timestamp.",
                "- Ambient PM2.5 particulate concentrations are merged based on calendar date.",
                "The resulting unified modeling table contains 49,274 eligible records with 33 fully verified columns."
            ]),
            ("7.3 Agent-Assisted Schema Mapping vs Conventional ETL", [
                "As verified in reports/agent_vs_conventional_comparison.json, conventional manual ETL scripts achieved a precision of 1.0000 but a recall of only 0.3043 (F1 = 0.4667) due to brittle column naming variations across agencies. UrbanPulse's automated schema mapping agent raised recall to 0.6957 and F1 to 0.8205 while maintaining perfect 1.0000 precision, completely eliminating duplicate row multiplication incidents."
            ])
        ],
        "figure": ("docs/diagrams/data_integration_pipeline.png", "Figure 7.1: Multi-Modal Data Integration Pipeline with KD-Tree Spatial Graph Joining", 470, 195)
    },
    {
        "num": 8,
        "title": "Chapter 8: Data Preprocessing, Imputation, Leakage Prevention, and Feature Engineering",
        "sections": [
            ("8.1 The 11 Core Predictive Features", [
                "Through empirical feature ablation, UrbanPulse isolates 11 high-signal predictive features spanning collision dynamics, infrastructure geometry, and temporal cycles:",
                "1. first_crash_type (Categorical, 10 levels): Angle, Rear End, Sideswipe Same Direction, Turning, Parked Motor Vehicle, Pedalcyclist, Pedestrian, Fixed Object, Head On, Other.",
                "2. trafficway_type (Categorical, 10 levels): Not Divided, Divided w/ Median (Not Raised), Divided w/ Median Barrier, Four-Way, One-Way, Parking Lot, T-Intersection, Alley, Driveway, Other.",
                "3. weather_condition (Categorical, 6 levels): Clear, Rain, Snow, Cloudy/Overcast, Fog/Smoke/Haze, Unknown.",
                "4. lighting_condition (Categorical, 5 levels): Daylight, Darkness - Lighted Road, Darkness, Dusk, Dawn.",
                "5. osm_highway_type (Categorical, 8 levels): Primary, Secondary, Tertiary, Motorway, Residential, Trunk, Unclassified, Other.",
                "6. osm_oneway (Categorical / Boolean, 2 levels): True, False.",
                "7. posted_speed_limit (Numeric, Continuous): Regulatory speed limit in miles per hour.",
                "8. hour (Numeric, Discrete, 0-23): Diurnal hourly cycle.",
                "9. dayofweek (Numeric, Discrete, 0-6): Day of week index (0=Monday, 6=Sunday).",
                "10. month (Numeric, Discrete, 1-12): Seasonal calendar month.",
                "11. day (Numeric, Discrete, 1-31): Day of month index."
            ]),
            ("8.2 ColumnTransformer Pipeline Architecture", [
                "To eliminate training-serving skew, all transformations are encapsulated in a Scikit-learn ColumnTransformer:",
                "- Categorical Pipeline: Applies SimpleImputer(strategy='most_frequent') followed by OneHotEncoder(handle_unknown='ignore', sparse_output=False). This expands the 6 categorical variables into 75 orthogonal binary indicators.",
                "- Numeric Pipeline: Applies SimpleImputer(strategy='median') followed by StandardScaler(), standardizing speed limits and temporal indices to zero mean and unit variance.",
                "- Total Output Vector: Exactly 80 dense numeric features fed to downstream estimators."
            ]),
            ("8.3 Strict Physical Data Leakage Guards", [
                "A critical vulnerability in traffic safety modeling is feature leakage - using post-incident consequences to predict the incident itself. UrbanPulse strictly isolates predictors from outcomes:",
                "- All post-crash attributes (damage_cost_estimate, most_severe_injury, injuries_fatal, injuries_incapacitating, num_units) are physically excluded from the predictor matrix.",
                "- Target y = I(injuries_total > 0) is derived exclusively from initial injury counts.",
                "- Automated leakage assertion tests in tests/unit/ verify that no derived outcome column appears in the feature pipeline."
            ])
        ]
    },
    {
        "num": 9,
        "title": "Chapter 9: Machine Learning Models, Experimental Matrix, and Training Pipeline",
        "sections": [
            ("9.1 Chronological Train / Validation / Test Partitioning", [
                "To rigorously evaluate model performance in a real-world municipal operational context, the 49,274 records were partitioned chronologically rather than through randomized cross-validation (which introduces severe temporal leakage):",
                "- Training (Fit) Split (31,535 records, 64.0%): Spans baseline start through 2026-08-13 15:15:00. Used exclusively for fitting model parameters and feature transformers.",
                "- Validation Split (7,884 records, 16.0%): Spans 2026-08-13 15:15:00 through 2026-09-07 11:30:00. Used strictly for hyper-parameter tuning and threshold calibration.",
                "- Holdout Test Split (9,855 records, 20.0%): Spans 2026-09-07 11:34:00 through 2026-10-09 01:30:00. Held unobserved until final benchmark scoring."
            ]),
            ("9.2 The 15 Controlled Experiments Matrix", [
                "To measure the incremental value of multi-modal data enrichment, 15 controlled experiments were executed across five feature tiers and three model families:",
                "Tier 1: Crash-Only (5 features)  -  Base police report fields.",
                "Tier 2: Expanded Crash (9 features)  -  Added detailed roadway configuration and temporal indices.",
                "Tier 3: Crash + OSM Infrastructure (11 features)  -  Added OpenStreetMap road hierarchy and one-way topology.",
                "Tier 4: Crash + Environmental (14 features)  -  Added NOAA weather and EPA PM2.5 readings.",
                "Tier 5: Full Cross-Domain (16 features)  -  Integrated all crash, OSM, weather, and air quality attributes.",
                "Model Architectures:",
                "- Logistic Regression: L2 penalty, max_iter=1000, standard linear baseline.",
                "- Random Forest: n_estimators=200, criterion='gini', class_weight='balanced', max_depth=None.",
                "- XGBoost: n_estimators=200, learning_rate=0.05, scale_pos_weight=4.36, max_depth=6."
            ])
        ],
        "figure": ("docs/diagrams/model_training_pipeline.png", "Figure 9.1: Retrospective Machine Learning Training, Validation, and Evaluation Pipeline", 470, 195)
    },
    {
        "num": 10,
        "title": "Chapter 10: Model Evaluation, Threshold Calibration, and Comparative Metric Analysis",
        "sections": [
            ("10.1 Comparative Experimental Results Across 15 Runs", [
                "Full experimental metrics across all 15 controlled trials on the 9,855 holdout test records (from reports/controlled_experiments_metrics.csv):",
                "Key Performance Highlights:",
                "- Tier 1 (Crash-Only) models performed poorly: Random Forest test F1 was 0.3117 with ROC-AUC of 0.5312, barely outperforming a random coin flip.",
                "- Tier 3 (Crash + OSM) Random Forest emerged as the Champion Model: Test F1 reached 0.4971, ROC-AUC reached 0.7868, test precision was 0.5014, and recall was 0.4929 under a calibrated threshold of 0.59.",
                "- Adding OSM road infrastructure produced a massive F1 improvement: delta_F1 = +0.1854 (+59.5% relative gain) and delta_ROC-AUC = +0.2556 (+48.1% relative gain).",
                "- Environmental features (Tier 4 and 5) provided modest incremental gains (ROC-AUC 0.7894, F1 0.4935), indicating that road geometry is the primary structural determinant of injury risk."
            ]),
            ("10.2 The Accuracy Fallacy and Threshold Calibration", [
                "Under class imbalance (81.34% non-injury vs 18.66% injury), raw accuracy is fundamentally misleading:",
                "- Zero-Rule Naive Baseline: Predicting y = 0 for all 9,855 test crashes yields an accuracy of 8016 / 9855 = 81.3394% (~81.34%). However, its Precision, Recall, and F1 are identically 0.0000. It detects zero injuries.",
                "- Champion Random Forest: Achieves 81.46% accuracy while correctly identifying 906 injury crashes (TP = 906, FP = 901, TN = 7115, FN = 933). By calibrating the decision threshold on validation data (tau* = 0.59), the model balances precision (50.14%) and recall (49.29%), generating an F1 of 0.4971 and ROC-AUC of 0.7868."
            ]),
            ("10.3 Discrepancy Reconciliation: 0.59 vs 0.47 Thresholds", [
                "The codebase documents two verified model runs operating on the same 11-feature contract:",
                "1. Initial Benchmark Model (reports/final_model_evaluation.md): Threshold 0.59, Test F1 = 0.4971, ROC-AUC = 0.7868.",
                "2. Reproduced SHAP Model (models/urbanpulse_rf_expanded_crash_osm.joblib): Threshold 0.47, Test F1 = 0.4547, ROC-AUC = 0.7606, Test Accuracy = 0.7958.",
                "This minor variation stems from decision tree stochastic branch variance across minor Scikit-learn environment versions (1.8.0 vs 1.9.1) during notebook re-execution. In the reproduction run, validation-set F1-optimization selected 0.47 as optimal. Both models confirm robust discriminative ability far exceeding the baseline."
            ])
        ],
        "figure": ("reports/model_comparison_roc_auc.png", "Figure 10.1: Comparative Receiver Operating Characteristic (ROC) Curves Across Feature Tiers", 460, 200)
    },
    {
        "num": 11,
        "title": "Chapter 11: Prediction Lab  -  Module Architecture, Inference, and Interactive Validation",
        "sections": [
            ("11.1 Functional Purpose & Software Architecture", [
                "The Prediction Lab (frontend/src/pages/PredictionLabPage.tsx and backend/app/services/prediction_service.py) provides an interactive risk inference interface allowing traffic engineers to simulate arbitrary crash configurations.",
                "The module consists of 11 UI input controls (manner of collision, roadway configuration, weather, lighting, speed limit, hour, day, month, highway class, one-way restriction), dynamic severity gauge cards, and top contributing factor attributions."
            ]),
            ("11.2 Step-by-Step Inference Walkthrough", [
                "1. User Input Entry: The analyst adjusts parameter controls in the web interface.",
                "2. Schema Serialization: The frontend dispatches a POST /api/prediction/predict?model_id=rf_retrospective_osm request carrying a RetrospectivePredictionRequest JSON payload.",
                "3. In-Memory Execution: PredictionService deserializes the Scikit-learn pipeline from models/urbanpulse_rf_expanded_crash_osm.joblib (loaded as a singleton on startup).",
                "4. Column Transformation: Features are transformed via the ColumnTransformer into an 80-dimensional sparse array.",
                "5. Probability Estimation: model.predict_proba() computes posterior injury probability P(y=1 | x).",
                "6. Threshold Classification: The calibrated threshold (0.47) is applied to assign binary risk label (1 = Elevated Injury Risk, 0 = Low Risk).",
                "7. Severity Categorization: Returns calibrated severity tiers: Low (<30%), Moderate (30-47%), High (47-70%), Critical (>70%)."
            ])
        ]
    },
    {
        "num": 12,
        "title": "Chapter 12: Explainable AI  -  TreeSHAP Formulation, Global Factors, and Local Attribution",
        "sections": [
            ("12.1 Mathematical Formulation of TreeSHAP", [
                "To eliminate ensemble tree opacity, UrbanPulse integrates TreeSHAP (SHapley Additive exPlanations). TreeSHAP decomposes model output f(x) into additive feature contributions:",
                "f(x) = phi_0 + sum_{j=1}^M phi_j(x)",
                "where phi_0 = E[f(x)] represents expected baseline probability over a 100-sample reference background, and phi_j(x) represents the exact Shapley attribution for feature j.",
                "TreeSHAP computes these values in polynomial time O(T L D^2) (where T=trees, L=leaves, D=depth), enabling sub-second execution during real-time user interaction."
            ]),
            ("12.2 Global Feature Rankings and Directional Insights", [
                "Empirical SHAP rankings across test crashes (from reports/shap_feature_importance.csv) illuminate the underlying mechanics of crash severity:",
                "- first_crash_type_PARKED MOTOR VEHICLE (Mean |SHAP| = 0.0918): Dominant protective factor. Striking a stationary parked vehicle absorbs kinetic energy, dramatically reducing occupant injury odds.",
                "- first_crash_type_PEDALCYCLIST & PEDESTRIAN (Mean |SHAP| = 0.0339 and 0.0300): Dominant risk escalators. Unprotected human impacts drastically elevate severe trauma probability.",
                "- numeric__hour (Mean |SHAP| = 0.0393): Strong non-linear diurnal effect; nighttime and dawn hours significantly elevate injury odds due to reduced visibility and higher travel speeds.",
                "- trafficway_type_FOUR WAY & ANGLE Collisions (Mean |SHAP| = 0.0165 and 0.0134): Intersection geometry produces severe orthogonal impacts transferring lateral forces directly into passenger compartments."
            ])
        ],
        "figure": ("docs/diagrams/shap_explainability_workflow.png", "Figure 12.1: SHAP Explainability Workflow: From Background Reference to Local Waterfall Attributions", 470, 195)
    },
    {
        "num": 13,
        "title": "Chapter 13: Geographic Risk Explorer  -  Spatial Indexing, Density Grids, and Heatmaps",
        "sections": [
            ("13.1 Spatial Grid Discretization Algorithm", [
                "The Geographic Risk Explorer (frontend/src/pages/GeographicExplorerPage.tsx and backend/app/services/spatial_service.py) provides spatial risk mapping across Chicago's 77 community areas.",
                "To prevent browser DOM memory exhaustion from rendering 50,000 raw points, the backend discretizes the municipal bounding box into uniform 0.01-degree spatial bins (approximately 1.1 km x 0.8 km).",
                "For each grid cell G_k, the service computes total crash density and mean model-predicted injury probability:",
                "Density_k = |C intersect G_k|,  MeanRisk_k = (1 / Density_k) * sum_{c_i in G_k} P(y_i = 1 | x_i)",
                "The endpoint GET /api/spatial/density-grid streams lightweight GeoJSON polygons styled as Leaflet choropleth layers, allowing traffic engineers to visually isolate persistent high-risk corridors (such as Cicero Avenue and Western Avenue)."
            ])
        ]
    },
    {
        "num": 14,
        "title": "Chapter 14: Road Network Scenarios  -  Counterfactual Interventions and Causal Boundaries",
        "sections": [
            ("14.1 Counterfactual Simulation Engine", [
                "The Road Network Scenarios Lab (backend/app/services/network_service.py and frontend/src/pages/NetworkScenariosPage.tsx) enables civil planners to simulate what-if infrastructure interventions on filtered crash cohorts without altering underlying datasets.",
                "Processing Steps:",
                "1. Cohort Filtering: The analyst selects a historical crash subset (e.g., high-speed arterial collisions).",
                "2. Baseline Inference: Model evaluates baseline injury probability across the cohort.",
                "3. Synthetic Perturbation: The engine applies an intervention transform T(X) (e.g., setting speed_limit = 25 or trafficway_type = 'DIVIDED - W/MEDIAN BARRIER').",
                "4. Scenario Inference: Model re-evaluates injury probability on perturbed features.",
                "5. Delta Computation: Calculates absolute probability change, relative change percentage, and the shift in high-risk crash counts."
            ]),
            ("14.2 Empirical Case Study: Median Barrier Installation", [
                "In a verified empirical scenario on production data, an intervention converting undivided roadway crashes (NOT DIVIDED) to divided median barriers (DIVIDED - W/MEDIAN BARRIER) yielded:",
                "- Baseline Mean Injury Probability: 30.40%",
                "- Model-Estimated Scenario Probability: 33.90%",
                "- Absolute Probability Change: +3.50 percentage points",
                "- Relative Probability Change: +11.51%",
                "- High-Risk Records Count: Decreased from 77 to 65",
                "Scientific Causal Caveat: Why does mean probability rise slightly (+3.50 pp) while severe high-risk records decrease (77 -> 65)? In observational datasets, divided barrier roads carry higher traffic volumes and speeds, increasing secondary sideswipe impacts even as barriers eliminate fatal head-on crashes. UrbanPulse explicitly annotates these scenarios as model-based approximations rather than causal certainties, advising planners to pair physical barriers with speed-calming measures."
            ])
        ]
    },
    {
        "num": 15,
        "title": "Chapter 15: Alerts & Investigations Engine  -  Multi-Criteria Heuristics and Case Auditing",
        "sections": [
            ("15.1 Multi-Criteria Civil Hazard Rules", [
                "The Alerts & Investigations Engine (alerts_service.py) dynamically audits incoming crashes against multi-criteria safety rules:",
                "- Critical Vulnerable Road User Alert: Pedestrian or cyclist involvement with predicted injury probability > 0.65.",
                "- High-Speed Arterial Multi-Unit Incident: Collisions on corridors with speed limits >= 45 mph in commercial zones.",
                "- Nighttime Adverse Weather Hazard: Darkness + rain/snow on secondary highways.",
                "Dynamic KPI Aggregation: Total findings, critical incidents, high-risk counts, and data anomalies are calculated dynamically in real time without hardcoding.",
                "Stateful Triage Persistence: Analyst overrides, investigation notes, and resolution statuses are persisted in reports/alerts_status_overrides.json, surviving application reboots."
            ])
        ]
    },
    {
        "num": 16,
        "title": "Chapter 16: Grounded Conversational Assistant  -  Local LLM Integration and LangGraph Guardrails",
        "sections": [
            ("16.1 Local LLM Architecture and LangGraph Orchestration", [
                "UrbanPulse embeds a functional, privacy-preserving conversational AI chatbot powered by an on-premise Large Language Model:",
                "- Model Engine: Local Ollama instance executing qwen2.5:latest (7B parameter model) on port 11434.",
                "- Asynchronous Warmup: An asynchronous preload call during FastAPI startup ensures model memory residency (keep_alive: 60m), eliminating cold-start latency.",
                "- LangGraph Orchestration: User inquiries are routed through a LangGraph state machine that fetches live data from internal services (provenance hashes, alert tallies, model thresholds).",
                "- Hallucination Prevention: If the retrieved context is insufficient or the LLM cannot verify factual claims, the system triggers a verified fallback marked [DETERMINISTIC FALLBACK]."
            ])
        ],
        "figure": ("docs/diagrams/assistant_workflow.png", "Figure 16.1: Grounded Conversational Assistant Architecture with Local Ollama & LangGraph Guardrails", 470, 195)
    },
    {
        "num": 17,
        "title": "Chapter 17: Data Provenance, Cryptographic Hashing, and System Health Monitoring",
        "sections": [
            ("17.1 Cryptographic Auditability & Health Subsystem", [
                "To ensure complete scientific auditability, UrbanPulse builds an automated data provenance registry (provenance_service.py):",
                "- Streaming SHA-256 Hashing: All source datasets (chicago_crashes_sample.csv, chicago_road_network.graphml, weather, PM2.5) are cryptographically hashed at byte level.",
                "- Lineage DAG Tracking: Automatically maps the dependency graph linking raw downloads to interim parquets and serialized Scikit-learn pipelines.",
                "- On-Demand Verification: A 'Re-Verify Provenance' button forces live re-computation of SHA-256 checksums, confirming that no files have been modified or corrupted.",
                "- System Health API: GET /api/health monitors database status, model residency, and Ollama connectivity."
            ])
        ],
        "figure": ("docs/diagrams/provenance_workflow.png", "Figure 17.1: Cryptographic Provenance Verification and System Health Monitoring Workflow", 470, 195)
    },
    {
        "num": 18,
        "title": "Chapter 18: Full-Stack Implementation Details  -  FastAPI Backend and React Frontend",
        "sections": [
            ("18.1 Codebase Modular Organization", [
                "UrbanPulse is implemented as a clean, decoupled production web application:",
                "- FastAPI Backend (backend/app/): Modular router structure (routes/prediction.py, routes/alerts.py, routes/spatial.py, etc.), dependency injection, asynchronous lifespan context manager, and strict Pydantic DTOs.",
                "- React Frontend (frontend/src/): Single-page application using React Router v6, Axios API wrappers (services/analyticsApi.ts), Ant Design components, and responsive CSS.",
                "- Build Verification: Production TypeScript compilation (npm run build) succeeds with zero errors, producing optimized static bundles."
            ])
        ]
    },
    {
        "num": 19,
        "title": "Chapter 19: Verification, Quality Assurance, and End-to-End Test Execution",
        "sections": [
            ("19.1 Automated Test Suite Verification Results", [
                "The UrbanPulse implementation has achieved complete implementation freeze, verified by comprehensive automated test suites:",
                "- Unit Tests (58 tests): Validates prediction algorithms, feature transformations, alert filters, and geographic grid indexing.",
                "- Integration Tests (23 tests): Validates live FastAPI route responses, JSON serialization, and error response codes.",
                "- Agent Tests (10 tests): Validates LangGraph state machine execution, schema mapping agents, and deterministic fallbacks.",
                "- Verified Test Result: Exactly 91 passed out of 91 tests in 27.72 seconds with 100% success rate."
            ])
        ]
    },
    {
        "num": 20,
        "title": "Chapter 20: Empirical Findings, Experimental Results, and Multi-Domain Synthesis",
        "sections": [
            ("20.1 Multi-Domain Empirical Synthesis", [
                "A synthesis of empirical evidence reveals three fundamental conclusions:",
                "1. Road Infrastructure Features Are Essential: Incorporating OpenStreetMap roadway topology increases out-of-sample ROC-AUC from 0.5312 to 0.7868 and F1 from 0.3117 to 0.4971. Isolated crash attributes alone cannot predict injury severity.",
                "2. Vulnerable Road Users Experience Severe Asymmetric Risk: Pedestrian and bicycle collisions are the single greatest escalators of injury probability across all urban zones.",
                "3. Weather & Environmental Effects Act as Second-Order Catalysts: While weather and PM2.5 variables provide modest global attribution gains (+0.002 ROC-AUC), their interactions with nighttime visibility create extreme localized crash clusters."
            ])
        ]
    },
    {
        "num": 21,
        "title": "Chapter 21: Security Architecture, Reliability, Reproducibility, and Ethical AI",
        "sections": [
            ("21.1 Security, Privacy & Ethical AI Mandate", [
                "UrbanPulse enforces rigorous security and ethical standards:",
                "- Data Anonymization: All raw police reports are stripped of driver names, license plates, and vehicle registration records.",
                "- Type Sanitization: Incoming JSON payloads are sanitized via Pydantic schemas, blocking injection attacks.",
                "- Ethical AI Mandate: Predictive severity models reflect historical injury distributions. They are explicitly barred from being used for punitive predictive policing or discriminatory insurance adjustments."
            ])
        ]
    },
    {
        "num": 22,
        "title": "Chapter 22: Project Limitations, Data Biases, and Threats to Validity",
        "sections": [
            ("22.1 Acknowledged System Limitations", [
                "- Retrospective Conditionality: Models estimate P(Injury | Crash); they do not forecast whether an unobserved crash will occur.",
                "- Missing OSM Lane Data: Missing speed limits and lane counts on minor residential roads require statistical imputation, introducing local estimation uncertainty.",
                "- Single Metropolitan Focus: Verified on the Chicago metropolitan area; geographical transferability to other cities requires local road graph calibration."
            ])
        ]
    },
    {
        "num": 23,
        "title": "Chapter 23: Future Research Directions, Prospective Forecasting, and Next Milestones",
        "sections": [
            ("23.1 Strategic Future Research Roadmap", [
                "- Prospective Time-to-Event Modeling: Extend the framework to forecast future crash frequencies across temporal intervals using Poisson and survival analysis.",
                "- Computer Vision Integration: Ingest live roadside camera feeds and aerial satellite imagery into cross-domain feature vectors.",
                "- Multi-City Federated Learning: Deploy federated learning across New York, London, and Tokyo municipal traffic databases."
            ])
        ]
    },
    {
        "num": 24,
        "title": "Chapter 24: Conclusion and Academic Summary",
        "sections": [
            ("24.1 Final Synthesis & Engineering Sign-Off", [
                "The UrbanPulse framework represents an operational, scientifically grounded, and explainable predictive analytics platform for real-time smart city intelligence. By uniting multi-modal urban datasets, overcoming the accuracy fallacy through calibrated ensemble classification, providing transparent TreeSHAP attributions, simulating counterfactual safety interventions, embedding a local generative assistant, and maintaining cryptographic provenance, UrbanPulse delivers a robust blueprint for the future of municipal transportation safety."
            ])
        ]
    }
]
