# telemetry.py
from typing import TYPE_CHECKING
from datetime import datetime
from typing import List, Optional
from sqlalchemy import String, Integer, Float, Boolean, ForeignKey, DateTime
from sqlalchemy.orm import Mapped, mapped_column, relationship
from backend.model.assets import Base

if TYPE_CHECKING:
    from backend.model.assets import Machine

class EdgeClientStatus(Base):
    """Stato di Connettività Edge (Tabella: public.edge_client_status)"""
    __tablename__ = "edge_client_status"
    __table_args__ = {"schema": "public"}

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    # Aggiunto index=True per velocizzare il calcolo della disponibilità %
    id_machine: Mapped[int] = mapped_column(Integer, ForeignKey("public.machine.id"), index=True, nullable=False)
    value: Mapped[bool] = mapped_column(Boolean, nullable=False)
    # Aggiunto index=True per scansione rapida delle finestre temporali
    timestamp_utc: Mapped[datetime] = mapped_column(DateTime(timezone=False), index=True, nullable=False)

    machine: Mapped["Machine"] = relationship("Machine", back_populates="edge_client_statuses")


class TelemetryDataSender(Base):
    """Tracciamento Ingestione File Parquet per la Heatmap (Tabella: public.telemetry_data_sender)"""
    __tablename__ = "telemetry_data_sender"
    __table_args__ = {"schema": "public"}

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    id_machine: Mapped[int] = mapped_column(Integer, ForeignKey("public.machine.id"), index=True, nullable=False)
    event_subtype: Mapped[str] = mapped_column(String(40), nullable=False, index=True)
    parquet_subfolder: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    parquet_filename: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    rows_count: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    # Aggiunto index=True fondamentale per estrarre le righe scritte nei blocchi da 2 min
    processing_timestamp_utc: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=False), index=True, nullable=True)

    machine: Mapped["Machine"] = relationship("Machine", back_populates="telemetry_data_senders")


class TelemetryIgnitionStats(Base):
    """Metriche SCADA/Ignition (Tabella: public.telemetry_ignition_stats)"""
    __tablename__ = "telemetry_ignition_stats"
    __table_args__ = {"schema": "public"}

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    id_machine: Mapped[int] = mapped_column(Integer, ForeignKey("public.machine.id"), index=True, nullable=False)
    timestamp_utc: Mapped[datetime] = mapped_column(DateTime(timezone=False), index=True, nullable=False)
    process_cpu_load_percent: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    jvm_memory_percent: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    db_status: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)

    machine: Mapped["Machine"] = relationship("Machine", back_populates="telemetry_ignition_stats")


class TelemetryPcStats(Base):
    """Diagnostica Hardware IPC (Tabella: public.telemetry_pc_stats)"""
    __tablename__ = "telemetry_pc_stats"
    __table_args__ = {"schema": "public"}

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    id_machine: Mapped[int] = mapped_column(Integer, ForeignKey("public.machine.id"), index=True, nullable=False)
    timestamp_utc: Mapped[datetime] = mapped_column(DateTime(timezone=False), index=True, nullable=False)
    cpu_percent: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    memory_percent: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    disk_percent: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    os_name: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)

    machine: Mapped["Machine"] = relationship("Machine", back_populates="telemetry_pc_stats")