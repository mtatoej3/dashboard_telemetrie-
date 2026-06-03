from typing import List
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from backend.service import telemetry_service
from backend.database.connection import get_db

from backend.controller.dto.telemetry_dto import (
    ChunkTelemetryDTO,
    TelemetryStatsSeriesDTO,
    TelemetryIgnitionResponseDTO,
    ConnectionHistoryResponseDTO,
    HealthScoreDTO
)
from backend.repository.telemetry_repo import TelemetryRepository
from backend.repository.assests_repo import AssetRepository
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
    if not AssetRepository.machine_exists(db, machine_id=id_machine):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Macchina non trovata")
    return telemetry_service.get_heatmap_service(db=db, machine_id=id_machine, target_date=target_date)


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
    if not AssetRepository.machine_exists(db, machine_id=id_machine):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Macchina non trovata")
    return telemetry_service.get_pc_stats_summary_service(
        db=db, machine_id=id_machine, target_date=target_date, range_type=range_type
    )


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
    if not AssetRepository.machine_exists(db, machine_id=id_machine):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Macchina non trovata")
    return telemetry_service.get_connection_history_service(
        db=db, machine_id=id_machine, target_date=target_date, range_type=range_type
    )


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
    if not AssetRepository.machine_exists(db, machine_id=id_machine):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Macchina non trovata")
    return telemetry_service.get_ignition_stats_service(
        db=db, machine_id=id_machine, target_date=target_date, range_type=range_type
    )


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
    if not AssetRepository.machine_exists(db, machine_id=id_machine):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Macchina non trovata")
    return telemetry_service.get_health_score_service(
        db=db, machine_id=id_machine, target_date=target_date, range_type=range_type
    )