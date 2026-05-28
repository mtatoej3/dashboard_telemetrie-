# backend/schemas/assets.py
from pydantic import BaseModel, ConfigDict, Field

# DTO per il primo livello della cascata: il Dropdown del Cliente
class CustomerDropdownResponse(BaseModel):
    id: int = Field(..., description="ID interno del cliente sul database")
    name: str = Field(..., description="Nome del cliente da mostrare nella label del dropdown")

    # Questo permette a FastAPI di convertire automaticamente i dizionari o i record della query in questo DTO
    model_config = ConfigDict(from_attributes=True)


# DTO per il secondo livello della cascata: il Dropdown della Macchina filtrata
class MachineDropdownResponse(BaseModel):
    id: int = Field(..., description="ID interno della macchina sul database")
    machine_id: str = Field(..., description="Codice/Nome identificativo della macchina da mostrare nel dropdown")

    model_config = ConfigDict(from_attributes=True)

class AllMachinesDropdownResponse(BaseModel):
    id: int = Field(..., description="ID interno della macchina sul database")
    machine_id: str = Field(..., description="Codice macchina")
    customer_name: str = Field(..., description="Nome del cliente a cui appartiene")
    
    model_config = ConfigDict(from_attributes=True)