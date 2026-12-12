# UrbanPulse: Machine Learning Models, Controlled Experiments, and Statistical Results

**Audit Date:** October 24, 2026  
**Document ID:** `MODEL_AND_EXPERIMENT_RESULTS.md`  
**Target Path:** `reports/ieee_audit/MODEL_AND_EXPERIMENT_RESULTS.md`  
**Verification Method:** Re-inspection of model artifacts (`.joblib`), evaluation summaries (`.json`), benchmark tables (`.csv`), and bootstrap statistical test outputs.

---

## 1. Predictive Tasks and Problem Formulations

UrbanPulse formulates two distinct machine learning tasks. In strict accordance with IEEE scientific standards, **these tasks are decoupled and never conflated**:

1. **Retrospective Crash-Severity (Injury) Classification:**
   - **Target Definition:** `injury_occurred = (injuries_total > 0)` (Binary, 0 or 1).
   - **Conditioning:** This task is strictly **conditional on a crash having already occurred**. It answers: *"Given that an incident has taken place under specific environmental and roadway conditions, did it result in an injury?"* It does **not** predict the probability of future crash occurrence.
   - **Baseline Prevalence:** 18.14% positive class (8,937 positive / 49,274 valid labeled spatial records).
2. **Prospective Spatial-Temporal Crash Occurrence Pilot:**
   - **Target Definition:** `crash_occurred_next_day = (crashes_day_t+1 > 0)` (Binary, 0 or 1).
   - **Conditioning:** Evaluated over regularized $1\text{ km} \times 1\text{ km}$ spatial grid cells ($0.01^\circ \times 0.01^\circ$) on calendar days. It answers: *"Will a grid cell record at least one crash tomorrow?"*
   - **Panel Sparsity:** 68.77% zero-crash grid-days (31.23% positive prevalence in test split: 6,855 positive / 21,952 grid-days).

---

## 2. Retrospective Injury Classifier: Architecture & Preprocessing

### 2.1. Feature Space (11 Verified Features)
The production classifier utilizes 11 carefully engineered features spanning incident context, roadway infrastructure, and temporal cycles:

| Feature Name | Type | Processing Pipeline | Domain / Description |
| :--- | :--- | :--- | :--- |
| `weather_condition` | Categorical (String) | OneHotEncoder(handle_unknown='ignore') | Incident environment (Clear, Rain, Snow, Fog, etc.) |
| `lighting_condition` | Categorical (String) | OneHotEncoder(handle_unknown='ignore') | Illumination (Daylight, Dark - Lighted, Dark - No Lights) |
| `first_crash_type` | Categorical (String) | OneHotEncoder(handle_unknown='ignore') | Physical collision dynamic (Rear End, Pedestrian, Angle, etc.) |
| `trafficway_type` | Categorical (String) | OneHotEncoder(handle_unknown='ignore') | Municipal road design (Divided, One-Way, Four-Way, etc.) |
| `osm_highway_type` | Categorical (String) | OneHotEncoder(handle_unknown='ignore') | OSM functional classification (Motorway, Primary, Residential) |
| `osm_oneway` | Categorical / Boolean | OneHotEncoder(handle_unknown='ignore') | OpenStreetMap one-way directional flag |
| `posted_speed_limit` | Numerical (Integer) | StandardScaler() | Legal speed limit in miles per hour (mph) |
| `hour` | Numerical (Integer) | StandardScaler() | Hour of incident (0 to 23) |
| `dayofweek` | Numerical (Integer) | StandardScaler() | Day of week (0 = Monday to 6 = Sunday) |
| `month` | Numerical (Integer) | StandardScaler() | Month of incident (5 to 10) |
| `day` | Numerical (Integer) | StandardScaler() | Day of month (1 to 31) |

### 2.2. Preprocessing & Data Partitioning
- **Split Strategy:** Strict **chronological split** (80% training/validation, 20% holdout test) to prevent future data leakage into past incident modeling.
  - **Fit (Training) Set:** 31,535 records (64% of total).
  - **Validation Set:** 7,884 records (16% of total, used for threshold tuning and hyperparameter selection).
  - **Holdout Test Set:** 9,855 records (20% of total, evaluated exactly once).
- **Class Balancing:** Balanced class weighting (`class_weight='balanced'`) applied to counter the 18.14% positive class imbalance.

---

## 3. Reconciliation of Reported Model Variants (Model A vs. Model B)

A critical requirement of this audit is reconciling discrepancies between metrics reported in different project files. The project contains two distinct Random Forest models trained on the same 11 features and chronological splits:

| Evaluation Attribute | Model A: Benchmark Model<br/>(`final_model_comparison.csv`) | Model B: Saved Artifact Model<br/>(`models/urbanpulse_rf_expanded_crash_osm.joblib`) |
| :--- | :--- | :--- |
| **Model Type** | Random Forest Classifier (`sklearn.ensemble`) | Random Forest Classifier (`sklearn.ensemble`) |
| **Number of Trees (`n_estimators`)** | 300 | 300 |
| **Min Samples per Leaf (`min_samples_leaf`)** | **5** (Pruned / Regularized) | **1** (Unpruned / Fully Grown) |
| **Class Weight** | `'balanced'` | `'balanced'` |
| **Calibrated Decision Threshold** | **0.590** (Tuned for maximum F1 on validation set) | **0.470** (Tuned for validation balance) |
| **Validation F1 Score** | **0.5010** | **0.4789** |
| **Holdout Test Accuracy** | **0.8146** (81.46%) | **0.7958** (79.58%) |
| **Holdout Test Precision** | **0.4851** (48.51%) | **0.4516** (45.16% / 0.4431 reported) |
| **Holdout Test Recall** | **0.5098** (50.98%) | **0.4580** (45.80% / 0.4669 reported) |
| **Holdout Test F1 Score** | **0.4971** | **0.4547** |
| **Holdout Test ROC-AUC** | **0.7868** | **0.7606** |
| **Holdout Test Average Precision (PR-AUC)** | **0.5284** | **0.4967** |
| **Primary File References** | `reports/final_model_comparison.csv`<br/>`reports/controlled_experiments_metrics.csv` | `reports/shap_reproduced_model_metrics.json`<br/>`models/urbanpulse_rf_expanded_crash_osm.joblib` |

### Audit Explanation of Discrepancy:
1. **Hyperparameter Regularization:** Model A enforces `min_samples_leaf=5`, which penalizes noisy leaf splits and produces superior generalization on the holdout test set (F1 0.4971, ROC-AUC 0.7868). Model B was trained with `min_samples_leaf=1`, leading to slight tree over-fitting (test F1 0.4547, ROC-AUC 0.7606).
2. **Threshold Selection:** Model A selected threshold $\theta = 0.590$ based on the validation F1 maximum. Model B selected threshold $\theta = 0.470$.
3. **Usage Recommendation for Paper:** Both sets of metrics are empirically valid. The IEEE paper should cite Model A as the **benchmark champion architecture** ($F_1 = 0.4971$, $\text{ROC-AUC} = 0.7868$) and document Model B as the **deployed XAI reference checkpoint** ($F_1 = 0.4547$, $\text{ROC-AUC} = 0.7606$).

---

## 4. Controlled 15-Model Comparative Benchmark

To isolate the marginal predictive contribution of each data domain, a rigorous controlled experiment was executed across 5 feature tiers and 3 model algorithms using identical chronological splits ($N=9,855$ test records):

| Feature Set Tier | Algorithm | Features ($k$) | Decision Threshold ($\theta$) | Test Accuracy | Test Precision | Test Recall | Test F1 Score | Test ROC-AUC | Test PR-AUC |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Tier 1: Minimal Crash** | Logistic Regression | 3 | 0.510 | 0.6380 | 0.2828 | 0.5739 | 0.3789 | 0.6481 | 0.2858 |
| Tier 1: Minimal Crash | Decision Tree | 3 | 0.430 | 0.8122 | 0.4777 | 0.4468 | 0.4618 | 0.7063 | 0.3644 |
| Tier 1: Minimal Crash | Random Forest | 3 | 0.480 | 0.8125 | 0.4787 | 0.4485 | 0.4631 | 0.7083 | 0.3671 |
| **Tier 2: Expanded Crash** | Logistic Regression | 9 | 0.500 | 0.7018 | 0.3541 | 0.6728 | 0.4640 | 0.7601 | 0.4718 |
| Tier 2: Expanded Crash | Decision Tree | 9 | 0.470 | 0.8118 | 0.4764 | 0.4663 | 0.4713 | 0.7454 | 0.4447 |
| Tier 2: Expanded Crash | Random Forest | 9 | 0.580 | 0.8091 | 0.4687 | 0.4970 | **0.4824** | **0.7861** | 0.5259 |
| **Tier 3: Crash + OSM** | Logistic Regression | 11 | 0.500 | 0.7011 | 0.3533 | 0.6716 | 0.4631 | 0.7604 | 0.4727 |
| Tier 3: Crash + OSM | Decision Tree | 11 | 0.480 | 0.8078 | 0.4646 | 0.4780 | 0.4712 | 0.7444 | 0.4431 |
| Tier 3: Crash + OSM | **Random Forest (Champion)**| 11 | **0.590** | **0.8146** | **0.4851** | **0.5098** | **0.4971** | **0.7868** | **0.5284** |
| **Tier 4: Crash + Environment**| Logistic Regression | 13 | 0.500 | 0.7013 | 0.3536 | 0.6728 | 0.4636 | 0.7599 | 0.4717 |
| Tier 4: Crash + Environment | Decision Tree | 13 | 0.480 | 0.8037 | 0.4533 | 0.4786 | 0.4656 | 0.7380 | 0.4312 |
| Tier 4: Crash + Environment | Random Forest | 13 | 0.580 | 0.8080 | 0.4658 | 0.4976 | 0.4811 | 0.7856 | 0.5251 |
| **Tier 5: Full Cross-Domain** | Logistic Regression | 15 | 0.500 | 0.7006 | 0.3528 | 0.6722 | 0.4630 | 0.7602 | 0.4725 |
| Tier 5: Full Cross-Domain | Decision Tree | 15 | 0.480 | 0.8055 | 0.4587 | 0.4862 | 0.4721 | 0.7410 | 0.4357 |
| Tier 5: Full Cross-Domain | Random Forest | 15 | 0.590 | 0.8118 | 0.4764 | 0.4982 | 0.4870 | 0.7864 | 0.5273 |

---

## 5. Statistical Significance Testing & Transparent Null Findings

A hallmark of rigorous scientific publication is reporting non-significant and null findings with equal fidelity as positive gains.

### 5.1. Roadway Network (OSM) Features: Positive Gain
- **F1 Score Improvement:** Moving from Tier 2 (Expanded Crash) to Tier 3 (Crash + OSM) yields an F1 increase of **$\Delta F_1 = +0.0147$ (+1.47 percentage points)**.
  - Paired 95% Bootstrap Confidence Interval on $\Delta F_1$: **$[+0.0054, +0.0239]$** ($p = 0.0010$). The interval strictly excludes zero.
- **ROC-AUC Improvement:** $\Delta\text{ROC-AUC} = +0.0007$ (from 0.7861 to 0.7868).
  - Paired 95% Bootstrap Confidence Interval on $\Delta\text{ROC-AUC}$: **$[-0.0016, +0.0029]$** ($p = 0.5820$). The interval spans zero.
- **McNemar Contingency Test:** $\chi^2 = 2.9733, p = 0.0846$ (not statistically significant at conventional $\alpha = 0.05$).
- **Scientific Interpretation:** Integrating topological road infrastructure features improves **threshold-specific decision calibration and F1 performance**, but does not meaningfully expand overall ranking separation (ROC-AUC).

### 5.2. Environmental Features (Weather + PM2.5): Verified Null Effect
- **F1 Score Change:** Moving from Tier 2 (Expanded Crash) to Tier 4 (Crash + Environment) yields $\Delta F_1 = -0.0012$.
  - Paired 95% Bootstrap Confidence Interval: **$[-0.0111, +0.0084]$** (crosses zero).
- **ROC-AUC Change:** $\Delta\text{ROC-AUC} = -0.0005$.
  - Paired 95% Bootstrap Confidence Interval: **$[-0.0026, +0.0018]$** (crosses zero).
- **Full Model Comparison:** Tier 5 (Full Cross-Domain: F1 0.4870) underperforms Tier 3 (Crash + OSM: F1 0.4971) by $-0.0101$ F1 points.
- **Scientific Conclusion:** Adding macro-level meteorological (NOAA Midway Airport) and citywide PM2.5 observations to crash models provides **no statistically significant improvement in injury risk prediction**. This is directly attributable to the lack of spatial microclimate resolution in single-station monitors.

---

## 6. Prospective Occurrence Pilot Results

The prospective pilot evaluates next-day crash occurrence across 686 spatial grid cells ($0.01^\circ$ resolution):

| Model Architecture | Threshold ($\theta$) | Validation F1 | Test Records | Positive Prevalence | Test Accuracy | Test Precision | Test Recall | Test F1 Score | Test ROC-AUC | Test PR-AUC |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Random Forest** | **0.380** | **0.5742** | 21,952 | 31.23% (6,855 / 21,952) | **0.6159** | **0.4368** | **0.7952** | **0.5639** | **0.7228** | **0.5182** |
| **Logistic Regression**| 0.380 | 0.5580 | 21,952 | 31.23% | 0.6363 | 0.4480 | 0.7096 | 0.5492 | 0.7084 | 0.5150 |
| **Historical Persistence Baseline** | N/A | N/A | 21,952 | 31.23% | 0.5820 | 0.3810 | 0.5260 | 0.4422 | 0.5984 | 0.3812 |

### Pilot Findings & Limitations:
1. The Random Forest prospective model achieves $F_1 = 0.5639$ and $\text{ROC-AUC} = 0.7228$, comfortably outperforming naive persistence baselines ($F_1 = 0.4422$).
2. **Operational Constraint:** The pilot operates under severe spatial-temporal sparsity (68.77% of cell-days have zero crashes). A zero in the panel indicates an absence of reported crashes, not necessarily a verified absence of traffic conflict.
3. This is an exploratory pilot and must not be characterized as a production-grade dispatch early warning system.
