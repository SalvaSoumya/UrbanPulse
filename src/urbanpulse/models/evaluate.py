
from pathlib import Path

import pandas as pd

from sklearn.dummy import DummyClassifier
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    average_precision_score,
    roc_auc_score,
)
from sklearn.model_selection import train_test_split


PROJECT_ROOT = Path(__file__).resolve().parents[3]

DATA_FILE = (
    PROJECT_ROOT
    / "data"
    / "raw"
    / "chicago_crashes"
    / "chicago_crashes_sample.csv"
)


def main():
    df = pd.read_csv(DATA_FILE)
    df["crash_date"] = pd.to_datetime(
        df["crash_date"], errors="coerce"
    )
    df["injuries_total"] = pd.to_numeric(
        df["injuries_total"], errors="coerce"
    )
    df = df.dropna(
        subset=["crash_date", "injuries_total"]
    ).sort_values("crash_date")

    y = (df["injuries_total"] > 0).astype(int)

    # Use the same chronological boundary as the first experiment.
    split = int(len(df) * 0.80)
    y_train = y.iloc[:split]
    y_test = y.iloc[split:]

    dummy = DummyClassifier(strategy="most_frequent")
    dummy.fit(
        pd.DataFrame({"constant": [0] * len(y_train)}),
        y_train,
    )

    X_test = pd.DataFrame({"constant": [0] * len(y_test)})
    predictions = dummy.predict(X_test)

    print("\n========== MAJORITY-CLASS BASELINE ==========")
    print(f"Test records: {len(y_test)}")
    print(f"Test positive rate: {y_test.mean():.4f}")
    print(f"Accuracy: {accuracy_score(y_test, predictions):.4f}")
    print(
        "Injury precision:",
        f"{precision_score(y_test, predictions, zero_division=0):.4f}",
    )
    print(
        "Injury recall:",
        f"{recall_score(y_test, predictions, zero_division=0):.4f}",
    )
    print(
        "Injury F1:",
        f"{f1_score(y_test, predictions, zero_division=0):.4f}",
    )
    print(
        "PR-AUC:",
        f"{average_precision_score(y_test, [0.0] * len(y_test)):.4f}",
    )
    print(
        "ROC-AUC: undefined for constant scores"
    )


if __name__ == "__main__":
    main()
