# UrbanPulse — SHAP Explainability

## Model
Reproduced Random Forest for the Expanded crash + OSM feature group.

## Evaluation
- Validation F1: 0.4789
- Selected validation threshold: 0.47
- Test F1: 0.4547
- Test ROC-AUC: 0.7606
- Test average precision: 0.4967

## SHAP procedure
Tree SHAP explains the fitted Random Forest using 20 held-out test records.
The plots use transformed features after imputation and one-hot encoding.
Mean absolute SHAP measures contribution magnitude, not causality.

## Limitations
- This is a reproduced model, not the original saved estimator.
- Verify feature definitions and hyperparameters against the original experiment.
- The target is injury occurrence among recorded crashes, not crash occurrence.
- Crash-circumstance features are observed after a crash and cannot support advance prediction.
- SHAP associations do not establish causal effects.
- The study period is short and broader generalization has not been established.
