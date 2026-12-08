from analytics import build_summary


def test_build_summary_counts_classifications_and_reasons():
    records = [
        {"classification": "CLASS I", "reason_for_recall": "Contamination"},
        {"classification": "CLASS II", "reason_for_recall": "Contamination"},
        {"classification": "CLASS II", "reason_for_recall": "Labeling"},
    ]
    summary = build_summary(records)
    assert summary["total_records"] == 3
    assert summary["classification_counts"] == {"CLASS I": 1, "CLASS II": 2}
    assert summary["top_recall_reasons"][0] == {
        "reason": "Contamination", "count": 2
    }
