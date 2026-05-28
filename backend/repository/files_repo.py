from typing import Any, Dict, Optional
from sqlalchemy import select, and_, or_
from sqlalchemy.orm import Session

from backend.model.files import FileExcel


class FilesRepository:

    @staticmethod
    def get_excel_config_by_machine_and_date(
        db: Session,
        machine_id: int,
        target_date: str
    ) -> Optional[Dict[str, Any]]:
        """
        Recupera la configurazione Excel per la macchina e il giorno specificato.
        Cerca sia il formato YYYYMMDD che il formato YYYY-MM-DD, per compatibilità.
        """
        normalized_date = target_date.replace('-', '')

        query = (
            select(
                FileExcel.file_version.label('file_version'),
                FileExcel.file_date.label('file_date'),
                FileExcel.name.label('name'),
                FileExcel.original_filename.label('original_filename'),
                FileExcel.uploaded_at.label('uploaded_at'),
                FileExcel.uploaded_by.label('uploaded_by'),
                FileExcel.customer_name.label('customer_name')
            )
            .where(
                and_(
                    FileExcel.id_machine == machine_id,
                    or_(
                        FileExcel.file_date == normalized_date,
                        FileExcel.file_date == target_date
                    )
                )
            )
            .order_by(FileExcel.uploaded_at.desc())
        )

        result = db.execute(query).first()
        if result is None:
            return None

        return dict(zip(query.exported_columns.keys(), result))
