# UrbanPulse Research Audit: Environmental Data Coverage & Observational Independence

**Document ID:** `UP-AUD-2026-ENV01`  
**Framework:** Agent-Assisted Cross-Domain Urban Risk Analytics  
**Date:** October 2026  
**Status:** Verified on Disk Datasets  

---

## Executive Summary

This audit assesses the temporal and spatial integrity, observation cardinality, and predictive validity of the environmental datasets integrated into the UrbanPulse crash analytics pipeline:
1. **NOAA Local Climatological Data (Chicago Midway Airport Station `USW00014819`)**
2. **OpenAQ Ambient Particulate Matter (PM2.5 Daily Sensor)**
3. **Chicago Traffic Crashes (Primary Cohort: 50,000 Verified Police Reports)**
4. **OpenStreetMap (OSM) Road Network Features (12,042 Spatial Segments)**

---

## 1. Verified Dataset Metrics & Observation Counts

| Metric / Dimension | Chicago Traffic Crashes (Primary) | NOAA Midway Airport Weather | OpenAQ PM2.5 Air Quality | OpenStreetMap (OSM) Roads |
| :--- | :--- | :--- | :--- | :--- |
| **File Location** | `data/processed/chicago_crashes_clean.csv` | `data/raw/noaa_weather/chicago_midway_daily_weather.csv` | `data/raw/openaq/chicago_pm25_daily.csv` | `data/processed/osm_roads_chicago.csv` |
| **Total Rows on Disk** | 50,000 records | 152 rows | 153 rows | 12,042 segments |
| **Unique Temporal Keys** | 158 calendar dates | 152 calendar dates | 153 calendar dates | N/A (Spatial attributes) |
| **Date Range** | `2026-05-05` → `2026-10-09` | `2026-05-05` → `2026-10-03` | `2026-05-05` → `2026-10-09` | N/A (Cross-sectional) |
| **Duplicate Date Records** | 0 duplicate keys | 0 duplicate dates | 0 duplicate dates | 0 duplicate keys |
| **Internal Missing Dates** | None (continuous 158 days) | None within May 5 – Oct 3 | 5 days: `2026-08-14`, `15`, `16`, `17`, `19` | N/A |
| **Missing Metric Values** | None in core keys | 0 missing (temp/wind/precip) | 0 missing in observed rows | 0 missing |
| **Valid Zeros vs. Nulls** | Distinguishable (`injuries_total == 0`) | Distinguishable (`precipitation_mm == 0.0`) | Valid non-zero readings | Valid distances |

---

## 2. Observational Independence vs. Joined Crash Cardinality

> [!IMPORTANT]
> **Cardinality Guardrail:**  
> Joining daily environmental aggregates across 50,000 crash records creates **many-to-one temporal relationships**. Repeated daily values mapped to multiple crashes **must never be reported or treated as 50,000 independent environmental observations**.

### Detailed Join Mapping Statistics:
- **NOAA Weather to Crashes:**
  - **Independent Observations:** **152 daily measurements**
  - **Crashes Receiving Joined Weather:** **48,599 crash records (97.20%)**
  - **Unmatched Crash Records:** **1,401 crash records (2.80%)**
  - **Root Cause of Unmatched:** The NOAA historical archive ends on `2026-10-03`, while crashes extend through `2026-10-09`.
  - **Missing Value Handling:** Missing records in crashes (`2026-10-04` through `2026-10-09`) are represented as explicit `NaN` (nulls) and are strictly separated from valid dry-weather readings (`precipitation_mm = 0.0`).

- **OpenAQ PM2.5 to Crashes:**
  - **Independent Observations:** **153 daily measurements**
  - **Crashes Receiving Joined PM2.5:** **48,492 crash records (96.98%)**
  - **Unmatched Crash Records:** **1,508 crash records (3.02%)**
  - **Root Cause of Unmatched:** Five specific sensor outage dates (`2026-08-14`, `2026-08-15`, `2026-08-16`, `2026-08-17`, and `2026-08-19`).
  - **Missing Value Handling:** Left un-imputed (`NaN`), avoiding artificial sensor value hallucination.

- **Joint Environmental Coverage:**
  - Crashes with **both** Weather and PM2.5: **47,091 records (94.18%)**
  - Crashes lacking **both** sources: **0 records (0.00%)**

---

## 3. Temporal Join Integrity & Target Leakage Prevention

1. **Calendar Date Normalization:**  
   Crash timestamps in Chicago police reports (`CRASH_DATE`) are formatted in Central Time (US/Central). Both NOAA and OpenAQ daily aggregates represent calendar dates (`YYYY-MM-DD`). Joining on `crash_date.dt.strftime('%Y-%m-%d') == secondary.date` guarantees:
   - Zero future data leakage: measurements represent conditions on or prior to the calendar day of collision.
   - Absence of intra-day temporal mismatch: daily totals (e.g. daily precipitation, max/min temperature) reflect the full 24-hour meteorological window.

2. **Deduplication Safeguards:**  
   The right tables (`weather` and `pm25`) are deduplicated on `date` prior to the join. This enforces strict many-to-one cardinality and **prevents accidental Cartesian product row multiplication** (`rows_before == rows_after == 50,000`).

---

## 4. Sensor Coverage & Spatial Limitations

### NOAA Midway Airport Weather (`USW00014819`)
- **Coordinates:** `41.786° N, -87.752° W` (Southwest side of Chicago).
- **Spatial Coverage Limitation:** A single airport weather station cannot capture micro-climatic gradients across Chicago's 234 square miles:
  - Lake-effect rain bands and lake-breeze fronts frequently cool or dampen the Lakefront (Near North, Loop, Hyde Park) while Midway remains dry.
  - Flash thunderstorm downpours on the Far North Side (Rogers Park, Edgewater) are unobserved at Midway.
  - The joined daily data represents regional contextual weather, not hyper-local street pavement moisture at the second of impact.

### OpenAQ PM2.5 Sensor
- **Spatial Coverage Limitation:** Ambient particulate matter (PM2.5) concentrations fluctuate significantly based on urban topography:
  - Street canyons with high-rise buildings trap diesel exhaust.
  - Industrial corridors (e.g. Lower West Side, Little Village) experience localized particulate spikes compared to residential parks.
  - A single city-level daily PM2.5 reading provides macro-level atmospheric context, not precise respiratory or visibility exposure at individual collision sites.

---

## 5. Controlled Experimental Finding on Predictive Utility

> [!CAUTION]
> **Scientific Finding on Prediction:**  
> UrbanPulse experiments (see `experiments/agent_vs_conventional/` and `models/` Random Forest evaluations) show that **macro environmental features (daily rainfall, temperature, PM2.5) do not yield statistically significant gains in retrospective injury severity prediction**.
>
> Retrospective severity is overwhelmingly governed by **crash collision kinematics**:
> 1. `FIRST_CRASH_TYPE` (Pedestrian, Pedalcyclist, Parked Motor Vehicle, Angle)
> 2. `POSTED_SPEED_LIMIT` and impact velocity
> 3. `CRASH_HOUR` and lighting conditions
>
> Claims that environmental cross-domain integration improves retrospective injury severity prediction must **NOT** be made without a controlled ablation baseline demonstrating positive incremental F1 and ROC-AUC.

---

## 6. Data Source Availability & Baseline Preservation

- **Baseline Preservation:** Current datasets in `data/raw/` and `data/processed/` are preserved as immutable, reproducible benchmarks.
- **API Investigation:** NOAA CDO and OpenAQ API v2 limits require API tokens and frequently have historical latency. Any future updates must be staged into `data/interim/` with cryptographic SHA-256 fingerprinting before updating production models.
