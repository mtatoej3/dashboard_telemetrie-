from typing import List
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from datetime import datetime, timedelta

# Importiamo la connessione al DB, il DTO (Schema) e la Repository
from backend.database.connection import get_db
from backend.controller.dto.telemetry_dto import (
    ChunkTelemetryDTO,
    TelemetryStatsSeriesDTO,
    TelemetryIgnitionResponseDTO,
    ConnectionHistoryResponseDTO,
    HealthScoreDTO
)
from backend.repository.telemetry_repo import TelemetryRepository
from backend.service.telemetry_service import get_machine_connection_timeline_service

router = APIRouter(tags=["Telemetry"])

@router.get(
    "/telemetry/heatmap", 
    response_model=List[ChunkTelemetryDTO],
    status_code=status.HTTP_200_OK
)
def get_heatmap_data(
    id_machine: int = Query(..., description="ID della macchina da analizzare (es. 34)", example=34),
    target_date: str = Query(..., description="Data di fine del range a 24 ore (Formato: YYYY-MM-DD HH:MM:SS)", example="2026-05-19 00:00:00"),
    db: Session = Depends(get_db)
):
    """
    Resta in ascolto su /api/v1/telemetry/heatmap.
    Restituisce la timeline a risoluzione 2 minuti delle ultime 24 ore per mappare la heatmap nel FE.
    """
    # 1. Validazione del formato della data stringa in ingresso
    try:
        parsed_date = datetime.strptime(target_date, "%Y-%m-%d %H:%M:%S")
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, 
            detail="Formato data errato. Usa rigorosamente il formato 'YYYY-MM-DD HH:MM:SS'"
        )

    # 2. Esecuzione della query custom direttamente dalla Repository
    try:
        data_from_db = TelemetryRepository.get_telemetry_timeline_for_heatmap(
            db=db, 
            machine_id=id_machine, 
            target_date=parsed_date
        )
        return data_from_db
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, 
            detail=str(e)
        )

@router.get(
    "/telemetry/stats-summary", 
    response_model=TelemetryStatsSeriesDTO,
    status_code=status.HTTP_200_OK
)
def get_pc_stats_summary_graph(
    id_machine: int = Query(..., example=34),
    target_date: str = Query(..., description="Data di riferimento YYYY-MM-DD", example="2026-05-25"),
    range_type: str = Query(..., description="Range: 24h, 7d, 14d", example="24h"),
    db: Session = Depends(get_db)
):
    """
    Resta in ascolto su /api/v1/telemetry/stats-summary.
    Ritorna la media globale del periodo nel formato a serie separate per i grafici.
    """
    # 1. Parsifica la data e forzala alla mezzanotte del giorno (00:00:00)
    try:
        base_date = datetime.strptime(target_date, "%Y-%m-%d").replace(hour=0, minute=0, second=0, microsecond=0)
    except ValueError:
        try:
            # Fallback se il FE passa anche l'orario completo
            base_date = datetime.strptime(target_date, "%Y-%m-%d %H:%M:%S").replace(hour=0, minute=0, second=0, microsecond=0)
        except ValueError:
            raise HTTPException(status_code=400, detail="Formato data errato. Usa YYYY-MM-DD")

    # 2. Definisci l'intervallo in base al range selezionato
    if range_type == "24h":
        start_date = base_date
        end_date = base_date + timedelta(days=1)
    elif range_type == "7d":
        start_date = base_date - timedelta(days=7)
        end_date = base_date + timedelta(days=1)
    elif range_type == "14d":
        start_date = base_date - timedelta(days=14)
        end_date = base_date + timedelta(days=1)
    else:
        raise HTTPException(status_code=400, detail="range_type non valido. Usa '24h', '7d' o '14d'")

    try:
        # 3. Estrai i dati per il periodo
        records = TelemetryRepository.get_pc_stats_time_series(
            db=db, machine_id=id_machine, start_date=start_date, end_date=end_date
        )
        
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
            n_days = 7 if range_type == "7d" else 14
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
            "disk_series": disk_series
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))




@router.get(
    "/telemetry/connection-history",
    response_model=ConnectionHistoryResponseDTO,
    status_code=status.HTTP_200_OK
)
def get_connection_history(
    id_machine: int = Query(..., example=34),
    target_date: str = Query(..., description="Data di riferimento YYYY-MM-DD", example="2026-05-25"),
    range_type: str = Query(..., description="24h, 7d, 14d", example="24h"),
    db: Session = Depends(get_db)
):
    """
    Resta in ascolto su /api/v1/telemetry/connection-history.
    Ritorna la timeline dello storico connessioni con segmenti online/offline e le disconnessioni rilevate.
    """
    try:
        base_date = datetime.strptime(target_date, "%Y-%m-%d").replace(hour=0, minute=0, second=0, microsecond=0)
    except ValueError:
        try:
            base_date = datetime.strptime(target_date, "%Y-%m-%d %H:%M:%S").replace(hour=0, minute=0, second=0, microsecond=0)
        except ValueError:
            raise HTTPException(status_code=400, detail="Formato data errato. Usa YYYY-MM-DD")

    if range_type == "24h":
        start_date = base_date
        end_date = base_date + timedelta(days=1)
    elif range_type == "7d":
        start_date = base_date - timedelta(days=7)
        end_date = base_date + timedelta(days=1)
    elif range_type == "14d":
        start_date = base_date - timedelta(days=14)
        end_date = base_date + timedelta(days=1)
    else:
        raise HTTPException(status_code=400, detail="range_type non valido. Usa '24h', '7d' o '14d'")

    try:
        return get_machine_connection_timeline_service(
            db=db,
            machine_id=id_machine,
            start_date=start_date,
            end_date=end_date,
            range_type=range_type
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get(
    "/telemetry/ignition-stats",
    response_model=TelemetryIgnitionResponseDTO,
    status_code=status.HTTP_200_OK
)
def get_ignition_stats_dashboard(
    id_machine: int = Query(..., example=34),
    target_date: str = Query(..., example="2026-05-25"),
    range_type: str = Query(..., description="24h, 7d, 14d", example="24h"),
    db: Session = Depends(get_db)
):
    """
    Resta in ascolto su /api/v1/telemetry/ignition-stats.
    Ritorna le serie temporali per i grafici e i dati aggregati per le card sottostanti.
    """
    # 1. Calcolo del tempo (Forzato a mezzanotte come concordato)
    try:
        base_date = datetime.strptime(target_date, "%Y-%m-%d").replace(hour=0, minute=0, second=0, microsecond=0)
    except ValueError:
        raise HTTPException(status_code=400, detail="Formato data errato. Usa YYYY-MM-DD")

    if range_type == "24h":
        start_date = base_date
        end_date = base_date + timedelta(days=1)
    elif range_type == "7d":
        start_date = base_date - timedelta(days=7)
        end_date = base_date + timedelta(days=1)
    elif range_type == "14d":
        start_date = base_date - timedelta(days=14)
        end_date = base_date + timedelta(days=1)
    else:
        raise HTTPException(status_code=400, detail="range_type non valido. Usa '24h', '7d' o '14d'")

    try:
        # 2. Recupero dati dalla repo
        timeline = TelemetryRepository.get_ignition_timeline(db, id_machine, start_date, end_date)
        aggregates = TelemetryRepository.get_ignition_aggregates(db, id_machine, start_date, end_date)
        
        # 3. Trasformazione dei dati in vettori/serie per il grafico temporale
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
                timestamps.append(bucket_time.strftime("%Y-%m-%d %H:%M:%S"))
                
                b = buckets[i]
                cpu_series.append(round(sum(b["cpu"])/len(b["cpu"]), 2) if b["cpu"] else 0.0)
                jvm_series.append(round(sum(b["jvm"])/len(b["jvm"]), 2) if b["jvm"] else 0.0)

        elif range_type in ["7d", "14d"]:
            n_days = 7 if range_type == "7d" else 14
            buckets = {i: {"cpu": [], "jvm": []} for i in range(n_days)}
            
            for r in timeline:
                if r.timestamp_utc:
                    day_idx = (r.timestamp_utc.date() - start_date.date()).days
                    if 0 <= day_idx < n_days:
                        if r.process_cpu_load_percent is not None: buckets[day_idx]["cpu"].append(r.process_cpu_load_percent)
                        if r.jvm_memory_percent is not None: buckets[day_idx]["jvm"].append(r.jvm_memory_percent)
                        
            for i in range(n_days):
                bucket_date = start_date + timedelta(days=i)
                timestamps.append(bucket_date.strftime("%Y-%m-%d %H:%M:%S"))
                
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
        raise HTTPException(status_code=500, detail=str(e))

@router.get(
    "/telemetry/health-score",
    response_model=HealthScoreDTO,
    status_code=status.HTTP_200_OK
)
def get_health_score(
    id_machine: int = Query(..., example=34),
    target_date: str = Query(..., description="Reference Date YYYY-MM-DD", example="2026-05-25"),
    range_type: str = Query(..., description="24h, 7d, 14d", example="24h"),
    db: Session = Depends(get_db)
):
    """
    Listens on /api/v1/telemetry/health-score.
    Returns the calculated health score of the machine.
    """
    try:
        base_date = datetime.strptime(target_date, "%Y-%m-%d").replace(hour=0, minute=0, second=0, microsecond=0)
    except ValueError:
        try:
            base_date = datetime.strptime(target_date, "%Y-%m-%d %H:%M:%S").replace(hour=0, minute=0, second=0, microsecond=0)
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid date format. Use YYYY-MM-DD")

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
        raise HTTPException(status_code=400, detail="Invalid range_type")

    try:
        total_minutes = days * 1440
        expected_chunks = total_minutes // 2

        chunks = TelemetryRepository.get_telemetry_for_health_score(db, id_machine, start_date, end_date)
        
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
        pc_stats = TelemetryRepository.get_pc_stats_average_summary(db, id_machine, start_date, end_date)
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
        raise HTTPException(status_code=500, detail=str(e))