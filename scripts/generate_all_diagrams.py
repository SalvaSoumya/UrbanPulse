import matplotlib.pyplot as plt
import matplotlib.patches as patches
from pathlib import Path

out_dir = Path('docs/diagrams')
out_dir.mkdir(parents=True, exist_ok=True)

def create_box(ax, xy, w, h, title, items, fc='#EBF5FB', ec='#2980B9', tc='#1B4F72', item_fs=7.5):
    rect = patches.FancyBboxPatch(xy, w, h, boxstyle='round,pad=0.08', fc=fc, ec=ec, lw=1.2)
    ax.add_patch(rect)
    cx = xy[0] + w/2
    ax.text(cx, xy[1] + h - 0.25, title, ha='center', va='center', fontweight='bold', fontsize=8.5, color=tc)
    for i, itm in enumerate(items):
        ax.text(cx, xy[1] + h - 0.55 - i*0.25, itm, ha='center', va='center', fontsize=item_fs, color='#2C3E50')

# 2. End-to-End Data Flow
fig, ax = plt.subplots(figsize=(10, 4.5), dpi=300)
ax.set_xlim(0, 10)
ax.set_ylim(0, 4.5)
ax.axis('off')

create_box(ax, (0.3, 1.0), 1.6, 2.5, '1. Multi-Modal Ingestion', ['Raw Chicago Crashes', 'OSM Road GraphML', 'NOAA Weather Mid.', 'EPA PM2.5 Hourly', 'SHA-256 Hashing'], '#FEF9E7', '#F39C12', '#7D6608')
create_box(ax, (2.3, 1.0), 1.6, 2.5, '2. Spatial-Temporal Join', ['KD-Tree Coordinate Join', 'Dist threshold < 50m', 'Hourly Weather Merge', 'Daily PM2.5 Match', '97% Success Rate'], '#E8F8F5', '#16A085', '#0E6251')
create_box(ax, (4.3, 1.0), 1.6, 2.5, '3. Feature Engineering', ['11 Core Features', 'Median/Mode Imputation', 'OneHot Categoricals', 'StandardScaler Numerics', 'No Future-Leakage'], '#EBF5FB', '#2980B9', '#1B4F72')
create_box(ax, (6.3, 1.0), 1.6, 2.5, '4. Model Inference', ['Random Forest Pipeline', 'Balanced Class Weights', 'Calibrated Cutoff (0.47/0.59)', 'TreeSHAP Explainer', 'Parquet Storage'], '#F4ECF7', '#8E44AD', '#512E5F')
create_box(ax, (8.3, 1.0), 1.4, 2.5, '5. Intelligence Delivery', ['Prediction Lab UI', 'SHAP Waterfall', 'Leaflet Heatmaps', 'Scenarios Engine', 'Grounded Chatbot'], '#FDEDEC', '#E74C3C', '#78281F')

for x in [1.9, 3.9, 5.9, 7.9]:
    ax.annotate('', xy=(x+0.4, 2.25), xytext=(x, 2.25), arrowprops=dict(arrowstyle='->', color='#34495E', lw=1.5))

plt.title('UrbanPulse — End-to-End Data Flow Architecture', fontsize=11, fontweight='bold', pad=10)
plt.tight_layout()
plt.savefig('docs/diagrams/data_flow_end_to_end.png', bbox_inches='tight')
plt.close()

# 3. Data Integration Pipeline
fig, ax = plt.subplots(figsize=(10, 5), dpi=300)
ax.set_xlim(0, 10)
ax.set_ylim(0, 5)
ax.axis('off')

create_box(ax, (0.5, 3.2), 2.2, 1.4, 'Crash Records (CSV)', ['50,000 raw events', 'Lat/Lon Coordinates', 'Target: injuries_total > 0'], '#FEF9E7', '#F39C12', '#7D6608')
create_box(ax, (0.5, 1.6), 2.2, 1.4, 'OSM Road Network', ['chicago_road_network.graphml', 'Speed limits, Lanes', 'Highway classification'], '#FEF9E7', '#F39C12', '#7D6608')
create_box(ax, (0.5, 0.1), 2.2, 1.4, 'Weather & Air Quality', ['NOAA Midway Temp/Precip', 'EPA PM2.5 Daily Index'], '#FEF9E7', '#F39C12', '#7D6608')

create_box(ax, (3.8, 1.5), 2.6, 2.2, 'Spatial & Temporal Merging', ['KD-Tree Spatial Matching (<50m)', 'Drops 615 invalid coordinates', '49,385 records successfully joined', 'Hourly timestamp synchronization', 'Missingness flags generated'], '#E8F8F5', '#16A085', '#0E6251')

create_box(ax, (7.5, 1.5), 2.1, 2.2, 'Integrated Dataset', ['49,274 clean records', '33 engineered columns', 'Saved as Parquet / CSV', 'Full SHA-256 Manifest', 'Provenance Lineage Log'], '#EBF5FB', '#2980B9', '#1B4F72')

ax.annotate('', xy=(3.8, 3.0), xytext=(2.7, 3.9), arrowprops=dict(arrowstyle='->', color='#2C3E50', lw=1.2))
ax.annotate('', xy=(3.8, 2.6), xytext=(2.7, 2.3), arrowprops=dict(arrowstyle='->', color='#2C3E50', lw=1.2))
ax.annotate('', xy=(3.8, 2.2), xytext=(2.7, 0.8), arrowprops=dict(arrowstyle='->', color='#2C3E50', lw=1.2))
ax.annotate('', xy=(7.5, 2.6), xytext=(6.4, 2.6), arrowprops=dict(arrowstyle='->', color='#2C3E50', lw=1.5))

plt.title('UrbanPulse — Data Integration & Schema Alignment Pipeline', fontsize=11, fontweight='bold', pad=10)
plt.tight_layout()
plt.savefig('docs/diagrams/data_integration_pipeline.png', bbox_inches='tight')
plt.close()

# 4. Model Training Pipeline
fig, ax = plt.subplots(figsize=(10, 5), dpi=300)
ax.set_xlim(0, 10)
ax.set_ylim(0, 5)
ax.axis('off')

create_box(ax, (0.4, 2.8), 2.0, 1.8, 'Chronological Split', ['49,274 Total Records', 'Train: 31,535 (to Aug 13)', 'Val: 7,884 (Aug 13 - Sep 7)', 'Test: 9,855 (Sep 7 - Oct 9)'], '#E8F8F5', '#16A085', '#0E6251')
create_box(ax, (2.8, 2.8), 2.2, 1.8, 'Feature Pipeline', ['ColumnTransformer', 'Categorical: SimpleImputer + OHE', 'Numeric: Imputer + StandardScaler', '11 Features -> 80 Encoded'], '#EBF5FB', '#2980B9', '#1B4F72')
create_box(ax, (5.4, 2.8), 2.0, 1.8, 'Model Training', ['RandomForestClassifier', 'n_estimators=200', 'class_weight=balanced', 'Random State = 42'], '#F4ECF7', '#8E44AD', '#512E5F')
create_box(ax, (7.8, 2.8), 1.9, 1.8, 'Threshold Tuning', ['Evaluate on Validation Set', 'Optimize F1-score', 'Optimal Cutoff: 0.47 / 0.59', 'Prevents Naive Majority Bias'], '#FEF9E7', '#F39C12', '#7D6608')

create_box(ax, (2.5, 0.4), 5.0, 1.8, 'Out-of-Sample Test Evaluation & Serialization', ['Test Set: 9,855 Crashes (Unseen Temporal Holdout)', 'Test F1: 0.4971 | ROC-AUC: 0.7868 | Precision: 0.5014 | Recall: 0.4929', 'Saved to models/urbanpulse_rf_expanded_crash_osm.joblib (dict artifact)'], '#FDEDEC', '#E74C3C', '#78281F')

ax.annotate('', xy=(2.8, 3.7), xytext=(2.4, 3.7), arrowprops=dict(arrowstyle='->', color='#2C3E50', lw=1.2))
ax.annotate('', xy=(5.4, 3.7), xytext=(5.0, 3.7), arrowprops=dict(arrowstyle='->', color='#2C3E50', lw=1.2))
ax.annotate('', xy=(7.8, 3.7), xytext=(7.4, 3.7), arrowprops=dict(arrowstyle='->', color='#2C3E50', lw=1.2))
ax.annotate('', xy=(5.0, 2.2), xytext=(8.8, 2.8), arrowprops=dict(arrowstyle='->', color='#2C3E50', lw=1.2))

plt.title('UrbanPulse — Retrospective ML Training, Validation & Evaluation Pipeline', fontsize=11, fontweight='bold', pad=10)
plt.tight_layout()
plt.savefig('docs/diagrams/model_training_pipeline.png', bbox_inches='tight')
plt.close()

# 5. SHAP Explainability Workflow
fig, ax = plt.subplots(figsize=(10, 4.5), dpi=300)
ax.set_xlim(0, 10)
ax.set_ylim(0, 4.5)
ax.axis('off')

create_box(ax, (0.5, 1.2), 2.0, 2.4, '1. Model & Reference Data', ['Loaded RF Pipeline', 'Background Sample: N=100', 'Training feature distribution', 'Target: Probability of Injury'], '#EBF5FB', '#2980B9', '#1B4F72')
create_box(ax, (3.0, 1.2), 2.2, 2.4, '2. TreeSHAP Computation', ['shap.TreeExplainer', 'Additive feature attributions', 'Exact Shapley value calculation', 'Separates Baseline vs Impact'], '#F4ECF7', '#8E44AD', '#512E5F')
create_box(ax, (5.7, 2.4), 3.8, 1.6, '3A. Global Importance', ['Mean absolute SHAP across test set', 'Ranked factors: Parked vehicle, Hour, Cyclist/Ped'], '#FEF9E7', '#F39C12', '#7D6608')
create_box(ax, (5.7, 0.4), 3.8, 1.6, '3B. Local Real-Time Attributions', ['Interactive UI Waterfall chart per crash instance', 'Visualizes risk-elevating (+) vs risk-reducing (-) factors'], '#E8F8F5', '#16A085', '#0E6251')

ax.annotate('', xy=(3.0, 2.4), xytext=(2.5, 2.4), arrowprops=dict(arrowstyle='->', color='#2C3E50', lw=1.5))
ax.annotate('', xy=(5.7, 3.2), xytext=(5.2, 2.6), arrowprops=dict(arrowstyle='->', color='#2C3E50', lw=1.2))
ax.annotate('', xy=(5.7, 1.2), xytext=(5.2, 2.2), arrowprops=dict(arrowstyle='->', color='#2C3E50', lw=1.2))

plt.title('UrbanPulse — SHAP Explainability Architecture', fontsize=11, fontweight='bold', pad=10)
plt.tight_layout()
plt.savefig('docs/diagrams/shap_explainability_workflow.png', bbox_inches='tight')
plt.close()

# 6. Assistant Workflow
fig, ax = plt.subplots(figsize=(10, 4.5), dpi=300)
ax.set_xlim(0, 10)
ax.set_ylim(0, 4.5)
ax.axis('off')

create_box(ax, (0.4, 1.2), 1.8, 2.4, '1. User Query', ['Natural Language Prompt', 'Prediction queries', 'Alert investigations', 'System health checks'], '#EBF5FB', '#2980B9', '#1B4F72')
create_box(ax, (2.6, 1.2), 2.2, 2.4, '2. LangGraph Coordinator', ['Intent Classification', 'Service Routing', 'Provenance, Alerts, Spatial', 'Context Retrieval Assembly'], '#E8F8F5', '#16A085', '#0E6251')
create_box(ax, (5.2, 1.2), 2.2, 2.4, '3. Local Ollama LLM', ['qwen2.5:latest (7B)', 'HTTP :11434 Connection', 'Preloaded keep_alive: 60m', 'Strict Grounded Prompting'], '#F4ECF7', '#8E44AD', '#512E5F')
create_box(ax, (7.8, 1.2), 1.8, 2.4, '4. Guarded Response', ['Verified Domain Answer', 'Data Source Attribution', 'Deterministic Fallback', 'No Unchecked Hallucination'], '#FDEDEC', '#E74C3C', '#78281F')

ax.annotate('', xy=(2.6, 2.4), xytext=(2.2, 2.4), arrowprops=dict(arrowstyle='->', color='#2C3E50', lw=1.5))
ax.annotate('', xy=(5.2, 2.4), xytext=(4.8, 2.4), arrowprops=dict(arrowstyle='->', color='#2C3E50', lw=1.5))
ax.annotate('', xy=(7.8, 2.4), xytext=(7.4, 2.4), arrowprops=dict(arrowstyle='->', color='#2C3E50', lw=1.5))

plt.title('UrbanPulse — Grounded Conversational Assistant Workflow', fontsize=11, fontweight='bold', pad=10)
plt.tight_layout()
plt.savefig('docs/diagrams/assistant_workflow.png', bbox_inches='tight')
plt.close()

# 7. Provenance & Validation Workflow
fig, ax = plt.subplots(figsize=(10, 4.5), dpi=300)
ax.set_xlim(0, 10)
ax.set_ylim(0, 4.5)
ax.axis('off')

create_box(ax, (0.4, 1.2), 1.8, 2.4, '1. Raw Data Input', ['Chicago Crashes CSV', 'OSM Road Network', 'Midway Weather Data', 'EPA PM2.5 Data'], '#FEF9E7', '#F39C12', '#7D6608')
create_box(ax, (2.6, 1.2), 2.2, 2.4, '2. Byte-Level Hashing', ['SHA-256 Cryptographic Hash', 'File Size & Path Registry', 'Row & Column Auditing', 'Missing Value Profiling'], '#E8F8F5', '#16A085', '#0E6251')
create_box(ax, (5.2, 1.2), 2.2, 2.4, '3. Lineage Graph & DAG', ['Dependency Edge Tracking', 'Transform Manifest Records', 'Audit Trail Persistence', 'Health Status Handler'], '#EBF5FB', '#2980B9', '#1B4F72')
create_box(ax, (7.8, 1.2), 1.8, 2.4, '4. Verification Console', ['UI Provenance Table', 'Live Service Status', 'Re-Verify On Demand', 'Reproducibility Guarantee'], '#FDEDEC', '#E74C3C', '#78281F')

ax.annotate('', xy=(2.6, 2.4), xytext=(2.2, 2.4), arrowprops=dict(arrowstyle='->', color='#2C3E50', lw=1.5))
ax.annotate('', xy=(5.2, 2.4), xytext=(4.8, 2.4), arrowprops=dict(arrowstyle='->', color='#2C3E50', lw=1.5))
ax.annotate('', xy=(7.8, 2.4), xytext=(7.4, 2.4), arrowprops=dict(arrowstyle='->', color='#2C3E50', lw=1.5))

plt.title('UrbanPulse — Provenance, Lineage & System Health Audit Workflow', fontsize=11, fontweight='bold', pad=10)
plt.tight_layout()
plt.savefig('docs/diagrams/provenance_workflow.png', bbox_inches='tight')
plt.close()

print('Successfully generated all technical diagrams!')
