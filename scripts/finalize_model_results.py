
from pathlib import Path
import pandas as pd
import matplotlib.pyplot as plt

ROOT = Path(__file__).resolve().parents[1]
RESULTS = ROOT / "experiments/evaluation/urbanpulse_unified_model_comparison.csv"
OUT = ROOT / "reports"
OUT.mkdir(parents=True, exist_ok=True)

if not RESULTS.exists():
    raise FileNotFoundError(f"Comparison CSV not found: {RESULTS}")

df = pd.read_csv(RESULTS)

# Match the actual columns in the existing comparison file.
required = [
    "feature_group", "model", "n_features",
    "fit_records", "validation_records", "test_records",
    "selected_threshold", "validation_f1",
    "test_accuracy", "test_precision", "test_recall",
    "test_f1", "test_roc_auc", "test_average_precision",
]

missing = [col for col in required if col not in df.columns]
if missing:
    raise ValueError(f"Missing columns: {missing}")

metric_cols = [
    "test_accuracy", "test_precision", "test_recall",
    "test_f1", "test_roc_auc", "test_average_precision",
    "validation_f1", "selected_threshold",
]

for col in metric_cols:
    df[col] = pd.to_numeric(df[col], errors="coerce")

if df[metric_cols].isna().any().any():
    raise ValueError("Metrics contain missing or non-numeric values.")

# Preserve the actual column names.
df.to_csv(OUT / "final_model_comparison.csv", index=False)

# Descriptive result: highest F1 in the supplied test table.
best = df.loc[df["test_f1"].idxmax()]

print("=" * 65)
print("URBANPULSE — MODEL EVALUATION RESULTS")
print("=" * 65)
print("Experiments:", len(df))
print("Feature groups:", df["feature_group"].nunique())
print("Models:", df["model"].nunique())
print("\nHighest observed test F1:")
print("Feature group:", best["feature_group"])
print("Model:", best["model"])
print(f"Test F1: {best['test_f1']:.4f}")
print(f"Test ROC-AUC: {best['test_roc_auc']:.4f}")
print(f"Test Average Precision: {best['test_average_precision']:.4f}")
print(f"Selected threshold: {best['selected_threshold']:.2f}")
print(f"Validation F1: {best['validation_f1']:.4f}")

# Plot 1: Test F1 comparison.
f1_pivot = df.pivot(
    index="feature_group", columns="model", values="test_f1"
)
ax = f1_pivot.plot(kind="bar", figsize=(12, 6))
ax.set_title("UrbanPulse — Test F1 by Feature Group and Model")
ax.set_ylabel("Test F1")
ax.set_xlabel("Feature group")
ax.set_ylim(0, 1)
plt.xticks(rotation=25, ha="right")
plt.tight_layout()
plt.savefig(OUT / "model_comparison_f1.png", dpi=200)
plt.close()

# Plot 2: Test ROC-AUC comparison.
auc_pivot = df.pivot(
    index="feature_group", columns="model", values="test_roc_auc"
)
ax = auc_pivot.plot(kind="bar", figsize=(12, 6))
ax.set_title("UrbanPulse — Test ROC-AUC by Feature Group and Model")
ax.set_ylabel("ROC-AUC")
ax.set_xlabel("Feature group")
ax.set_ylim(0, 1)
plt.xticks(rotation=25, ha="right")
plt.tight_layout()
plt.savefig(OUT / "model_comparison_roc_auc.png", dpi=200)
plt.close()

# Plot 3: Precision-recall trade-off.
fig, ax = plt.subplots(figsize=(8, 6))
for model, group in df.groupby("model"):
    ax.scatter(
        group["test_recall"],
        group["test_precision"],
        label=model,
        alpha=0.8,
    )
ax.set_title("UrbanPulse — Test Precision vs Recall")
ax.set_xlabel("Test recall")
ax.set_ylabel("Test precision")
ax.set_xlim(0, 1)
ax.set_ylim(0, 1)
ax.legend()
fig.tight_layout()
fig.savefig(OUT / "model_precision_recall.png", dpi=200)
plt.close(fig)

# Save a concise evaluation report.
report = f"""# UrbanPulse — Model Evaluation Summary

## Experimental scope

This experiment classifies injury occurrence among already-recorded
crashes. It does not predict whether a crash will occur.

## Highest observed test F1

- Feature group: {best['feature_group']}
- Model: {best['model']}
- Test F1: {best['test_f1']:.4f}
- Test accuracy: {best['test_accuracy']:.4f}
- Test precision: {best['test_precision']:.4f}
- Test recall: {best['test_recall']:.4f}
- Test ROC-AUC: {best['test_roc_auc']:.4f}
- Test average precision: {best['test_average_precision']:.4f}
- Selected threshold: {best['selected_threshold']:.2f}
- Validation F1: {best['validation_f1']:.4f}

This identifies the highest test F1 in the supplied comparison table.
It is descriptive; model selection should be based on validation results.

## Experimental details

- Experiments: {len(df)}
- Feature groups: {df['feature_group'].nunique()}
- Models: {df['model'].nunique()}
- Fit records: {df['fit_records'].iloc[0]}
- Validation records: {df['validation_records'].iloc[0]}
- Test records: {df['test_records'].iloc[0]}

## Limitations and required interpretation

1. Confirm predictor columns exclude injury outcomes and derived labels.
2. Daily weather and PM2.5 values may include post-crash measurements.
3. Crash circumstances are not necessarily available before a crash.
4. OSM lane and speed-limit fields have substantial missingness.
5. The study period is short and does not establish broad generalization.
6. Do not interpret retrospective injury classification as advance crash
   prediction or causal evidence.

## Generated artifacts

- final_model_comparison.csv
- model_comparison_f1.png
- model_comparison_roc_auc.png
- model_precision_recall.png
- final_model_evaluation.md
"""

(OUT / "final_model_evaluation.md").write_text(
    report, encoding="utf-8"
)

print("\nGenerated files:")
for filename in [
    "final_model_comparison.csv",
    "model_comparison_f1.png",
    "model_comparison_roc_auc.png",
    "model_precision_recall.png",
    "final_model_evaluation.md",
]:
    print(" -", OUT / filename)

print("\nResults package completed successfully.")
