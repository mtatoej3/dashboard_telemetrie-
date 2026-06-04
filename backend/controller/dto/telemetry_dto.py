from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime

class ChunkTelemetryDTO(BaseModel):
    filename: Optional[str] = None
    rows: Optional[int] = 0
    time_bucket: Optional[datetime] = None
    condition: str

    class Config:
        from_attributes = True

class RawStatsDTO(BaseModel):
    min: float
    max: float
    avg: float

class TelemetryStatsSeriesDTO(BaseModel):
    """DTO strutturato a serie separate per i grafici del Frontend"""
    labels: List[str]
    timestamps: List[str]
    cpu_series: List[Optional[float]]
    memory_series: List[Optional[float]]
    disk_series: List[Optional[float]]
    cpu_stats: RawStatsDTO
    memory_stats: RawStatsDTO
    disk_stats: RawStatsDTO
    bucket_minutes: Optional[int] = None

    class Config:
        from_attributes = True

class IgnitionCardStats(BaseModel):
    """Contatori per le card di riepilogo sotto il grafico"""
    min_val: float
    max_val: float
    avg_val: float

class TelemetryIgnitionResponseDTO(BaseModel):
    """DTO completo per il grafico temporale e le card di Ignition"""
    # Serie temporali per il grafico (Asse X e Asse Y)
    timestamps: List[str]
    cpu_series: List[Optional[float]]
    jvm_memory_series: List[Optional[float]]

    # Dati aggregati per le card sotto
    cpu_cards: IgnitionCardStats
    jvm_memory_cards: IgnitionCardStats
    bucket_minutes: Optional[int] = None

    class Config:
        from_attributes = True
