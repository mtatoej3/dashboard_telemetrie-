
from datetime import datetime
from backend.repository.telemetry_repo import TelemetryRepository
from sqlalchemy.orm import Session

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
            "start": start.strftime("%H:%M"),
            "end": end.strftime("%H:%M"),
            "dur": dur,
            "cpuPre": cpu_pre,
            "ramPre": ram_pre
        }

    segs = []
    disconn = []

    if logs[0]["timestamp_utc"] > start_date:
        previous_state = TelemetryRepository.get_latest_connection_status_before(
            db, machine_id, start_date
        )
        if previous_state is not None:
            previous_status = "online" if previous_state["online"] else "offline"
            segs.append(build_segment(start_date, logs[0]["timestamp_utc"], previous_status))
        else:
            segs.append(build_segment(start_date, logs[0]["timestamp_utc"], "online"))

    for i, current_log in enumerate(logs):
        current_time = current_log["timestamp_utc"]
        current_status = "online" if current_log["online"] else "offline"
        next_time = logs[i + 1]["timestamp_utc"] if i + 1 < len(logs) else end_date

        if next_time <= current_time:
            continue

        duration_seconds = (next_time - current_time).total_seconds()
        duration_str = (
            f"{int(duration_seconds // 60)} min"
            if duration_seconds >= 60
            else "meno di 1 min"
        )

        cpu_pre = None
        ram_pre = None
        if current_status == "offline":
            metrics = TelemetryRepository.get_metrics_immediately_before(db, machine_id, current_time)
            cpu_pre = metrics["cpu"]
            ram_pre = metrics["ram"]
            disconn.append({
                "start": current_time.strftime("%d/%m %H:%M"),
                "dur": duration_str,
                "cpu": cpu_pre,
                "ram": ram_pre
            })

        segs.append(
            build_segment(
                current_time,
                next_time,
                current_status,
                cpu_pre,
                ram_pre,
                duration_str if current_status == "offline" else None,
            )
        )

    return {"segs": segs, "disconn": disconn}