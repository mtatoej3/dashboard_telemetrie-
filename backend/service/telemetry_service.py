import logging

from backend.repository.telemetry_repo import TelemetryRepository
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
from fastapi import HTTPException, status

logger = logging.getLogger(__name__)

def get_machine_connection_timeline_service(
    db: Session,
    machine_id: int,
    start_date: datetime,
    end_date: datetime,
    range_type: str = "24h"
):
    if end_date <= start_date:
        raise ValueError("end_date must be after start_date")

    logs = TelemetryRepository.get_connection_logs(db, machine_id, start_date, end_date)
    
    if not logs:
        return {"segs": [], "disconn": []}

    total_duration = (end_date - start_date).total_seconds()
    if total_duration <= 0:
        return {"segs": [], "disconn": []}

    def build_segment(start, end, status, cpu_pre=None, ram_pre=None, dur=None):
        pct = round(((end - start).total_seconds() / total_duration) * 100, 2)
        return {
            "status": status,
            "pct": pct,
            "start": start.strftime("%Y-%m-%dT%H:%M:%SZ"),
            "end": end.strftime("%Y-%m-%dT%H:%M:%SZ"),
            "dur": dur,
            "cpuPre": cpu_pre,
            "ramPre": ram_pre
        }

    # 1. Costruzione degli intervalli grezzi: ogni log copre il tempo fino al log
    #    successivo (l'ultimo fino a end_date). I dati di edge_client_status sono
    #    campioni periodici, quindi possono esserci più righe consecutive con lo
    #    stesso stato.
    raw_intervals = []

    # Segmento iniziale: dall'inizio del range fino al primo log conosciuto,
    # usando l'ultimo stato disponibile prima della finestra.
    if logs[0]["timestamp_utc"] > start_date:
        previous_state = TelemetryRepository.get_latest_connection_status_before(
            db, machine_id, start_date
        )
        if previous_state is not None:
            leading_status = "online" if previous_state["online"] else "offline"
        else:
            leading_status = "online"
        raw_intervals.append({
            "status": leading_status,
            "start": start_date,
            "end": logs[0]["timestamp_utc"],
        })

    for i, current_log in enumerate(logs):
        current_time = current_log["timestamp_utc"]
        current_status = "online" if current_log["online"] else "offline"
        next_time = logs[i + 1]["timestamp_utc"] if i + 1 < len(logs) else end_date

        if next_time <= current_time:
            continue

        raw_intervals.append({
            "status": current_status,
            "start": current_time,
            "end": next_time,
        })

    # 2. Coalescing: unisce intervalli consecutivi con lo stesso stato. Una
    #    disconnessione continua resta così un unico evento (es. due campioni
    #    offline adiacenti da 2 min diventano una sola disconnessione da 4 min)
    #    finché non compare un evento "online".
    merged_intervals = []
    for iv in raw_intervals:
        if merged_intervals and merged_intervals[-1]["status"] == iv["status"]:
            merged_intervals[-1]["end"] = iv["end"]
        else:
            merged_intervals.append(dict(iv))

    # 3. Emissione dei segmenti della timeline e della lista disconnessioni.
    segs = []
    disconn = []
    for iv in merged_intervals:
        duration_seconds = (iv["end"] - iv["start"]).total_seconds()
        duration_str = (
            f"{int(duration_seconds // 60)} min"
            if duration_seconds >= 60
            else "meno di 1 min"
        )

        cpu_pre = None
        ram_pre = None
        if iv["status"] == "offline":
            metrics = TelemetryRepository.get_metrics_immediately_before(db, machine_id, iv["start"])
            cpu_pre = metrics["cpu"]
            ram_pre = metrics["ram"]
            disconn.append({
                "start": iv["start"].strftime("%Y-%m-%dT%H:%M:%SZ"),
                "dur": duration_str,
                "cpu": cpu_pre,
                "ram": ram_pre
            })

        segs.append(
            build_segment(
                iv["start"],
                iv["end"],
                iv["status"],
                cpu_pre,
                ram_pre,
                duration_str if iv["status"] == "offline" else None,
            )
        )

    return {"segs": segs, "disconn": disconn}



def _parse_date_and_range(target_date: str, range_type: str) -> tuple[datetime, datetime, int]:
    """
    Funzione helper interna per centralizzare il parsing delle date 
    e la validazione dei range temporali (24h, 7d, 14d).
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

    if range_type == "24h":
        start_date = base_date
        end_date = base_date + timedelta(days=1)
        days = 1
    elif range_type == "7d":
        start_date = base_date - timedelta(days=7)
        end_date = base_date + timedelta(days=1)
        days = 7
    elif range_type == "14d":
        start_date = base_date - timedelta(days=14)
        end_date = base_date + timedelta(days=1)
        days = 14
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, 
            detail="range_type non valido. Usa '24h', '7d' o '14d'"
        )
        
    return start_date, end_date, days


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


def get_pc_stats_summary_service(db: Session, machine_id: int, target_date: str, range_type: str):
    start_date, end_date, n_days = _parse_date_and_range(target_date, range_type)
    
    try:
        records = TelemetryRepository.get_pc_stats_time_series(
            db=db, machine_id=machine_id, start_date=start_date, end_date=end_date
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

        labels = []
        cpu_series = []
        memory_series = []
        disk_series = []

        if range_type == "24h":
            buckets = {i: {"cpu": [], "mem": [], "disk": []} for i in range(24)}
            for r in records:
                if r.timestamp_utc:
                    hr = r.timestamp_utc.hour
                    if r.cpu_percent is not None: buckets[hr]["cpu"].append(r.cpu_percent)
                    if r.memory_percent is not None: buckets[hr]["mem"].append(r.memory_percent)
                    if r.disk_percent is not None: buckets[hr]["disk"].append(r.disk_percent)

            for i in range(24):
                labels.append(f"{i:02d}:00")
                b = buckets[i]
                cpu_series.append(round(sum(b["cpu"])/len(b["cpu"]), 2) if b["cpu"] else 0.0)
                memory_series.append(round(sum(b["mem"])/len(b["mem"]), 2) if b["mem"] else 0.0)
                disk_series.append(round(sum(b["disk"])/len(b["disk"]), 2) if b["disk"] else 0.0)

        elif range_type in ["7d", "14d"]:
            buckets = {i: {"cpu": [], "mem": [], "disk": []} for i in range(n_days)}
            
            for r in records:
                if r.timestamp_utc:
                    day_idx = (r.timestamp_utc.date() - start_date.date()).days
                    if 0 <= day_idx < n_days:
                        if r.cpu_percent is not None: buckets[day_idx]["cpu"].append(r.cpu_percent)
                        if r.memory_percent is not None: buckets[day_idx]["mem"].append(r.memory_percent)
                        if r.disk_percent is not None: buckets[day_idx]["disk"].append(r.disk_percent)
                        
            for i in range(n_days):
                days_ago = n_days - 1 - i
                label = "Oggi" if days_ago == 0 else f"-{days_ago}g"
                labels.append(label)
                b = buckets[i]
                cpu_series.append(round(sum(b["cpu"])/len(b["cpu"]), 2) if b["cpu"] else 0.0)
                memory_series.append(round(sum(b["mem"])/len(b["mem"]), 2) if b["mem"] else 0.0)
                disk_series.append(round(sum(b["disk"])/len(b["disk"]), 2) if b["disk"] else 0.0)

        return {
            "labels": labels,
            "cpu_series": cpu_series,
            "memory_series": memory_series,
            "disk_series": disk_series,
            "cpu_stats": raw_stats(raw_cpu),
            "memory_stats": raw_stats(raw_mem),
            "disk_stats": raw_stats(raw_disk),
        }
    except Exception as e:
        logger.error("Errore in get_pc_stats_summary_service: %s", e, exc_info=True)
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Internal server error")


def get_connection_history_service(db: Session, machine_id: int, target_date: str, range_type: str):
    start_date, end_date, _ = _parse_date_and_range(target_date, range_type)
    try:
        return get_machine_connection_timeline_service(
            db=db,
            machine_id=machine_id,
            start_date=start_date,
            end_date=end_date,
            range_type=range_type
        )
    except Exception as e:
        logger.error("Errore in get_connection_history_service: %s", e, exc_info=True)
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Internal server error")


def get_ignition_stats_service(db: Session, machine_id: int, target_date: str, range_type: str):
    start_date, end_date, n_days = _parse_date_and_range(target_date, range_type)

    try:
        timeline = TelemetryRepository.get_ignition_timeline(db, machine_id, start_date, end_date)
        aggregates = TelemetryRepository.get_ignition_aggregates(db, machine_id, start_date, end_date)
        
        timestamps = []
        cpu_series = []
        jvm_series = []

        if range_type == "24h":
            buckets = {i: {"cpu": [], "jvm": []} for i in range(24)}
            for r in timeline:
                if r.timestamp_utc:
                    hr = r.timestamp_utc.hour
                    if r.process_cpu_load_percent is not None: buckets[hr]["cpu"].append(r.process_cpu_load_percent)
                    if r.jvm_memory_percent is not None: buckets[hr]["jvm"].append(r.jvm_memory_percent)

            for i in range(24):
                bucket_time = start_date.replace(hour=i)
                timestamps.append(bucket_time.strftime("%Y-%m-%dT%H:%M:%SZ"))
                b = buckets[i]
                cpu_series.append(round(sum(b["cpu"])/len(b["cpu"]), 2) if b["cpu"] else 0.0)
                jvm_series.append(round(sum(b["jvm"])/len(b["jvm"]), 2) if b["jvm"] else 0.0)

        elif range_type in ["7d", "14d"]:
            buckets = {i: {"cpu": [], "jvm": []} for i in range(n_days)}
            for r in timeline:
                if r.timestamp_utc:
                    day_idx = (r.timestamp_utc.date() - start_date.date()).days
                    if 0 <= day_idx < n_days:
                        if r.process_cpu_load_percent is not None: buckets[day_idx]["cpu"].append(r.process_cpu_load_percent)
                        if r.jvm_memory_percent is not None: buckets[day_idx]["jvm"].append(r.jvm_memory_percent)
                        
            for i in range(n_days):
                bucket_date = start_date + timedelta(days=i)
                timestamps.append(bucket_date.strftime("%Y-%m-%dT%H:%M:%SZ"))
                b = buckets[i]
                cpu_series.append(round(sum(b["cpu"])/len(b["cpu"]), 2) if b["cpu"] else 0.0)
                jvm_series.append(round(sum(b["jvm"])/len(b["jvm"]), 2) if b["jvm"] else 0.0)

        return {
            "timestamps": timestamps,
            "cpu_series": cpu_series,
            "jvm_memory_series": jvm_series,
            "cpu_cards": {
                "min_val": aggregates["cpu"]["min"],
                "max_val": aggregates["cpu"]["max"],
                "avg_val": aggregates["cpu"]["avg"]
            },
            "jvm_memory_cards": {
                "min_val": aggregates["jvm"]["min"],
                "max_val": aggregates["jvm"]["max"],
                "avg_val": aggregates["jvm"]["avg"]
            }
        }
    except Exception as e:
        logger.error("Errore in get_ignition_stats_service: %s", e, exc_info=True)
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Internal server error")


def get_health_score_service(db: Session, machine_id: int, target_date: str, range_type: str):
    start_date, end_date, days = _parse_date_and_range(target_date, range_type)

    try:
        total_minutes = days * 1440
        expected_chunks = total_minutes // 2

        chunks = TelemetryRepository.get_telemetry_for_health_score(db, machine_id, start_date, end_date)
        
        empty_chunks = 0
        partial_chunks = 0
        complete_chunks = 0
        mancante_chunks = 0

        for c in chunks:
            rows = c.rows_count or 0
            if c.parquet_filename is not None and rows > 0:
                if c.processing_timestamp_utc is None:
                    partial_chunks += 1
                else:
                    complete_chunks += 1
            elif c.parquet_filename is not None and rows == 0:
                empty_chunks += 1
            elif c.parquet_filename is None and rows == 0:
                mancante_chunks += 1
            else:
                partial_chunks += 1

        missing_chunks = max(0, expected_chunks - len(chunks))
        red_chunks = empty_chunks + mancante_chunks + missing_chunks
        
        downtime_minutes = red_chunks * 2

        # 1. Availability Calculation (A)
        availability_score = max(0.0, ((total_minutes - downtime_minutes) / total_minutes) * 100)

        # 2. Data Quality Calculation (Q)
        denominator_q = max(1.0, float(expected_chunks))
        data_quality_score = ((complete_chunks + (0.5 * partial_chunks)) / denominator_q) * 100

        # 3. Hardware Performance Calculation (P)
        pc_stats = TelemetryRepository.get_pc_stats_average_summary(db, machine_id, start_date, end_date)
        avg_cpu = pc_stats.get("avg_cpu", 0.0) or 0.0
        avg_ram = pc_stats.get("avg_memory", 0.0) or 0.0
        
        performance_score = max(0.0, 100 - ((avg_cpu + avg_ram) / 2))

        # Weights
        weight_availability = 0.40
        weight_quality = 0.40
        weight_performance = 0.20

        health_score = (weight_availability * availability_score) + (weight_quality * data_quality_score) + (weight_performance * performance_score)
        
        return {
            "health_score": round(health_score),
            "availability_score": round(availability_score, 1)
        }
    except Exception as e:
        logger.error("Errore in get_health_score_service: %s", e, exc_info=True)
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Internal server error")