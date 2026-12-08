"""PharmaWatch command-line application."""
import argparse
import json

from analytics import build_summary, export_csv
from api_client import FDAAPIError, fetch_recalls
from database import get_all_records, save_records
from processor import normalize_records


def run(limit: int = 100, db_path: str = "data/pharmawatch.db") -> dict:
    raw_records = fetch_recalls(limit=limit)
    valid_records, rejected_count = normalize_records(raw_records)
    inserted_count = save_records(valid_records, db_path=db_path)
    stored_records = get_all_records(db_path=db_path)
    summary = build_summary(stored_records)
    summary["fetched_records"] = len(raw_records)
    summary["valid_records"] = len(valid_records)
    summary["rejected_or_duplicate_records"] = rejected_count
    summary["new_records_inserted"] = inserted_count
    export_path = export_csv(stored_records)
    summary["csv_report"] = export_path
    return summary


def main() -> None:
    parser = argparse.ArgumentParser(description="Analyze public FDA drug recall data.")
    parser.add_argument("--limit", type=int, default=100, help="Records to fetch (1-1000)")
    parser.add_argument("--db", default="data/pharmawatch.db", help="SQLite database path")
    args = parser.parse_args()

    try:
        summary = run(limit=args.limit, db_path=args.db)
        print(json.dumps(summary, indent=2))
    except (FDAAPIError, ValueError) as exc:
        parser.exit(1, f"Error: {exc}\n")


if __name__ == "__main__":
    main()
