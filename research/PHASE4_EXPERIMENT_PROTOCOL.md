# UrbanPulse Phase 4 — Reproducible Experiment Protocol

**Protocol Identifier:** `UP-PROTO-PHASE4-2026`  
**Framework:** Agent-Assisted Cross-Domain Urban Risk Analytics  
**Version:** 1.0 (Fixed Baseline)  
**Date of Formulation:** October 2026  
**Primary Repository:** `C:\Users\Hp\Downloads\UrbanPulse`  

---

## 1. Research Question & Formal Hypotheses

### Primary Research Question
> *"Does agent-assisted integration of heterogeneous urban data improve integration reliability, and does the resulting integrated dataset improve cross-domain urban risk prediction compared with conventional integration and single-domain baselines?"*

### Hypotheses

1. **Hypothesis 1 ($H_1$ — Integration Reliability & Cardinality Safety):**  
   Agent-assisted schema mapping and join orchestration significantly improves column-mapping precision, recall, and F1 over exact-name conventional matching on heterogeneous schemas, while strict cardinality safeguards prevent Cartesian row-multiplication incidents ($rows_{out} = rows_{in}$).
   - *Measurable Outcomes:* Schema mapping precision, recall, F1, accuracy on benchmark test cases; join match rates; count of row-multiplication incidents ($0$ vs $>0$); provenance manifest completeness.

2. **Hypothesis 2 ($H_2$ — Retrospective Severity Attribution):**  
   Conditioned on a collision having already occurred, integrating contextual road network features (OSM) improves retrospective injury classification ($F_1$, ROC-AUC) over crash-only kinematics, whereas macro-scale daily environmental observations (weather, PM2.5) provide minimal or statistically indistinguishable predictive gains.
   - *Measurable Outcomes:* Out-of-sample holdout Test Accuracy, Precision, Recall, $F_1$-Score, ROC-AUC, Average Precision (PR-AUC), and 95% bootstrap confidence intervals across 5 nested feature sets on a shared 49,274 eligible crash cohort.

3. **Hypothesis 3 ($H_3$ — Prospective Spatiotemporal Forecasting Feasibility):**  
   Lagged daily crash counts and contextual covariates provide detectable predictive discrimination ($ROC-AUC > 0.70$) for prospective next-day grid-cell crash occurrence over a persistence baseline, but performance is fundamentally constrained by spatial sparsity and the absence of live traffic volume data.
   - *Measurable Outcomes:* Chronologically partitioned Test $F_1$, ROC-AUC, and Average Precision on a $0.01^\circ$ grid-day panel ($107,702$ observations), benchmarked against Zero-Prevalence and Persistence baselines.

---

## 2. Dataset Versions, Cryptographic Fingerprints & Eligibility Rules

### Tracked Data Sources

| Dataset | Local File Path | Role | Verified Row Count | Cryptographic Fingerprint (SHA-256) | Temporal Coverage |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Chicago Traffic Crashes** | `data/processed/chicago_crashes_clean.csv` | Primary Cohort | 50,000 | `e5bc7d0137adba3856ff6df2ba38f322482e17bfefba38031e50529124430f81` | 2026-05-05 → 2026-10-09 |
| **NOAA Midway Weather** | `data/raw/noaa_weather/chicago_midway_daily_weather.csv` | Secondary Environmental | 152 | `10f135b1f5ba878d451cb9aafe428e235e1d53fe0ebf30e6ef34a86ad49911e3` | 2026-05-05 → 2026-10-03 |
| **OpenAQ PM2.5** | `data/raw/openaq/chicago_pm25_daily.csv` | Secondary Environmental | 153 | `c4b69389e6e84d4b3b3a6e9a3eaeb9c6f2723c0ec5bb72d7fec745e43690dcfc` | 2026-05-05 → 2026-10-09 |
| **OSM Road Network** | `data/processed/osm_roads_chicago.csv` | Spatial Infrastructure | 12,042 | `001da61ce8d7452d3a3dff2621ad974d6c62c2f6ea5025eaef81eeaf7d2b2707` | Cross-sectional snapshot |

### Crash Cohort Eligibility & Filtering Rules

Starting with the raw $50,000$ historical police crash extract:
1. **Target Availability Rule:** Crash records must have non-null `injuries_total` ($111$ records with missing injury counts excluded).
2. **Spatial Validity Rule:** Records must possess valid geocoded coordinates located within the Cook County bounding box ($41.64^\circ \le \text{lat} \le 42.03^\circ$, $-87.94^\circ \le \text{lon} \le -87.52^\circ$). $613$ records lacking coordinates and $2$ out-of-bounds boundary anomalies excluded.
3. **Eligible Evaluation Cohort:** Exactly **49,274 records** meet all eligibility criteria ($98.55\%$ retention).
4. **Common Environmental Cohort:** Exactly **47,091 records** ($94.18\%$) have verified concurrent observations from both NOAA Midway weather and OpenAQ PM2.5. Evaluated concurrently to eliminate missingness bias.

---

## 3. Fixed Partitions & Random Seeds

All experiments use fixed, deterministic partitions with random seed **`42`**.

### Experiment A: Retrospective Injury Severity Partitions
- Partitioning strategy: Stratified split on binary target `injury_occurred`.
- **Training Partition (64.0%):** $31,535$ records ($5,798$ injuries, prevalence $18.39\%$).
- **Validation Partition (16.0%):** $7,884$ records ($1,450$ injuries, prevalence $18.39\%$). Used exclusively for probability threshold calibration and hyperparameter tuning.
- **Holdout Test Partition (20.0%):** $9,855$ records ($1,812$ injuries, prevalence $18.39\%$). Sealed until final model evaluation.
- **Total Eligible Population:** $49,274$ records.

### Experiment B: Prospective Crash Occurrence Partitions
- Partitioning strategy: **Chronological out-of-time split** to prevent temporal look-ahead leakage.
- Observation unit: Panel of $686$ grid cells ($0.01^\circ \times 0.01^\circ$) observed over $157$ days ($107,702$ panel rows).
- **Training Period:** 2026-05-05 to 2026-08-09 ($64,484$ rows, $59.9\%$).
- **Validation Period:** 2026-08-10 to 2026-09-09 ($21,266$ rows, $19.7\%$).
- **Holdout Test Period:** 2026-09-10 to 2026-10-08 ($21,952$ rows, $20.4\%$).
- Overall test positive rate: $31.23\%$ (days on which $\ge 1$ crash occurred in that cell).

---

## 4. Feature Definitions & Anti-Leakage Guardrails

### Experiment A: Retrospective Target & Predictors
- **Target Variable:** `injury_occurred` ($\mathbb{I}[\text{injuries\_total} > 0]$).
- **Strict Anti-Leakage Boundary:**
  - Excluded post-crash outcome fields: `injuries_fatal`, `injuries_incapacitating`, `injuries_non_incapacitating`, `damage`, `most_severe_injury`, `injuries_reported_not_evident`, `injuries_unknown`.
  - Excluded administrative flags: `crash_record_id`, `police_beat`, `investigation_closed`.
- **Feature Sets:**
  1. **Set 1: Crash-Only Baseline (5 features)**
     - Categorical: `weather_condition`, `lighting_condition`, `first_crash_type`, `trafficway_type`
     - Numeric: `posted_speed_limit`
  2. **Set 2: Expanded Crash Features (9 features)**
     - Crash-Only + `crash_hour`, `crash_day_of_week`, `crash_month`, `crash_day`
  3. **Set 3: Crash + Road Network (11 features)**
     - Set 2 + `osm_nearest_road_distance_m`, `osm_road_length_m`, `osm_highway_type`
  4. **Set 4: Crash + Environmental (14 features)**
     - Set 2 + `precipitation_mm`, `average_wind_speed_m_s`, `temperature_max_c`, `temperature_min_c`, `pm25_ug_m3`
  5. **Set 5: Full Cross-Domain Integrated (16 features)**
     - Sets 2 + 3 + 4 combined.

### Experiment B: Prospective Target & Predictors
- **Target Variable:** `crash_occurred_next_day` ($\mathbb{I}[\text{crashes}_{c, t+1} \ge 1]$).
- **Anti-Leakage Boundary:**
  - Target uses strictly $t+1$ outcomes.
  - Predictors use strictly historical information available at end-of-day $t$:
    - Spatial coordinate anchors: `grid_lat`, `grid_lon`
    - Autoregressive crash counts: `crashes_previous_day` ($t$), `crashes_previous_7_days` ($[t-6, t]$)
    - Temporal calendar signals: `weekday`, `month`, `day_of_month`
    - Environmental lag: `pm25_ug_m3` (day $t$), `pm25_matched`

---

## 5. Evaluation Metrics & Statistical Methods

### Core Evaluation Metrics
- **Classification Performance:** Accuracy, Precision, Recall, $F_1$-Score.
- **Discrimination (Threshold-Independent):** Area Under the ROC Curve (ROC-AUC), Average Precision (PR-AUC).
- **Decision Matrix:** Confusion Matrices ($TP, FP, TN, FN$).
- **Threshold Calibration:** Selected on the Validation split to maximize Validation $F_1$-Score ($0.47$ for standard RF).

### Statistical Comparison Methods
1. **Bootstrap Confidence Intervals:**  
   95% empirical bootstrap confidence intervals computed using $B = 1,000$ resamples of the test set for $F_1$-Score and ROC-AUC.
2. **Paired Difference Analysis:**  
   Paired bootstrap estimation of metric differences ($\Delta F_1 = F_{1, \text{exp}} - F_{1, \text{base}}$) on identical test records to establish whether differences are statistically distinguishable from zero ($\alpha = 0.05$).

---

## 6. Known Limitations & Research Boundaries

1. **Observational Independence vs Join Cardinality:**  
   The $152$ weather observations and $153$ PM2.5 observations mapped to $50,000$ crashes represent repeated joins of daily station metrics. They must never be interpreted as $50,000$ independent environmental observations.
2. **Spatial Representativeness:**  
   Midway Airport weather reflects a single regional monitor ($41.786^\circ \text{N}, -87.752^\circ \text{W}$) and does not capture localized street-canyon precipitation or lake-breeze micro-climates.
3. **Associational vs Causal Validity:**  
   Feature importances and SHAP attributions reflect statistical associations within the fitted models; they do not establish causal intervention mechanisms.
4. **Prospective Pilot Feasibility:**  
   Grid-by-day forecasting is evaluated as an exploratory pilot due to extreme spatial sparsity ($68.8\%$ zero-crash days) and unobserved vehicle exposure (VMT) data.
