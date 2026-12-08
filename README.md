# PharmaWatch — Drug Recall Intelligence

PharmaWatch imports public US FDA drug enforcement recall records, validates and normalizes them, stores them in SQLite, and presents searchable recall analytics in a Flask dashboard.

## What's included

- openFDA Drug Enforcement API integration
- Flask endpoints for stored recalls, FDA sync, and CSV export
- SQLite persistence with duplicate recall-number protection
- Interactive Recall Network graph (manufacturers → recall reasons → classifications)
- Click-to-filter graph nodes and searchable, expandable recall case cards
- Classification summary metrics
- Responsive green dashboard using Figtree and Space Grotesk
- Automated tests and GitHub Actions workflow

## Run locally

Python 3.10+ is recommended.

```bash
python -m venv .venv
```

Windows:

```bash
.venv\Scripts\activate
```

macOS/Linux:

```bash
source .venv/bin/activate
```

Install dependencies and start Flask:

```bash
pip install -r requirements.txt
python web_app.py
```

Open http://127.0.0.1:5000 in your browser. Click **Sync FDA data** to import records from openFDA. The SQLite database is created automatically at `data/pharmawatch.db`.

## API routes

- `GET /api/recalls` — return stored records and summary
- `POST /api/sync` — fetch, normalize, and save FDA records; JSON body: `{"limit": 100}`
- `GET /api/export` — download stored records as CSV

The frontend uses these existing routes; no additional backend service is required.

## Tests

```bash
pytest -q
```
## Results
<img width="1245" height="275" alt="Screenshot 2026-12-08 165940" src="https://github.com/user-attachments/assets/b05cd57d-2ce5-4821-873f-4dd94dba4b8f" />
<img width="1216" height="783" alt="Screenshot 2026-12-08 170735" src="https://github.com/user-attachments/assets/32564cbc-3d70-4bb3-aa10-6523439fed30" />

## Notes

- The graph is built from the records currently stored in your local SQLite database. It displays the most frequent manufacturers and recall reasons to keep the visualization readable.
- Click a manufacturer or reason node to filter the case explorer. Click a classification node to filter by FDA class.
- ECharts is loaded from a public CDN, so the interactive graph requires an internet connection when opening the dashboard.
- FDA recall classifications describe the seriousness of the recall situation; this dashboard is for educational data exploration, not medical advice or a prediction of individual patient risk.
