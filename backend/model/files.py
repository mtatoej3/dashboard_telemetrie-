from datetime import datetime
from typing import List, Optional
from sqlalchemy import String, Integer, Float, Boolean, ForeignKey, DateTime, CheckConstraint, JSON
from sqlalchemy.orm import Mapped, mapped_column, relationship
from backend.model.assets import Base, Machine
    
class FileExcel(Base):
    """Mappatura dei log dei file Excel caricati (Tabella: public.file_excel)"""
    __tablename__ = "file_excel"
    __table_args__ = {"schema": "public"}

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    original_filename: Mapped[str] = mapped_column(String(200), nullable=False)
    customer_name: Mapped[str] = mapped_column(String(100), nullable=False)
    file_version: Mapped[int] = mapped_column(Integer, nullable=False)
    file_date: Mapped[str] = mapped_column(String(8), nullable=False)
    total_tags: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    total_stops: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    total_rejects: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    total_latched: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    input_blob_path: Mapped[str] = mapped_column(String(500), nullable=False)
    azure_container: Mapped[str] = mapped_column(String(100), nullable=False)
    processing_status: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    error_message: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    uploaded_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    processed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    uploaded_by: Mapped[str] = mapped_column(String(100), nullable=False)
    iot_transfer_status: Mapped[Optional[str]] = mapped_column(String(30), nullable=True)
    iot_sent_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    iot_delivered_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    iot_error_message: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    iot_message_id: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    id_machine: Mapped[int] = mapped_column(Integer, ForeignKey("public.machine.id", ondelete="CASCADE"), nullable=False)

    machine: Mapped["Machine"] = relationship("Machine", back_populates="files_excel")
    generated_files: Mapped[List["GeneratedFiles"]] = relationship(
        "GeneratedFiles", back_populates="file_excel", cascade="all, delete-orphan"
    )


class GeneratedFiles(Base):
    """Mappatura dei file generati dall'elaborazione (Tabella: public.generated_files)"""
    __tablename__ = "generated_files"
    __table_args__ = {"schema": "public"}

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    file_excel_id: Mapped[int] = mapped_column(Integer, ForeignKey("public.file_excel.id", ondelete="CASCADE"), nullable=False)
    file_type: Mapped[str] = mapped_column(String(50), nullable=False)
    file_size: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)

    file_excel: Mapped["FileExcel"] = relationship("FileExcel", back_populates="generated_files")