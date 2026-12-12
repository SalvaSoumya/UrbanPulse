from datetime import datetime, timezone
import logging
import threading
from typing import Any, Dict, List, Optional
import pandas as pd
import requests

from backend.app.core.config import settings
from backend.app.schemas.analytics_schema import ComparisonSignal, LiveFeedResponse

logger = logging.getLogger(__name__)


class LiveFeedService:
    """
    Manages live ingestion queries against the official Chicago Data Portal Socrata API.
    Provides in-memory caching with 60s TTL and strictly reports genuine status.
    """

    _instance = None
    _lock = threading.Lock()

    def __init__(self):
        self._cached_response: Optional[LiveFeedResponse] = None
        self._cache_time: Optional[datetime] = None
        self._request_lock = threading.Lock()

    @classmethod
    def get_instance(cls) -> "LiveFeedService":
        if cls._instance is None:
            with cls._lock:
                if cls._instance is None:
                    cls._instance = cls()
        return cls._instance

    def fetch_live_feed(self, limit: int = 5000, force_refresh: bool = False) -> LiveFeedResponse:
        now = datetime.now(timezone.utc)

        # Check in-memory cache validity
        if not force_refresh and self._cached_response is not None and self._cache_time is not None:
            elapsed = (now - self._cache_time).total_seconds()
            if elapsed < settings.LIVE_CACHE_TTL_SECONDS:
                return self._cached_response

        with self._request_lock:
            # Double-check inside lock
            if not force_refresh and self._cached_response is not None and self._cache_time is not None:
                elapsed = (now - self._cache_time).total_seconds()
                if elapsed < settings.LIVE_CACHE_TTL_SECONDS:
                    return self._cached_response

            params = {
                "$limit": int(limit),
                "$order": "crash_date DESC",
            }

            try:
                response = requests.get(
                    settings.LIVE_CRASH_URL,
                    params=params,
                    timeout=settings.LIVE_REQUEST_TIMEOUT,
                )
                response.raise_for_status()
                payload = response.json()

                if not isinstance(payload, list):
                    raise ValueError(f"Unexpected response format from Socrata: expected list, got {type(payload)}")

                df = pd.DataFrame(payload)
                fetched_at_str = now.isoformat()

                if df.empty:
                    result = LiveFeedResponse(
                        status="unavailable",
                        fetched_at_utc=fetched_at_str,
                        record_count=0,
                        source_url=settings.LIVE_CRASH_URL,
                        error_message="The Chicago Data Portal returned an empty dataset.",
                    )
                    self._cached_response = result
                    self._cache_time = now
                    return result

                # Parse dates and compute genuine metrics
                df["_parsed_date"] = pd.to_datetime(df["crash_date"], errors="coerce")
                valid_dates = df["_parsed_date"].dropna()
                latest_event = valid_dates.max() if not valid_dates.empty else None
                latest_event_str = latest_event.isoformat() if latest_event is not None else None

                # Compute latency
                latency_hours = None
                is_stale = False
                if latest_event is not None:
                    # Socrata timestamps are in US/Central timezone (without explicit tz offset)
                    # Compute elapsed relative to current naive or tz-aware time
                    now_naive = datetime.now()
                    diff_seconds = max(0.0, (now_naive - latest_event.to_pydatetime().replace(tzinfo=None)).total_seconds())
                    latency_hours = round(diff_seconds / 3600, 1)
                    if latency_hours > 72.0:
                        is_stale = True

                # Compute injury rate in fetched rows
                injury_rate = None
                if "injuries_total" in df.columns:
                    inj = pd.to_numeric(df["injuries_total"], errors="coerce").fillna(0)
                    injury_rate = round(float((inj > 0).mean()) * 100, 1)

                # 24-hour comparative signal
                signal = None
                if latest_event is not None:
                    window_end = latest_event
                    window_mid = window_end - pd.Timedelta(hours=24)
                    window_start = window_mid - pd.Timedelta(hours=24)

                    last24 = df[(df["_parsed_date"] >= window_mid) & (df["_parsed_date"] <= window_end)]
                    prev24 = df[(df["_parsed_date"] >= window_start) & (df["_parsed_date"] < window_mid)]

                    count_last = len(last24)
                    count_prev = len(prev24)

                    if count_prev >= 10:
                        change_pct = round(((count_last - count_prev) / count_prev) * 100, 1)
                        if change_pct >= 25.0:
                            signal = ComparisonSignal(
                                last_24h_count=count_last,
                                prev_24h_count=count_prev,
                                change_pct=change_pct,
                                signal_level="warning",
                                message=(
                                    f"Review signal: fetched records in the latest 24h window are "
                                    f"+{change_pct:.1f}% higher than the previous 24h window ({count_last} vs {count_prev}). "
                                    "Verify reporting completeness before taking operational action."
                                ),
                            )
                        elif change_pct <= -25.0:
                            signal = ComparisonSignal(
                                last_24h_count=count_last,
                                prev_24h_count=count_prev,
                                change_pct=change_pct,
                                signal_level="info",
                                message=(
                                    f"Coverage check: fetched records in the latest 24h window are "
                                    f"{change_pct:.1f}% lower than the previous 24h window ({count_last} vs {count_prev}). "
                                    "This likely reflects municipal publication and validation latency."
                                ),
                            )
                        else:
                            signal = ComparisonSignal(
                                last_24h_count=count_last,
                                prev_24h_count=count_prev,
                                change_pct=change_pct,
                                signal_level="stable",
                                message=f"Stable volume: {count_last} crashes in latest 24h window vs {count_prev} in prior 24h window ({change_pct:+.1f}%).",
                            )
                    else:
                        signal = ComparisonSignal(
                            last_24h_count=count_last,
                            prev_24h_count=count_prev,
                            change_pct=None,
                            signal_level="info",
                            message=f"Limited records ({count_prev}) in comparison baseline window to evaluate a 24h change signal.",
                        )

                # Prepare sample records (top 20) with clean fields
                clean_sample: List[Dict[str, Any]] = []
                for _, row in df.head(20).iterrows():
                    clean_sample.append({
                        "crash_record_id": str(row.get("crash_record_id", ""))[:16],
                        "crash_date": str(row.get("crash_date", "")),
                        "posted_speed_limit": row.get("posted_speed_limit"),
                        "first_crash_type": row.get("first_crash_type"),
                        "weather_condition": row.get("weather_condition"),
                        "lighting_condition": row.get("lighting_condition"),
                        "injuries_total": row.get("injuries_total"),
                        "latitude": row.get("latitude"),
                        "longitude": row.get("longitude"),
                    })

                status = "delayed" if is_stale else "available"

                result = LiveFeedResponse(
                    status=status,
                    fetched_at_utc=fetched_at_str,
                    record_count=len(df),
                    latest_source_event=latest_event_str,
                    source_latency_hours=latency_hours,
                    is_stale=is_stale,
                    injury_rate_pct=injury_rate,
                    comparison_signal=signal,
                    error_message=None,
                    source_url=settings.LIVE_CRASH_URL,
                    recent_records=clean_sample,
                )

                self._cached_response = result
                self._cache_time = now
                return result

            except requests.exceptions.RequestException as exc:
                logger.error(f"Failed to query Chicago Socrata API: {exc}")
                error_response = LiveFeedResponse(
                    status="unavailable",
                    fetched_at_utc=now.isoformat(),
                    record_count=0,
                    source_url=settings.LIVE_CRASH_URL,
                    error_message=f"Live feed unavailable: {type(exc).__name__}: {str(exc)}",
                )
                # Cache failure briefly for 15s to prevent hammering remote API
                self._cached_response = error_response
                self._cache_time = now
                return error_response

            except Exception as exc:
                logger.exception("Unexpected error processing live feed")
                return LiveFeedResponse(
                    status="unavailable",
                    fetched_at_utc=now.isoformat(),
                    record_count=0,
                    source_url=settings.LIVE_CRASH_URL,
                    error_message=f"Live feed processing error: {type(exc).__name__}: {str(exc)}",
                )


live_feed_service = LiveFeedService.get_instance()
