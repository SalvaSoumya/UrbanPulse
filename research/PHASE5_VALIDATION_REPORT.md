# UrbanPulse Phase 5 — Independent Research Validation and Publication Readiness Report

**Generated:** 2026-10-23T19:37:50Z  
**Project:** UrbanPulse — An Agent-Assisted Cross-Domain Explainable Urban Risk Analytics Framework  
**Scope:** Independent reproduction of Phase 4 experiments, statistical significance testing, model reconciliation, and anti-leakage audit.

---

## 1. Executive Research Validation Summary

This independent validation rigorously assesses whether the empirical evidence supports the reported Phase 4 claims.
Our evaluation confirms that all reported models, schemas, and pipelines are **technically reproducible from documented source code and fixed seeds**, but identifies **critical methodological and statistical corrections** necessary for scientific credibility:

1. **OSM Roadway Statistical Significance Claim Corrected:**
   - The Phase 4 text described the $+0.0147$ $F_1$ gain from OpenStreetMap roadway features as "statistically verified."
   - **Independent Paired Test Result:** 
     - While the paired bootstrap confidence interval for $F_1$ is $[+0.0055, +0.0243]$, the paired improvement in ranking discrimination is **zero** ($\Delta\text{ROC-AUC} = +0.0007$, 95% paired CI: $[-0.0015, +0.0030]$, $p = 0.5710$).
     - Furthermore, McNemar's paired test for classification error discordance ($n_{01} = 224$ vs. $n_{10} = 188$) yields $\chi^2 = 2.9733$, **$p = 0.0846$**, which **fails to reject the null hypothesis of equal error rates at the standard $\alpha = 0.05$ significance level**.
     - **Correction:** The OSM improvement must be described as a *modest threshold-dependent $F_1$ trend* rather than a statistically verified superior model.

2. **Reconciliation of Conflicting Model Metrics:**
   - `reports/final_model_comparison.csv` reported Random Forest $F_1 = 0.4971, \text{ROC-AUC} = 0.7868$ (threshold $0.59$).
   - `reports/shap_reproduced_model_metrics.json` reported Random Forest $F_1 = 0.4547, \text{ROC-AUC} = 0.7606$ (threshold $0.47$).
   - **Audit Resolution:** Both models were reproduced from source notebooks. The divergence stems from leaf regularization:
     - The comparison matrix model (`UrbanPulse_02...ipynb`, Step 15) uses regularized trees with `min_samples_leaf=5` ($N=250$), preventing categorical overfitting.
     - The SHAP artifact model (`UrbanPulse_SHAP...ipynb`) was trained with default unregularized leaves `min_samples_leaf=1` ($N=300$). Both are valid within their documented contexts, but the difference must be explicitly declared.

3. **Contextualizing the 16,286-Row Multiplication:**
   - The clean baseline NOAA weather file contains 152 unique dates. Direct conventional left join with Chicago crashes does not multiply rows.
   - The reported 16,286 extra rows occurred under a **synthetic duplicate-key stress test** simulating un-aggregated multi-station weather data.
   - The agent's cardinality safeguards successfully prevented this multiplication ($50,000 \to 50,000$ rows).

4. **Environmental Null Effect Confirmed:**
   - Adding daily NOAA Midway weather and OpenAQ $\text{PM}_{2.5}$ yields $\Delta F_1 = -0.0012$ (95% paired CI: $[-0.0111, +0.0084]$) and $\Delta\text{ROC-AUC} = -0.0005$ (95% paired CI: $[-0.0026, +0.0018]$).
   - Macro daily environmental features offer zero predictive benefit for retrospective injury severity.

---

## 2. Statistical Comparison of Retrospective Injury Models

Holdout test cohort: $N = 9,855$ crashes, 1,839 injury events ($18.66\%$ prevalence).  
Comparison conducted on identical holdout instances.

| Model Tier | Features | Threshold | Test $F_1$ | ROC-AUC | Paired $\Delta F_1$ [95% CI] | Paired $\Delta\text{AUC}$ [95% CI] | McNemar $p$-value |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Expanded Crash** | 9 | 0.60 | 0.4824 | 0.7861 | Reference | Reference | Reference |
| **Expanded Crash + OSM** | 11 | 0.59 | 0.4971 | 0.7868 | **+0.0148** [0.0054, 0.0239] | **+0.0007** [-0.0016, 0.0029] | **$p = 0.0846$** |
| **Crash + Macro Env** | 14 | 0.57 | 0.4811 | 0.7856 | **-0.0012** [-0.0111, 0.0084] | **-0.0005** [-0.0026, 0.0018] | $p > 0.5$ |

### Block Bootstrap for Temporal Autocorrelation
To account for temporal clustering across crashes occurring on the same date ($D = 33$ unique test days), a day-level block bootstrap (2,000 iterations) was conducted:
- $\Delta F_1$ 95% Block Bootstrap CI: **$[+0.0052, +0.0246]$** ($p = 0.0010$ empirical, $p = 0.0020$ Davison-Hinkley continuity-corrected)
- $\Delta\text{ROC-AUC}$ 95% Block Bootstrap CI: **$[-0.0014, +0.0029]$** ($p = 0.5820$, spans zero)

---

## 3. Dataset Integrity & Cryptographic Lineage

All core datasets verified against SHA-256 fingerprints:
- `chicago_crashes_clean.csv`: `1d26242dae5409eb64958f6a12736ea18eee170d3263837dbee23ab56881e44c` (50,000 rows)
- `chicago_crashes_with_osm_features.csv`: `478318bfdbc471a74f3d11553dc6619389f804883bdd82738829cb3ba13e5c88` (49,274 eligible rows)
- `chicago_midway_daily_weather.csv`: `d6e2e73a387e4119be2f70aa5e27217487444f3640f82baa85ca7060333dc69f` (152 observations)
- `chicago_pm25_daily.csv`: `ae27007b3625a5a1c8bdc765b30d46594480cf97c416627019de0c5d4929ca88` (153 observations)
- `future_crash_daily_grid_panel.csv`: `7b42d48208ca2f0dc7302e0143886d2603ee5e961a767352b057668c4faa3ac6` (107,702 panel rows)

---

## 4. Methodological Audit & Anti-Leakage Boundaries

1. **Target Boundary & Post-Crash Exclusion:**
   - Target is `injury_occurred = (injuries_total > 0).astype(int)`.
   - Strictly conditional on crash occurrence; not an advance forecast of crash occurrence.
   - Post-crash variables (`injuries_fatal`, damage monetary amounts, hospital transport) are strictly excluded from predictors.

2. **Model Comparison Alignment & Threshold Tuning Anti-Leakage:**
   - Fit cohort: $N = 31,535$; validation cohort: $N = 7,884$; holdout test cohort: $N = 9,855$ ($1,839$ injury events, $18.66\%$ prevalence).
   - All 5 model tiers are evaluated on **strictly identical holdout test instances** with zero index misalignment.
   - Classification thresholds were selected **solely on the independent validation partition** ($N = 7,884$) by grid search over $F_1$ scores without accessing holdout test instances or labels, guaranteeing zero threshold leakage.

3. **Prospective Crash Occurrence Pilot & Sparsity Reconciliation:**
   - Panel resolution: $0.01^\circ$ grid cells by calendar day ($N = 686$ spatial cells).
   - Features at day $t$ use historical lags up to day $t-1$.
   - Test cohort: $N = 21,952$ grid-days.
   - **Mathematical Reconciliation of 31.23% Positive Rate vs 68.8% Zero-Crash Sparsity:**
     - Positive instances ($Y = 1$, $\ge 1$ crash): 6,855 grid-days ($\frac{6,855}{21,952} = 31.23\%$).
     - Zero-crash instances ($Y = 0$, $0$ crashes): 15,097 grid-days ($\frac{15,097}{21,952} = 68.77\% \approx 68.8\%$).
     - The two figures are exact mathematical complements ($1 - 0.31227 = 0.68773$).
     - Across the full panel of 107,016 warm records, zero-crash sparsity is $68.02\%$ (72,788 zero grid-days); across the raw 107,702 records, zero-crash sparsity is $68.22\%$ (73,472 zero grid-days).
   - **Boundary:** Strictly exploratory due to high zero-crash sparsity and absence of live vehicle miles traveled (VMT) exposure data.

---

## 5. Summary of Corrected Scientific Claims

| Phase 4 Claim | Phase 5 Audit Verdict | Scientific Publication Correction |
| :--- | :---: | :--- |
| "OSM road features provide a statistically verified improvement" | **Partially Disproven** | Replaced with: "Roadway functional features provide a modest threshold-dependent F1 shift (+0.0148), but do not significantly improve ROC-AUC (p=0.5710) or classification discordance under McNemar's test (p=0.0846)." |
| "Conventional join produced 16,286 duplicate rows" | **Contextualized** | Clarified as a synthetic stress test of duplicate key vulnerability, not a corruption of the clean 152-date baseline NOAA data. |
| "Divergent RF model metrics" | **Reconciled** | Clarified that final comparison used regularized trees (`min_samples_leaf=5`), while SHAP model used unregularized trees (`min_samples_leaf=1`). |
| "Prospective pilot positive rate vs sparsity discrepancy" | **Reconciled** | Clarified that reported 31.23% positive rate (6,855/21,952) and 68.8% zero-crash sparsity (15,097/21,952 = 68.77%) are exact mathematical complements on the test cohort. |
| "Model comparison test cohort and threshold tuning" | **Verified** | Verified identical test instances (N = 9,855) across all model tiers and leak-free threshold tuning exclusively on the validation split (N = 7,884). |
