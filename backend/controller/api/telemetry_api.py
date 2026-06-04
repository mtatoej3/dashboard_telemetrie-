from typing import List
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from backend.service import telemetry_service
from backend.database.connection import get_db

from backend.controller.dto.telemetry_dto import (
    ChunkTelemetryDTO,
    TelemetryStatsSeriesDTO,
    TelemetryIgnitionResponseDTO,
)
from backend.repository.assests_repo import AssetRepository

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
    start: str = Query(None, description="Inizio finestra di zoom (opzionale, YYYY-MM-DD HH:MM:SS / ISO)"),
    end: str = Query(None, description="Fine finestra di zoom (opzionale, YYYY-MM-DD HH:MM:SS / ISO)"),
    db: Session = Depends(get_db)
):
    """
    Resta in ascolto su /api/v1/telemetry/stats-summary.
    Senza start/end: media oraria del giorno selezionato (24 punti).
    Con start/end: zoom sulla finestra indicata, con bucket adattivo.
    """
    if not AssetRepository.machine_exists(db, machine_id=id_machine):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Macchina non trovata")
    return telemetry_service.get_pc_stats_summary_service(
        db=db, machine_id=id_machine, target_date=target_date, start=start, end=end
    )


@router.get(
    "/telemetry/ignition-stats",
    response_model=TelemetryIgnitionResponseDTO,
    status_code=status.HTTP_200_OK
)
def get_ignition_stats_dashboard(
    id_machine: int = Query(..., example=34),
    target_date: str = Query(..., example="2026-05-25"),
    start: str = Query(None, description="Inizio finestra di zoom (opzionale, YYYY-MM-DD HH:MM:SS / ISO)"),
    end: str = Query(None, description="Fine finestra di zoom (opzionale, YYYY-MM-DD HH:MM:SS / ISO)"),
    db: Session = Depends(get_db)
):
    """
    Resta in ascolto su /api/v1/telemetry/ignition-stats.
    Senza start/end: serie oraria del giorno (24 punti).
    Con start/end: zoom sulla finestra indicata, con bucket adattivo.
    """
    if not AssetRepository.machine_exists(db, machine_id=id_machine):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Macchina non trovata")
    return telemetry_service.get_ignition_stats_service(
        db=db, machine_id=id_machine, target_date=target_date, start=start, end=end
    )
