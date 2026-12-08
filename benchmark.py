
"""
PharmaWatch - openFDA API Benchmark
Measures:
1. API response time
2. Recall retrieval throughput
3. Data retrieval success rate
"""

import time
import statistics
import math

from api_client import fetch_recalls


# Benchmark configuration
PAGE_SIZE = 100
TOTAL_PAGES = 10


def benchmark_api():

    response_times = []
    total_records = 0
    successful_requests = 0
    failed_requests = 0

    print("\n======================================")
    print("       PHARMAWATCH BENCHMARK")
    print("======================================")

    print(f"\nPage size: {PAGE_SIZE}")
    print(f"Total pages: {TOTAL_PAGES}")
    print(f"Maximum requested records: {PAGE_SIZE * TOTAL_PAGES}")

    overall_start = time.perf_counter()

    for page in range(TOTAL_PAGES):

        skip = page * PAGE_SIZE

        try:
            start = time.perf_counter()

            records = fetch_recalls(
                limit=PAGE_SIZE,
                skip=skip,
                timeout=20
            )

            elapsed = time.perf_counter() - start

            response_times.append(elapsed * 1000)
            total_records += len(records)
            successful_requests += 1

            print(
                f"Page {page + 1}: "
                f"{len(records)} records | "
                f"{elapsed * 1000:.2f} ms"
            )

            # Stop if no more records are available
            if len(records) < PAGE_SIZE:
                print("Reached the end of available records.")
                break

        except Exception as error:

            failed_requests += 1

            print(
                f"Page {page + 1} failed: {error}"
            )

    total_time = time.perf_counter() - overall_start

    # Calculate metrics
    attempted_requests = successful_requests + failed_requests

    throughput = (
        total_records / total_time
        if total_time > 0 else 0
    )

    success_rate = (
        successful_requests / attempted_requests * 100
        if attempted_requests > 0 else 0
    )

    record_yield = (
        total_records / (successful_requests * PAGE_SIZE) * 100
        if successful_requests > 0 else 0
    )

    print("\n======================================")
    print("          BENCHMARK RESULTS")
    print("======================================")

    print("\n1. API RESPONSE TIME")

    if response_times:
        sorted_times = sorted(response_times)
        p95_index = math.ceil(0.95 * len(sorted_times)) - 1

        print(
            f"Average response: "
            f"{statistics.mean(response_times):.2f} ms"
        )

        print(
            f"Median response: "
            f"{statistics.median(response_times):.2f} ms"
        )

        print(
            f"P95 response: "
            f"{sorted_times[p95_index]:.2f} ms"
        )

    print("\n2. RECALL RETRIEVAL THROUGHPUT")

    print(f"Total records fetched: {total_records}")
    print(f"Total execution time: {total_time:.2f} seconds")
    print(f"Retrieval throughput: {throughput:.2f} records/sec")

    print("\n3. DATA RETRIEVAL SUCCESS RATE")

    print(f"Successful requests: {successful_requests}")
    print(f"Failed requests: {failed_requests}")
    print(f"Request success rate: {success_rate:.2f}%")
    print(f"Record yield: {record_yield:.2f}%")

    print("\n======================================")
    print("         BENCHMARK COMPLETE")
    print("======================================")

    return {
        "records_fetched": total_records,
        "execution_time": round(total_time, 3),
        "throughput": round(throughput, 2),
        "average_response_ms": (
            round(statistics.mean(response_times), 2)
            if response_times else None
        ),
        "success_rate": round(success_rate, 2)
    }


if __name__ == "__main__":
    benchmark_api()
