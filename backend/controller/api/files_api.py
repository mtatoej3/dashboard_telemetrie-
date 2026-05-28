from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from backend.database.connection import get_db
from backend.controller.dto.files_dto import FileConfigVersionDTO
from backend.repository.files_repo import FilesRepository

router = APIRouter(tags=["Files"])

@router.get(
    "/files/config-version",
    response_model=FileConfigVersionDTO,
    status_code=status.HTTP_200_OK
)
def get_file_config_version(
    id_machine: int = Query(..., example=34),
    target_date: str = Query(..., description="Data della configurazione in formato YYYY-MM-DD", example="2026-05-28"),
    db: Session = Depends(get_db)
):
    """
    Resta in ascolto su /api/v1/files/config-version.
    Restituisce la versione del file Excel relativo alla configurazione del giorno selezionato.
    """
    try:
        file_config = FilesRepository.get_excel_config_by_machine_and_date(
            db=db,
            machine_id=id_machine,
            target_date=target_date
        )
        if file_config is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Configurazione Excel non trovata per la macchina e la data selezionata"
            )
        return file_config
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))
