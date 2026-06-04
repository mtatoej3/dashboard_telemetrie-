import logging
import math

from backend.repository.telemetry_repo import TelemetryRepository
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
from fastapi import HTTPException, status

logger = logging.getLogger(__name__)

# ─────────────────────────────────────────────
# Config parametrica dello zoom / risoluzione bucket.
# Modificando questi valori si cambia densità e profondità senza toccare la logica.
# ─────────────────────────────────────────────
BUCKET_LADDER_MINUTES = [2, 5, 10, 15, 30, 60]   # scala "pulita" dei passi disponibili
BUCKET_TARGET_POINTS = 50                          # numero di punti a cui si punta per finestra
MIN_BUCKET_MINUTES = 2                             # risoluzione massima (= passo heatmap)


def _adaptive_bucket(span_minutes: float) -> int:
    """
    Sceglie il passo (in minuti) dalla scala in modo da mostrare ~BUCKET_TARGET_POINTS
    punti per la finestra data, con floor a MIN_BUCKET_MINUTES.
    """
    if span_minutes <= 0:
        return MIN_BUCKET_MINUTES
    ideal = span_minutes / BUCKET_TARGET_POINTS
    for b in BUCKET_LADDER_MINUTES:
        if b >= ideal:
            return max(b, MIN_BUCKET_MINUTES)
    return max(BUCKET_LADDER_MINUTES[-1], MIN_BUCKET_MINUTES)


def _parse_day(target_date: str) -> tuple[datetime, datetime]:
    """
    Dato un giorno (YYYY-MM-DD o YYYY-MM-DD HH:MM:SS) restituisce la finestra
    fissa di 24 ore [00:00 del giorno, 00:00 del giorno dopo).
    """
    try:
        base_date = datetime.strptime(target_date, "%Y-%m-%d").replace(hour=0, minute=0, second=0, microsecond=0)
    except ValueError:
        try:
            base_date = datetime.strptime(target_date, "%Y-%m-%d %H:%M:%S").replace(hour=0, minute=0, second=0, microsecond=0)
        except ValueError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Formato data errato. Usa YYYY-MM-DD"
            )

    start_date = base_date
    end_date = base_date + timedelta(days=1)
    return start_date, end_date


def _parse_window(start: str, end: str) -> tuple[datetime, datetime]:
    """
    Parsa gli estremi della finestra di zoom. Accetta sia 'YYYY-MM-DD HH:MM:SS'
    sia ISO con 'T'/'Z' (es. 2026-05-25T03:00:00Z).
    """
    def parse_one(s: str) -> datetime:
        s = s.strip().replace("T", " ").replace("Z", "").strip()
        s = s.split(".")[0].strip()  # scarta eventuali millisecondi (es. .000)
        for fmt in ("%Y-%m-%d %H:%M:%S", "%Y-%m-%d %H:%M"):
            try:
                return datetime.strptime(s, fmt)
            except ValueError:
                continue
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Formato finestra errato. Usa YYYY-MM-DD HH:MM:SS"
        )

    win_start = parse_one(start)
    win_end = parse_one(end)
    if win_end <= win_start:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="end deve essere successivo a start"
        )
    return win_start, win_end


def _bucket_series_hourly(records, day_start: datetime, value_getters: dict):
    """Aggregazione a 24 bucket orari (panoramica del giorno)."""
    buckets = [{k: [] for k in value_getters} for _ in range(24)]
    for r in records:
        if r.timestamp_utc:
            hr = r.timestamp_utc.hour
            for k, getter in value_getters.items():
                v = getter(r)
                if v is not None:
                    buckets[hr][k].append(v)

    labels = []
    timestamps = []
    series = {k: [] for k in value_getters}
    for i in range(24):
        bt = day_start.replace(hour=i)
        labels.append(f"{i:02d}:00")
        timestamps.append(bt.strftime("%Y-%m-%dT%H:%M:%SZ"))
        for k in value_getters:
            vals = buckets[i][k]
            series[k].append(round(sum(vals) / len(vals), 2) if vals else 0.0)
    return labels, timestamps, series, 60


def _bucket_series_window(records, win_start: datetime, win_end: datetime, value_getters: dict):
    """Aggregazione a bucket adattivo su una finestra arbitraria (zoom)."""
    span_minutes = (win_end - win_start).total_seconds() / 60.0
    bucket = _adaptive_bucket(span_minutes)
    n_buckets = max(1, math.ceil(span_minutes / bucket))

    buckets = [{k: [] for k in value_getters} for _ in range(n_buckets)]
    for r in records:
        ts = r.timestamp_utc
        if not ts:
            continue
        idx = int((ts - win_start).total_seconds() // 60 // bucket)
        if 0 <= idx < n_buckets:
            for k, getter in value_getters.items():
                v = getter(r)
                if v is not None:
                    buckets[idx][k].append(v)

    labels = []
    timestamps = []
    series = {k: [] for k in value_getters}
    for i in range(n_buckets):
        bt = win_start + timedelta(minutes=i * bucket)
        labels.append(bt.strftime("%H:%M"))
        timestamps.append(bt.strftime("%Y-%m-%dT%H:%M:%SZ"))
        for k in value_getters:
            vals = buckets[i][k]
            series[k].append(round(sum(vals) / len(vals), 2) if vals else 0.0)
    return labels, timestamps, series, bucket


def get_heatmap_service(db: Session, machine_id: int, target_date: str):
    try:
        parsed_date = datetime.strptime(target_date, "%Y-%m-%d %H:%M:%S")
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Formato data errato. Usa rigorosamente il formato 'YYYY-MM-DD HH:MM:SS'"
        )

    try:
        return TelemetryRepository.get_telemetry_timeline_for_heatmap(
            db=db, machine_id=machine_id, target_date=parsed_date
        )
    except Exception as e:
        logger.error("Errore in get_heatmap_service: %s", e, exc_info=True)
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Internal server error")


def get_pc_stats_summary_service(db: Session, machine_id: int, target_date: str, start: str = None, end: str = None):
    windowed = bool(start and end)
    if windowed:
        win_start, win_end = _parse_window(start, end)
    else:
        win_start, win_end = _parse_day(target_date)

    try:
        records = TelemetryRepository.get_pc_stats_time_series(
            db=db, machine_id=machine_id, start_date=win_start, end_date=win_end
        )

        raw_cpu = [r.cpu_percent for r in records if r.cpu_percent is not None]
        raw_mem = [r.memory_percent for r in records if r.memory_percent is not None]
        raw_disk = [r.disk_percent for r in records if r.disk_percent is not None]

        def raw_stats(vals):
            if not vals:
                return {"min": 0, "max": 0, "avg": 0}
            return {
                "min": round(min(vals), 2),
                "max": round(max(vals), 2),
                "avg": round(sum(vals) / len(vals), 2),
            }

        getters = {
            "cpu": lambda r: r.cpu_percent,
            "mem": lambda r: r.memory_percent,
            "disk": lambda r: r.disk_percent,
        }

        if windowed:
            labels, timestamps, series, bucket = _bucket_series_window(records, win_start, win_end, getters)
        else:
            labels, timestamps, series, bucket = _bucket_series_hourly(records, win_start, getters)

        return {
            "labels": labels,
            "timestamps": timestamps,
            "cpu_series": series["cpu"],
            "memory_series": series["mem"],
            "disk_series": series["disk"],
            "cpu_stats": raw_stats(raw_cpu),
            "memory_stats": raw_stats(raw_mem),
            "disk_stats": raw_stats(raw_disk),
            "bucket_minutes": bucket,
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error("Errore in get_pc_stats_summary_service: %s", e, exc_info=True)
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Internal server error")


def get_ignition_stats_service(db: Session, machine_id: int, target_date: str, start: str = None, end: str = None):
    windowed = bool(start and end)
    if windowed:
        win_start, win_end = _parse_window(start, end)
    else:
        win_start, win_end = _parse_day(target_date)

    try:
        timeline = TelemetryRepository.get_ignition_timeline(db, machine_id, win_start, win_end)
        aggregates = TelemetryRepository.get_ignition_aggregates(db, machine_id, win_start, win_end)

        getters = {
            "cpu": lambda r: r.process_cpu_load_percent,
            "jvm": lambda r: r.jvm_memory_percent,
        }

        if windowed:
            _, timestamps, series, bucket = _bucket_series_window(timeline, win_start, win_end, getters)
        else:
            _, timestamps, series, bucket = _bucket_series_hourly(timeline, win_start, getters)

        return {
            "timestamps": timestamps,
            "cpu_series": series["cpu"],
            "jvm_memory_series": series["jvm"],
            "cpu_cards": {
                "min_val": aggregates["cpu"]["min"],
                "max_val": aggregates["cpu"]["max"],
                "avg_val": aggregates["cpu"]["avg"]
            },
            "jvm_memory_cards": {
                "min_val": aggregates["jvm"]["min"],
                "max_val": aggregates["jvm"]["max"],
                "avg_val": aggregates["jvm"]["avg"]
            },
            "bucket_minutes": bucket,
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error("Errore in get_ignition_stats_service: %s", e, exc_info=True)
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Internal server error")
