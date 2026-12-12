# UrbanPulse: Defensible Research Contributions, Limitations, and Threats to Validity

**Audit Date:** October 24, 2026  
**Document ID:** `LIMITATIONS_AND_RESEARCH_CONTRIBUTIONS.md`  
**Target Path:** `reports/ieee_audit/LIMITATIONS_AND_RESEARCH_CONTRIBUTIONS.md`  
**Focus:** Scientific positioning, empirical claims vs. engineering integration, threats to validity, and ethical constraints.

---

## 1. Formulation of Defensible Research Questions & Hypotheses

An IEEE research paper requires clear, testable research questions (RQs) that map directly to empirical data rather than aspirational claims:

- **RQ1 (Data Fusion & Road Network Topology):** Does enriching municipal traffic collision records with topological roadway features from OpenStreetMap (functional highway type, one-way classification) yield measurable improvements in retrospective crash-severity (injury) prediction over crash-only baseline models?
  - *Empirical Hypothesis $H_1$:* Incorporating road network classification improves decision-threshold calibrated $F_1$ performance on holdout incidents.
  - *Verdict:* **Supported** ($\Delta F_1 = +0.0147$, 95% CI $[+0.0054, +0.0239]$, $p = 0.0010$). Global ranking separation ($\Delta\text{ROC-AUC} = +0.0007$, $p = 0.5820$) was not statistically significant.
- **RQ2 (Macro-Environmental Resolution):** Does joining daily citywide meteorological and ambient air quality measurements from single-station monitors enhance injury risk prediction?
  - *Empirical Hypothesis $H_2$:* Macro-environmental features provide significant predictive signal for injury risk.
  - *Verdict:* **Rejected / Null Finding Confirmed** ($\Delta F_1 = -0.0012$, 95% CI $[-0.0111, +0.0084]$, interval spans zero). Macro-level daily weather lacks neighborhood microclimate spatial variance.
- **RQ3 (Agent-Assisted Integration Reliability):** Can a local agentic LLM architecture prevent data pipeline corruption (schema aliasing mismatches and cardinality inflation) while providing factually grounded explanations without cloud-dependent privacy leakage?
  - *Empirical Hypothesis $H_3$:* An agentic LLM with deterministic tool-grounding outperforms conventional exact-match data integration scripts while maintaining a zero-hallucination factual invariant.
  - *Verdict:* **Supported** (Schema mapping accuracy improved from 40.7% to 74.1%; cardinality guard prevented 16,286 unintended duplicate rows; live LLM queries maintained 100% citation grounding).

---

## 2. Core Defensible Scientific & Technical Contributions

To withstand rigorous peer review, contributions must be categorized accurately:

### 2.1. Methodological & Empirical Contributions (Scientific Novelty)
1. **Ablation-Grounded Evaluation of Cross-Domain Urban Features:** Provides a controlled, 15-model benchmark isolating the marginal contributions of crash attributes, road topology, and macro-environmental signals using identical chronological splits ($N=9,855$).
2. **Transparent Documentation of Environmental Null Effects:** Demonstrates empirically that macro-level meteorological and PM2.5 daily aggregates from isolated stations fail to improve crash-level severity classification. This provides a crucial cautionary benchmark against superficial multi-modal data fusion in urban computing.
3. **Calibrated Threshold Optimization for Imbalanced Incident Classification:** Establishes the necessity of post-training decision threshold tuning ($\theta = 0.59$ / $\theta = 0.47$) on validation splits, demonstrating substantial $F_1$ gains over naive 0.50 cutoffs under an 18.14% positive injury prevalence.

### 2.2. Architectural & Systems Contributions (Engineering Excellence)
1. **Tool-Grounded Local Agent Architecture:** Demonstrates a private, local-first conversational urban intelligence interface using LangGraph and Ollama (`qwen2.5:latest`), achieving verified factual responses in ~8–11 seconds without transmitting sensitive municipal data to commercial cloud APIs.
2. **Pre-Deduplication Cardinality Guards:** Implements an automated data-fusion guard that eliminates row multiplication incidents during multi-modal joins, preserving record counts and baseline risk prevalence.
3. **End-to-End Provenance & Traceability Framework:** Pairs model predictions and conversational answers with immutable SHA-256 dataset manifests, source citation cards, and visual execution badges, eliminating the black-box nature of urban decision-support systems.

---

## 3. Comprehensive Limitations & Threats to Validity

A rigorous academic paper must transparently disclose all limitations:

### 3.1. Internal Threats to Validity
1. **Conditioning on Crash Occurrence (Retrospective Bias):**
   - The primary classifier models $P(\text{injury} \mid \text{crash occurred})$. It cannot and must not be used to assess the unconditional probability of a crash happening on a road segment.
2. **Omitted Variable Bias (Exposure & Traffic Volume):**
   - The dataset lacks Vehicle Miles Traveled (VMT), average daily traffic (ADT), and pedestrian foot-traffic sensor counts. Consequently, arterial roads exhibit higher crash counts partly due to higher exposure rather than solely structural hazards.
3. **Correlation vs. Causation:**
   - SHAP attributions reflect statistical associations in municipal reporting practices, not causal mechanisms. For instance, high speed limits correlate with higher injury severity, but lower speed limits also co-occur with congested urban centers with lower vehicle speeds.

### 3.2. External & Ecological Threats to Validity
1. **Spatial Macro-Resolution (Pseudo-Replication):**
   - Weather data originates from a single airport station (Midway Airport), and PM2.5 originates from a single urban monitor. These features cannot capture localized microclimate variations (e.g., localized rain squalls, urban heat islands, street-canyon particulate spikes).
2. **Temporal Window & Seasonality:**
   - The dataset spans May 5 to October 9, 2026 (~5 months). It represents late spring, summer, and early autumn. Severe winter weather conditions (freezing rain, snow accumulation, black ice) are not captured. Model performance cannot be assumed to generalize across winter months without retraining.
3. **Municipal Generalizability:**
   - The framework was evaluated solely on City of Chicago data. Differences in roadway geometry, police incident reporting thresholds, and climate restrict direct transferability to other cities without local domain adaptation.

### 3.3. Systems & Computational Limitations
1. **Local LLM Latency & Hardware Dependency:**
   - On consumer hardware (CPU or mid-tier mobile GPU), Ollama generation latency ranges from 8 to 18 seconds. While acceptable for exploratory decision-support, it is unsuitable for real-time dispatch operations.
2. **Deterministic Fallback Reliance:**
   - Under heavy local CPU load or memory contention, queries exceeding 45 seconds fall back to rule-based templates. While preserving factuality, conversational nuance is temporarily suspended.

---

## 4. Ethical, Societal, and Responsible Deployment Considerations

1. **Algorithmic Fairness in Urban Safety Allocation:**
   - High-incident corridors are often located in socio-economically disadvantaged neighborhoods. Municipal authorities must not use predictive risk models to justify disinvestment or punitive policing in these areas, but rather prioritize traffic-calming infrastructure investments (protected bike lanes, pedestrian islands, speed mitigation).
2. **Data Privacy & Surveillance Concerns:**
   - UrbanPulse utilizes aggregated public crash records. It does not ingest Automated License Plate Reader (ALPR) feeds, facial recognition data, or personal identification records (PII). All local LLM inference occurs strictly offline, preventing user query surveillance.
3. **Human-in-the-Loop Governance:**
   - The framework is designed strictly as a **decision-support tool** for urban planners, transportation engineers, and researchers. It must never automate regulatory interventions or emergency dispatch decisions without qualified human expert review.
