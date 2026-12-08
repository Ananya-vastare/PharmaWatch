from database import get_all_records, save_records


def test_save_and_read_records(tmp_path):
    db_path = str(tmp_path / "test.db")
    record = {
        "recall_number": "D-1",
        "product_description": "Test medicine",
        "reason_for_recall": "Packaging issue",
        "recalling_firm": "Example Ltd",
        "classification": "CLASS III",
        "status": "Ongoing",
        "report_date": "20260101",
        "country": "United States",
    }
    assert save_records([record], db_path) == 1
    assert save_records([record], db_path) == 0
    assert get_all_records(db_path)[0]["recall_number"] == "D-1"
