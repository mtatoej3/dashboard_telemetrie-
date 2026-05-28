from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

# Importiamo la connessione al DB, i DTO e il Service
from backend.database.connection import get_db
from backend.controller.dto.assests_dto import CustomerDropdownResponse, MachineDropdownResponse, AllMachinesDropdownResponse
from backend.service.assests_service import AssetService

router = APIRouter(tags=["Asset Selector"])

@router.get(
    "/assets/customers-dropdown", 
    response_model=List[CustomerDropdownResponse],
    status_code=status.HTTP_200_OK
)
def get_customers_for_dropdown(db: Session = Depends(get_db)):
    """
    Resta in ascolto su /api/v1/assets/customers-dropdown.
    """
    try:
        data_from_db = AssetService.get_customer_dropdown_list(db)
        return data_from_db
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get(
    "/assets/customers/{customer_id}/machines-dropdown", 
    response_model=List[MachineDropdownResponse],
    status_code=status.HTTP_200_OK
)
def get_machines_for_customer_dropdown(customer_id: int, db: Session = Depends(get_db)):
    """
    Resta in ascolto su /api/v1/assets/customers/{customer_id}/machines-dropdown.
    """
    try:
        data_from_db = AssetService.get_machines_by_customer_dropdown(db, customer_id=customer_id)
        return data_from_db
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get(
    "/assets/all-machines-dropdown", 
    response_model=List[AllMachinesDropdownResponse],
    status_code=status.HTTP_200_OK
)
def get_all_machines_dropdown(db: Session = Depends(get_db)):
    """
    Resta in ascolto su /api/v1/assets/all-machines-dropdown.
    """
    try:
        data_from_db = AssetService.get_all_machines_dropdown(db)
        return data_from_db
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))