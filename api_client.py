"""Client for the public openFDA drug enforcement endpoint."""
from __future__ import annotations

import requests

BASE_URL = "https://api.fda.gov/drug/enforcement.json"


class FDAAPIError(RuntimeError):
    """Raised when openFDA cannot return usable data."""


def fetch_recalls(limit: int = 100, skip: int = 0, timeout: int = 20) -> list[dict]:
    """Fetch a page of drug enforcement records from openFDA."""
    if not 1 <= limit <= 1000:
        raise ValueError("limit must be between 1 and 1000")
    if skip < 0:
        raise ValueError("skip cannot be negative")

    try:
        response = requests.get(
            BASE_URL,
            params={"limit": limit, "skip": skip},
            timeout=timeout,
            headers={"User-Agent": "PharmaWatch/1.0 (educational project)"},
        )
        if response.status_code == 404:
            # openFDA returns 404 when a query has no matching records.
            return []
        response.raise_for_status()
        payload = response.json()
    except requests.RequestException as exc:
        raise FDAAPIError(f"Could not contact openFDA: {exc}") from exc
    except ValueError as exc:
        raise FDAAPIError("openFDA returned invalid JSON") from exc

    results = payload.get("results", [])
    if not isinstance(results, list):
        raise FDAAPIError("Unexpected response format: 'results' is not a list")
    return results
