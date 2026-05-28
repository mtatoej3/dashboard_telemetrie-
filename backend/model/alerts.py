# alerts.py
from datetime import datetime
from typing import List, Optional, Any
from sqlalchemy import String, Integer, Float, Boolean, ForeignKey, DateTime, CheckConstraint, JSON, Index, UniqueConstraint, text

from sqlalchemy.orm import Mapped, mapped_column, relationship


from backend.model.assets import Base
from typing import TYPE_CHECKING
if TYPE_CHECKING:
    from backend.model.assets import Machine


class AlertType(Base):
    """Tipologia di Allarme (Tabella: public.alert_type)"""
    __tablename__ = "alert_type"
    __table_args__ = (
        CheckConstraint("severity IN ('low', 'medium', 'high', 'critical')", name="ck_alert_type_severity"),
        {"schema": "public"}
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    code: Mapped[str] = mapped_column(String(120), nullable=False, unique=True)
    description: Mapped[str] = mapped_column(String(255), nullable=False)
    severity: Mapped[str] = mapped_column(String(20), index=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=False), nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=False), nullable=False)

    alerts: Mapped[List["Alert"]] = relationship("Alert", back_populates="alert_type")
    rules: Mapped[List["MachineAlertRule"]] = relationship("MachineAlertRule", back_populates="alert_type")


class MachineAlertRule(Base):
    """Regole configurate (Tabella: public.machine_alert_rule)"""
    __tablename__ = "machine_alert_rule"
    __table_args__ = (
        CheckConstraint("status IN ('active', 'resolved')", name="ck_alert_status"),
        Index(
            "uq_alert_active_machine_type",
            "id_machine", "id_alert_type",
            unique=True,
            postgresql_where=text("status = 'active'")
        ),
        {"schema": "public"}
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    id_machine: Mapped[int] = mapped_column(Integer, ForeignKey("public.machine.id"), index=True, nullable=False)
    id_alert_type: Mapped[int] = mapped_column(Integer, ForeignKey("public.alert_type.id"), index=True, nullable=False)
    enabled: Mapped[bool] = mapped_column(Boolean, nullable=False)
    threshold: Mapped[float] = mapped_column(Float, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=False), nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=False), nullable=False)

    machine: Mapped["Machine"] = relationship("Machine", back_populates="alert_rules")
    alert_type: Mapped["AlertType"] = relationship("AlertType", back_populates="rules")
    alerts: Mapped[List["Alert"]] = relationship("Alert", back_populates="machine_alert_rule")


class Alert(Base):
    """Storico degli eventi di allarme (Tabella: public.alert)"""
    __tablename__ = "alert"
    __table_args__ = (
    CheckConstraint("status IN ('active', 'resolved')", name="ck_alert_status"),
    Index(
        "uq_alert_active_machine_type",
        "id_machine", "id_alert_type",
        unique=True,
        postgresql_where=text("status = 'active'")
    ),
    {"schema": "public"}
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    id_machine: Mapped[int] = mapped_column(Integer, ForeignKey("public.machine.id"), index=True, nullable=False)
    id_alert_type: Mapped[int] = mapped_column(Integer, ForeignKey("public.alert_type.id"), index=True, nullable=False)
    id_machine_alert_rule: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("public.machine_alert_rule.id"), index=True, nullable=True
    )
    status: Mapped[str] = mapped_column(String(20), index=True, nullable=False)
    timestamp_start: Mapped[datetime] = mapped_column(DateTime(timezone=False), index=True, nullable=False)
    timestamp_end: Mapped[datetime] = mapped_column(DateTime(timezone=False), index=True, nullable=False)
    comments: Mapped[List[Any]] = mapped_column(JSON, nullable=False)
    saved_by_user: Mapped[bool] = mapped_column(Boolean, index=True, default=False, nullable=False)

    machine: Mapped["Machine"] = relationship("Machine", back_populates="alerts")
    alert_type: Mapped["AlertType"] = relationship("AlertType", back_populates="alerts")
    machine_alert_rule: Mapped[Optional["MachineAlertRule"]] = relationship("MachineAlertRule", back_populates="alerts")