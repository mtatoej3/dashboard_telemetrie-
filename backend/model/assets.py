# assets.py
from typing import TYPE_CHECKING
from datetime import datetime
from typing import List, Optional
from sqlalchemy import String, Integer, ForeignKey, DateTime, func
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship


if TYPE_CHECKING:
    from backend.model.files import FileExcel
    from backend.model.alerts import Alert, MachineAlertRule
    from backend.model.telemetry import (
        EdgeClientStatus,
        TelemetryDataSender,
        TelemetryIgnitionStats,
        TelemetryPcStats,
    )



class Base(DeclarativeBase):
    """Classe base dichiarativa comune a tutta l'applicazione."""
    pass


class Customer(Base):
    """Modello Cliente (Tabella: public.customer)"""
    __tablename__ = "customer"
    __table_args__ = {"schema": "public"}

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(50), nullable=False, unique=True)
    adx_database: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    modified_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    plants: Mapped[List["Plant"]] = relationship(
        "Plant", back_populates="customer", cascade="all, delete-orphan"
    )


class Plant(Base):
    """Modello Sede / Impianto (Tabella: public.plant)"""
    __tablename__ = "plant"
    __table_args__ = {"schema": "public"}

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(50), nullable=False)
    city: Mapped[str] = mapped_column(String(50), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    modified_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    customer_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("public.customer.id", ondelete="CASCADE"), nullable=False
    )

    customer: Mapped["Customer"] = relationship("Customer", back_populates="plants")
    machines: Mapped[List["Machine"]] = relationship(
        "Machine", back_populates="plant", cascade="all, delete-orphan"
    )


class Machine(Base):
    """Modello Macchina (Tabella: public.machine)"""
    __tablename__ = "machine"
    __table_args__ = {"schema": "public"}

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(50), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    modified_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    machine_id: Mapped[Optional[str]] = mapped_column(String(50), nullable=True, unique=True    )
    iot_device_id: Mapped[Optional[str]] = mapped_column(String(255), nullable=True, unique=True)
    plant_id: Mapped[int] = mapped_column(Integer, ForeignKey("public.plant.id", ondelete="CASCADE"), nullable=False)

    plant: Mapped["Plant"] = relationship("Plant", back_populates="machines")
    
    # Gestione File Excel Log
    
    files_excel: Mapped[List["FileExcel"]] = relationship("FileExcel", back_populates="machine", cascade="all, delete-orphan")
    
    # Relazioni di Telemetria e Alert risolte via stringa (Zero conflitti di import circolare)
    
    edge_client_statuses: Mapped[List["EdgeClientStatus"]] = relationship("EdgeClientStatus", back_populates="machine")
    
    telemetry_data_senders: Mapped[List["TelemetryDataSender"]] = relationship("TelemetryDataSender", back_populates="machine")
    
    telemetry_ignition_stats: Mapped[List["TelemetryIgnitionStats"]] = relationship("TelemetryIgnitionStats", back_populates="machine")
    
    telemetry_pc_stats: Mapped[List["TelemetryPcStats"]] = relationship("TelemetryPcStats", back_populates="machine")
    
    alerts: Mapped[List["Alert"]] = relationship("Alert", back_populates="machine")
    
    alert_rules: Mapped[List["MachineAlertRule"]] = relationship("MachineAlertRule", back_populates="machine")