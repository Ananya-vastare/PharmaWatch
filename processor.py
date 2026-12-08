"""Normalize and validate raw openFDA drug recall records."""
from __future__ import annotations

REQUIRED_FIELDS = ("recall_number", "product_description", "reason_for_recall")


def normalize_record(raw: dict) -> dict | None:
    """Return a normalized record, or None if essential data is missing."""
    if not isinstance(raw, dict):
        return None

    record = {
        "recall_number": str(raw.get("recall_number") or "").strip(),
        "product_description": str(raw.get("product_description") or "").strip(),
        "reason_for_recall": str(raw.get("reason_for_recall") or "").strip(),
        "recalling_firm": str(raw.get("recalling_firm") or "").strip(),
        "classification": str(raw.get("classification") or "Unknown").strip().upper(),
        "status": str(raw.get("status") or "Unknown").strip(),
        "report_date": str(raw.get("report_date") or "").strip(),
        "country": str(raw.get("country") or "").strip(),
    }

    if any(not record[field] for field in REQUIRED_FIELDS):
        return None

    if record["classification"] not in {"CLASS I", "CLASS II", "CLASS III"}:
        record["classification"] = "UNKNOWN"

    return record


def normalize_records(raw_records: list[dict]) -> tuple[list[dict], int]:
    """Normalize records and remove duplicate recall numbers."""
    valid = []
    seen = set()
    rejected = 0

    for raw in raw_records:
        record = normalize_record(raw)
        if record is None or record["recall_number"] in seen:
            rejected += 1
            continue
        seen.add(record["recall_number"])
        valid.append(record)

    return valid, rejected
