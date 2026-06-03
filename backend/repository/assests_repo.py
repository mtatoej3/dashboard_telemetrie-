from typing import List, Dict, Any, Optional
from sqlalchemy.orm import Session
from sqlalchemy import select, exists

from backend.model.assets import Customer, Plant, Machine


class AssetRepository:

    # ==========================================
    # 1. MODULO CUSTOMER (Clienti)
    # ==========================================
    @staticmethod
    def get_customers_selective(db: Session, columns: List[str]) -> List[Dict[str, Any]]:
        entities = [getattr(Customer, col) for col in columns if hasattr(Customer, col)]
        if not entities:
            return []
        
        query = select(*entities).order_by(Customer.name.asc())
        result = db.execute(query).mappings().all() # .mappings() trasforma le righe in dizionari nativi
        return [dict(row) for row in result]

    @staticmethod
    def get_customer_by_id_selective(db: Session, customer_id: int, columns: List[str]) -> Optional[Dict[str, Any]]:
        """Estrae un singolo cliente per ID, prendendo solo gli attributi scelti."""
        entities = []
        for col_name in columns:
            if hasattr(Customer, col_name):
                entities.append(getattr(Customer, col_name))

        if not entities:
            return None

        query = select(*entities).where(Customer.id == customer_id)
        row = db.execute(query).first()
        return dict(zip(query.exported_columns.keys(), row)) if row else None


    # ==========================================
    # 2. MODULO PLANT (Stabilimenti)
    # ==========================================
    @staticmethod
    def get_plants_by_customer_selective(db: Session, customer_id: int, columns: List[str]) -> List[Dict[str, Any]]:
        """
        Estrae gli stabilimenti di un determinato cliente, filtrando le colonne.
        Es. columns=["id", "name", "city"]
        """
        entities = []
        for col_name in columns:
            if hasattr(Plant, col_name):
                entities.append(getattr(Plant, col_name))

        if not entities:
            return []

        query = select(*entities).where(Plant.customer_id == customer_id).order_by(Plant.name.asc())
        result = db.execute(query).all()
        return [dict(zip(query.exported_columns.keys(), row)) for row in result]


    # ==========================================
    # 3. MODULO MACHINE (Macchine / Linee)
    # ==========================================
    @staticmethod
    def get_machines_by_plant_selective(db: Session, plant_id: int, columns: List[str]) -> List[Dict[str, Any]]:
        """
        Estrae le macchine di un determinato stabilimento filtrando le colonne.
        Es. columns=["id", "machine_id", "iot_device_id"]
        """
        entities = []
        for col_name in columns:
            if hasattr(Machine, col_name):
                entities.append(getattr(Machine, col_name))

        if not entities:
            return []

        query = select(*entities).where(Machine.plant_id == plant_id)
        result = db.execute(query).all()
        return [dict(zip(query.exported_columns.keys(), row)) for row in result]

    @staticmethod
    def machine_exists(db: Session, machine_id: int) -> bool:
        """Verifica se una macchina con l'ID dato esiste nel database."""
        query = select(exists().where(Machine.id == machine_id))
        return db.execute(query).scalar()

    @staticmethod
    def get_machine_by_id_selective(db: Session, machine_id: int, columns: List[str]) -> Optional[Dict[str, Any]]:
        """Dettaglio di una singola macchina per ID con selezione chirurgica dei campi."""
        entities = []
        for col_name in columns:
            if hasattr(Machine, col_name):
                entities.append(getattr(Machine, col_name))

        if not entities:
            return None

        query = select(*entities).where(Machine.id == machine_id)
        row = db.execute(query).first()
        return dict(zip(query.exported_columns.keys(), row)) if row else None

    @staticmethod
    def get_machine_by_iot_id_selective(db: Session, iot_device_id: str, columns: List[str]) -> Optional[Dict[str, Any]]:
        """Risolve la macchina partendo dal codice hardware IoT, estraendo solo i campi utili."""
        entities = []
        for col_name in columns:
            if hasattr(Machine, col_name):
                entities.append(getattr(Machine, col_name))

        if not entities:
            return None

        query = select(*entities).where(Machine.iot_device_id == iot_device_id)
        row = db.execute(query).first()
        return dict(zip(query.exported_columns.keys(), row)) if row else None

    @staticmethod
    def get_machines_by_customer_selective(db: Session, customer_id: int, columns: List[str]) -> List[Dict[str, Any]]:
        """Spostiamo la logica di JOIN qui nella Repository, dove risiede l'accesso ai dati"""
        entities = [getattr(Machine, col) for col in columns if hasattr(Machine, col)]
        if not entities:
            return []
            
        # Costruiamo la query corretta con la JOIN su Plant
        query = (
            select(*entities)
            .join(Plant, Machine.plant_id == Plant.id)
            .where(Plant.customer_id == customer_id)
        )
        result = db.execute(query).mappings().all()
        return [dict(row) for row in result]

    @staticmethod
    def get_all_machines_with_customer(db: Session) -> List[Dict[str, Any]]:
        """Restituisce tutte le macchine con il nome del cliente per un unico dropdown"""
        query = (
            select(Machine.id, Machine.machine_id, Customer.name.label('customer_name'))
            .join(Plant, Machine.plant_id == Plant.id)
            .join(Customer, Plant.customer_id == Customer.id)
            .order_by(Customer.name.asc(), Machine.machine_id.asc())
        )
        result = db.execute(query).mappings().all()
        return [dict(row) for row in result]
    




