from datetime import datetime
from typing import Optional
from pydantic import BaseModel


class FileConfigVersionDTO(BaseModel):
    file_version: int
    file_date: str
    name: Optional[str] = None
    original_filename: Optional[str] = None
    uploaded_at: Optional[datetime] = None
    uploaded_by: Optional[str] = None
    customer_name: Optional[str] = None

    class Config:
        from_attributes = True
