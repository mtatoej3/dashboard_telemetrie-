from datetime import datetime, timedelta
from typing import List, Dict, Any, Sequence
from sqlalchemy.orm import Session
from sqlalchemy import select, and_, case, func

from backend.model.telemetry import TelemetryPcStats, TelemetryIgnitionStats, TelemetryDataSender

class TelemetryRepository:
    
    @staticmethod
    def get_pc_stats_selective(
        db: Session, 
        machine_id: int, 
        start: datetime, 
        end: datetime, 
        columns: List[str] #  Qui passo i campi che vogliamo Es: ["cpu_percent", "disk_usage_percent"]
    ) -> List[Dict[str, Any]]:
        """
        Estrae solo gli attributi selezionati delle PC Stats per ottimizzare il carico.
        Ritorna una lista di dizionari con i soli dati richiesti + il timestamp.
        """
        # Il timestamp serve sempre per i grafici, lo includiamo di default
        entities = [TelemetryPcStats.timestamp_utc]
        
        # Mappiamo dinamicamente le stringhe passate sulle colonne del modello SQLAlchemy
        for col_name in columns:
            if hasattr(TelemetryPcStats, col_name):
                entities.append(getattr(TelemetryPcStats, col_name))
        
        # Eseguiamo la select mirata (genera una query SQL del tipo: SELECT timestamp_utc, cpu_percent FROM ...)
        query = (
            select(*entities)
            .where(
                and_(
                    TelemetryPcStats.id_machine == machine_id,
                    TelemetryPcStats.timestamp_utc >= start,
                    TelemetryPcStats.timestamp_utc <= end
                )
            )
            .order_by(TelemetryPcStats.timestamp_utc.asc())
        )
        
        result = db.execute(query).all()
        
        # Trasformiamo il risultato (lista di tuple) in una lista di dizionari puliti per il DTO
        # result._fields contiene i nomi delle colonne selezionate (es. 'timestamp_utc', 'cpu_percent')
        return [dict(zip(query.exported_columns.keys(), row)) for row in result]


    @staticmethod
    def get_ignition_stats_selective(
        db: Session, 
        machine_id: int, 
        start: datetime, 
        end: datetime, 
        columns: List[str] # Es: ["process_cpu_load_percent", "db_status"]
    ) -> List[Dict[str, Any]]:
        """
        Estrae solo gli attributi selezionati per le Ignition Stats.
        """
        entities = [TelemetryIgnitionStats.timestamp_utc]
        
        for col_name in columns:
            if hasattr(TelemetryIgnitionStats, col_name):
                entities.append(getattr(TelemetryIgnitionStats, col_name))
                
        query = (
            select(*entities)
            .where(
                and_(
                    TelemetryIgnitionStats.id_machine == machine_id,
                    TelemetryIgnitionStats.timestamp_utc >= start,
                    TelemetryIgnitionStats.timestamp_utc <= end
                )
            )
            .order_by(TelemetryIgnitionStats.timestamp_utc.asc())
        )
        
        result = db.execute(query).all()
        return [dict(zip(query.exported_columns.keys(), row)) for row in result]

    @staticmethod
    def get_telemetry_timeline_for_heatmap(
        db: Session,
        machine_id: int,
        target_date: datetime
    ) -> List[Dict[str, Any]]:
        """
        Recupera la timeline sequenziale dei chunk Parquet nelle 24 ore per la Heatmap.
        Genera la colonna dinamica 'condition' e ordina in modo cronologico (ASC).
        """
        # Costruiamo il CASE WHEN per gestire la classificazione corretta: Scritto (OK), Vuoto, Mancante
        condition_case = case(
            (and_(TelemetryDataSender.parquet_filename.is_not(None), TelemetryDataSender.rows_count > 0), 'OK'),
            (and_(TelemetryDataSender.parquet_filename.is_not(None), TelemetryDataSender.rows_count == 0), 'VUOTO'),
            (and_(TelemetryDataSender.parquet_filename.is_(None), TelemetryDataSender.rows_count == 0), 'MANCANTE'),
            else_='SCONOSCIUTO'
        ).label("condition")

        # Selezioniamo le colonne mappandole con le chiavi richieste dal DTO
        query = (
            select(
                TelemetryDataSender.parquet_filename.label("filename"),
                TelemetryDataSender.rows_count.label("rows"),
                TelemetryDataSender.processing_timestamp_utc.label("time_bucket"),
                condition_case
            )
            .where(
                and_(
                    TelemetryDataSender.id_machine == machine_id,
                    TelemetryDataSender.processing_timestamp_utc >= target_date - timedelta(hours=24),
                    TelemetryDataSender.processing_timestamp_utc <= target_date,
                    TelemetryDataSender.event_subtype.in_(["data_sender_parquet_chunk", "data_sender_parquet_uploaded"])
                )
            )
            .order_by(TelemetryDataSender.processing_timestamp_utc.asc())
        )

        result = db.execute(query).all()
        return [dict(zip(query.exported_columns.keys(), row)) for row in result]

    @staticmethod
    def get_pc_stats_time_series(
        db: Session, 
        machine_id: int, 
        start_date: datetime, 
        end_date: datetime
    ) -> Sequence[TelemetryPcStats]:
        """
        Recupera tutti i record di pc_stats nel periodo, per permettere 
        il bucketing orario o giornaliero lato controller.
        """
        query = select(TelemetryPcStats).where(
            and_(
                TelemetryPcStats.id_machine == machine_id,
                TelemetryPcStats.timestamp_utc >= start_date,
                TelemetryPcStats.timestamp_utc < end_date
            )
        ).order_by(TelemetryPcStats.timestamp_utc)
        return db.execute(query).scalars().all()



    @staticmethod
    def get_ignition_timeline(
        db: Session, machine_id: int, start_date: datetime, end_date: datetime
    ) -> Sequence[TelemetryIgnitionStats]:
        """Estrae i dati storici sequenziali per le linee del grafico"""
        query = (
            select(TelemetryIgnitionStats)
            .where(
                and_(
                    TelemetryIgnitionStats.id_machine == machine_id,
                    TelemetryIgnitionStats.timestamp_utc >= start_date,
                    TelemetryIgnitionStats.timestamp_utc <= end_date
                )
            )
            .order_by(TelemetryIgnitionStats.timestamp_utc.asc())
        )
        return db.execute(query).scalars().all()

    @staticmethod
    def get_ignition_aggregates(
        db: Session, machine_id: int, start_date: datetime, end_date: datetime
    ) -> Dict[str, Any]:
        """Calcola min, max e media per le card di CPU e JVM Memory"""
        query = (
            select(
                func.min(TelemetryIgnitionStats.process_cpu_load_percent).label("min_cpu"),
                func.max(TelemetryIgnitionStats.process_cpu_load_percent).label("max_cpu"),
                func.avg(TelemetryIgnitionStats.process_cpu_load_percent).label("avg_cpu"),
                func.min(TelemetryIgnitionStats.jvm_memory_percent).label("min_jvm"),
                func.max(TelemetryIgnitionStats.jvm_memory_percent).label("max_jvm"),
                func.avg(TelemetryIgnitionStats.jvm_memory_percent).label("avg_jvm")
            )
            .where(
                and_(
                    TelemetryIgnitionStats.id_machine == machine_id,
                    TelemetryIgnitionStats.timestamp_utc >= start_date,
                    TelemetryIgnitionStats.timestamp_utc <= end_date
                )
            )
        )
        res = db.execute(query).first()
        
        # Default se mancano dati nel periodo
        if not res or res.min_cpu is None:
            default_card = {"min": 0.0, "max": 0.0, "avg": 0.0}
            return {"cpu": default_card, "jvm": default_card}
            
        return {
            "cpu": {"min": round(float(res.min_cpu), 2), "max": round(float(res.max_cpu), 2), "avg": round(float(res.avg_cpu), 2)},
            "jvm": {"min": round(float(res.min_jvm), 2), "max": round(float(res.max_jvm), 2), "avg": round(float(res.avg_jvm), 2)}
        }





