
from pathlib import Path

import pandas as pd


PROJECT_ROOT = Path(__file__).resolve().parents[3]
DATA_FILE = (
    PROJECT_ROOT
    / "data"
    / "raw"
    / "chicago_crashes"
    / "chicago_crashes_sample.csv"
)


def inspect_injury_target():
    df = pd.read_csv(DATA_FILE)

    # Exclude records with unknown injury counts from target construction.
    known = df.dropna(subset=["injuries_total"]).copy()

    known["injury_occurred"] = (
        pd.to_numeric(known["injuries_total"], errors="coerce") > 0
    ).astype(int)

    print("\n========== TARGET FEASIBILITY ==========")
    print(f"Total records: {len(df)}")
    print(f"Records with known injury counts: {len(known)}")
    print(f"Records excluded for unknown injury count: {len(df) - len(known)}")

    counts = known["injury_occurred"].value_counts().sort_index()
    labels = {
        0: "No injuries recorded",
        1: "One or more injuries recorded",
    }

    for target, count in counts.items():
        print(
            f"{labels[target]}: {count} "
            f"({count / len(known) * 100:.2f}%)"
        )

    print("\nTarget definition:")
    print("1 = injuries_total > 0")
    print("0 = injuries_total == 0")
    print("\nThis target describes recorded crashes only.")


if __name__ == "__main__":
    inspect_injury_target()
