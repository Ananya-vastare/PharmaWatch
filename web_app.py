"""Flask web interface for PharmaWatch."""
from flask import Flask, jsonify, render_template, request, send_file
from pathlib import Path
import io
import csv

from analytics import build_summary
from api_client import FDAAPIError, fetch_recalls
from database import get_all_records, save_records
from processor import normalize_records

app = Flask(__name__)
DB_PATH = "data/pharmawatch.db"


@app.get("/")
def index():
    return render_template("index.html")


@app.get("/api/recalls")
def recalls():
    records = get_all_records(DB_PATH)
    query = request.args.get("q", "").strip().lower()
    classification = request.args.get("classification", "").strip().upper()
    if query:
        records = [
            r for r in records
            if query in " ".join(str(v or "") for v in r.values()).lower()
        ]
    if classification:
        records = [r for r in records if r["classification"].upper() == classification]
    return jsonify({"records": records, "summary": build_summary(records)})


@app.post("/api/sync")
def sync():
    payload = request.get_json(silent=True) or {}
    try:
        limit = int(payload.get("limit", 100))
        if not 1 <= limit <= 1000:
            return jsonify({"error": "Choose a record limit between 1 and 1000."}), 400
        raw = fetch_recalls(limit=limit)
        valid, rejected = normalize_records(raw)
        inserted = save_records(valid, DB_PATH)
        all_records = get_all_records(DB_PATH)
        return jsonify({
            "message": "FDA data sync completed.",
            "fetched": len(raw),
            "valid": len(valid),
            "rejected_or_duplicate": rejected,
            "inserted": inserted,
            "summary": build_summary(all_records),
        })
    except (FDAAPIError, ValueError) as exc:
        return jsonify({"error": str(exc)}), 502


@app.get("/api/export")
def export():
    records = get_all_records(DB_PATH)
    output = io.StringIO()
    columns = [
        "recall_number", "product_description", "reason_for_recall",
        "recalling_firm", "classification", "status", "report_date", "country",
    ]
    writer = csv.DictWriter(output, fieldnames=columns)
    writer.writeheader()
    writer.writerows(records)
    mem = io.BytesIO(output.getvalue().encode("utf-8-sig"))
    mem.seek(0)
    return send_file(
        mem, mimetype="text/csv", as_attachment=True,
        download_name="pharmawatch_recalls.csv"
    )


if __name__ == "__main__":
    app.run(debug=True, port=5000)
