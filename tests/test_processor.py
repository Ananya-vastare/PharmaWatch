from processor import normalize_record, normalize_records


def sample_record(**overrides):
    record = {
        "recall_number": "D-123-2026",
        "product_description": "Example tablets",
        "reason_for_recall": "Labeling issue",
        "classification": "Class II",
    }
    record.update(overrides)
    return record


def test_normalize_record_standardizes_classification():
    result = normalize_record(sample_record())
    assert result["classification"] == "CLASS II"
    assert result["recall_number"] == "D-123-2026"


def test_rejects_record_missing_essential_field():
    assert normalize_record(sample_record(reason_for_recall="")) is None


def test_normalize_records_removes_duplicates():
    records, rejected = normalize_records(
        [sample_record(), sample_record(product_description="Duplicate")]
    )
    assert len(records) == 1
    assert rejected == 1
