"""SQLite persistence for normalized recall records."""
import sqlite3
from pathlib import Path

SCHEMA = """
CREATE TABLE IF NOT EXISTS recalls (
    recall_number TEXT PRIMARY KEY,
    product_description TEXT NOT NULL,
    reason_for_recall TEXT NOT NULL,
    recalling_firm TEXT,
    classification TEXT,
    status TEXT,
    report_date TEXT,
    country TEXT
)
"""


def connect(db_path: str = "data/pharmawatch.db") -> sqlite3.Connection:
    path = Path(db_path)
    path.parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(path)
    connection.row_factory = sqlite3.Row
    connection.execute(SCHEMA)
    connection.commit()
    return connection


def save_records(records: list[dict], db_path: str = "data/pharmawatch.db") -> int:
    """Insert records; existing recall numbers are left unchanged."""
    if not records:
        return 0
    with connect(db_path) as conn:
        before = conn.total_changes
        conn.executemany(
            """
            INSERT OR IGNORE INTO recalls (
                recall_number, product_description, reason_for_recall,
                recalling_firm, classification, status, report_date, country
            ) VALUES (
                :recall_number, :product_description, :reason_for_recall,
                :recalling_firm, :classification, :status, :report_date, :country
            )
            """,
            records,
        )
        return conn.total_changes - before


def get_all_records(db_path: str = "data/pharmawatch.db") -> list[dict]:
    with connect(db_path) as conn:
        rows = conn.execute(
            "SELECT * FROM recalls ORDER BY report_date DESC, recall_number"
        ).fetchall()
        return [dict(row) for row in rows]
