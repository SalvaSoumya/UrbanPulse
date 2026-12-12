
from pathlib import Path

import pandas as pd

from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    average_precision_score,
    classification_report,
    confusion_matrix,
    f1_score,
    roc_auc_score,
)
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler


PROJECT_ROOT = Path(__file__).resolve().parents[3]

DATA_FILE = (
    PROJECT_ROOT
    / "data"
    / "processed"
    / "chicago_crashes_with_weather.csv"
)

RESULT_FILE = (
    PROJECT_ROOT
    / "experiments"
    / "evaluation"
    / "crash_vs_weather_model_metrics.csv"
)

CATEGORICAL_FEATURES = [
    "weather_condition",
    "lighting_condition",
    "first_crash_type",
    "trafficway_type",
]

NUMERICAL_FEATURES = ["posted_speed_limit"]

WEATHER_FEATURES = [
    "precipitation_mm",
    "temperature_max_c",
    "temperature_min_c",
    "average_wind_speed_m_s",
]


def build_model(numerical_features, categorical_features):
    numeric_pipeline = Pipeline([
        ("imputer", SimpleImputer(strategy="median")),
        ("scaler", StandardScaler()),
    ])

    categorical_pipeline = Pipeline([
        ("imputer", SimpleImputer(strategy="most_frequent")),
        ("encoder", OneHotEncoder(handle_unknown="ignore")),
    ])

    preprocessing = ColumnTransformer([
        ("numeric", numeric_pipeline, numerical_features),
        ("categorical", categorical_pipeline, categorical_features),
    ])

    return Pipeline([
        ("preprocessing", preprocessing),
        ("classifier", LogisticRegression(
            max_iter=1000,
            class_weight="balanced",
            random_state=42,
        )),
    ])


def evaluate_model(name, model, X_train, y_train, X_test, y_test):
    model.fit(X_train, y_train)

    predictions = model.predict(X_test)
    probabilities = model.predict_proba(X_test)[:, 1]

    return {
        "model": name,
        "train_records": len(X_train),
        "test_records": len(X_test),
        "test_injury_rate": round(float(y_test.mean()), 4),
        "accuracy": accuracy_score(y_test, predictions),
        "f1": f1_score(y_test, predictions, zero_division=0),
        "roc_auc": roc_auc_score(y_test, probabilities),
        "pr_auc": average_precision_score(y_test, probabilities),
    }, predictions


def main():
    df = pd.read_csv(DATA_FILE)

    df["crash_date"] = pd.to_datetime(
        df["crash_date"], errors="coerce"
    )
    df["injuries_total"] = pd.to_numeric(
        df["injuries_total"], errors="coerce"
    )

    # Exclude records with unknown target labels.
    df = df.dropna(
        subset=["crash_date", "injuries_total"]
    ).copy()

    df["injury_occurred"] = (
        df["injuries_total"] > 0
    ).astype(int)

    # Use the same weather-covered records for both models.
    df = df[df["weather_matched"] == 1].copy()

    df = df.sort_values("crash_date").reset_index(drop=True)

    if len(df) < 100:
        raise ValueError(
            f"Too few matched records for the experiment: {len(df)}"
        )

    split_index = int(len(df) * 0.80)
    train_df = df.iloc[:split_index].copy()
    test_df = df.iloc[split_index:].copy()

    y_train = train_df["injury_occurred"]
    y_test = test_df["injury_occurred"]

    if y_train.nunique() < 2 or y_test.nunique() < 2:
        raise ValueError(
            "Both target classes must appear in train and test sets."
        )

    crash_features = CATEGORICAL_FEATURES + NUMERICAL_FEATURES
    combined_features = crash_features + WEATHER_FEATURES

    crash_model = build_model(
        NUMERICAL_FEATURES,
        CATEGORICAL_FEATURES,
    )

    combined_model = build_model(
        NUMERICAL_FEATURES + WEATHER_FEATURES,
        CATEGORICAL_FEATURES,
    )

    crash_metrics, crash_predictions = evaluate_model(
        "Crash-only Logistic Regression",
        crash_model,
        train_df[crash_features],
        y_train,
        test_df[crash_features],
        y_test,
    )

    combined_metrics, combined_predictions = evaluate_model(
        "Crash + Weather Logistic Regression",
        combined_model,
        train_df[combined_features],
        y_train,
        test_df[combined_features],
        y_test,
    )

    # Majority-class baseline: predict the most common training label.
    majority_class = int(y_train.mode().iloc[0])
    majority_predictions = [majority_class] * len(y_test)

    majority_metrics = {
        "model": "Majority-class baseline",
        "train_records": len(train_df),
        "test_records": len(test_df),
        "test_injury_rate": round(float(y_test.mean()), 4),
        "accuracy": accuracy_score(y_test, majority_predictions),
        "f1": f1_score(
            y_test, majority_predictions, zero_division=0
        ),
        "roc_auc": None,
        "pr_auc": None,
    }

    results = pd.DataFrame([
        majority_metrics,
        crash_metrics,
        combined_metrics,
    ])

    RESULT_FILE.parent.mkdir(parents=True, exist_ok=True)
    results.to_csv(RESULT_FILE, index=False)

    print("\n========== URBANPULSE MODEL COMPARISON ==========")
    print(f"Matched records with known labels: {len(df)}")
    print(f"Training records: {len(train_df)}")
    print(f"Testing records: {len(test_df)}")
    print(f"Test period: {test_df['crash_date'].min()} to "
          f"{test_df['crash_date'].max()}")
    print(f"Training injury rate: {y_train.mean():.4f}")
    print(f"Testing injury rate: {y_test.mean():.4f}")

    print("\nComparison metrics:")
    print(results.to_string(index=False))

    print("\nCrash-only classification report:")
    print(classification_report(
        y_test, crash_predictions, zero_division=0
    ))
    print("Crash-only confusion matrix:")
    print(confusion_matrix(y_test, crash_predictions))

    print("\nCrash + weather classification report:")
    print(classification_report(
        y_test, combined_predictions, zero_division=0
    ))
    print("Crash + weather confusion matrix:")
    print(confusion_matrix(y_test, combined_predictions))

    print(f"\nResults saved to: {RESULT_FILE}")


if __name__ == "__main__":
    main()
