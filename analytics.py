"""Simple descriptive analytics and CSV export."""
import csv
from collections import Counter
from pathlib import Path


def build_summary(records: list[dict]) -> dict:
    classifications = Counter(
        record.get("classification") or "UNKNOWN" for record in records
    )
    reasons = Counter(
        (record.get("reason_for_recall") or "Not provided").strip()
        for record in records
    )
    return {
        "total_records": len(records),
        "classification_counts": dict(sorted(classifications.items())),
        "top_recall_reasons": [
            {"reason": reason, "count": count}
            for reason, count in reasons.most_common(5)
        ],
    }


def export_csv(records: list[dict], output_path: str = "reports/recalls.csv") -> str:
    path = Path(output_path)
    path.parent.mkdir(parents=True, exist_ok=True)
    columns = [
        "recall_number", "product_description", "reason_for_recall",
        "recalling_firm", "classification", "status", "report_date", "country",
    ]
    with path.open("w", newline="", encoding="utf-8") as csvfile:
        writer = csv.DictWriter(csvfile, fieldnames=columns)
        writer.writeheader()
        writer.writerows(records)
    return str(path)
