# UrbanPulse — Model Evaluation Summary

## Experimental scope

This experiment classifies injury occurrence among already-recorded
crashes. It does not predict whether a crash will occur.

## Highest observed test F1

- Feature group: Expanded crash + OSM
- Model: Random Forest
- Test F1: 0.4971
- Test accuracy: 0.8146
- Test precision: 0.5014
- Test recall: 0.4929
- Test ROC-AUC: 0.7868
- Test average precision: 0.5328
- Selected threshold: 0.59
- Validation F1: 0.5010

This identifies the highest test F1 in the supplied comparison table.
It is descriptive; model selection should be based on validation results.

## Experimental details

- Experiments: 15
- Feature groups: 5
- Models: 3
- Fit records: 31535
- Validation records: 7884
- Test records: 9855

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
