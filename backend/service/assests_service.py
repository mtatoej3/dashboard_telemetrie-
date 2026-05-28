from typing import List, Dict, Any
from sqlalchemy.orm import Session


from backend.repository.assests_repo import AssetRepository


class AssetService:

    @staticmethod
    def get_customer_dropdown_list(db: Session) -> List[Dict[str, Any]]:
        """
        Restituisce la lista minima dei clienti per popolare il primo dropdown.
        Usa la repository selettiva chiedendo solo id e nome.
        """
        # Chiediamo chirurgicamente solo i due campi che servono al frontend
        return AssetRepository.get_customers_selective(db, columns=["id", "name"])

    @staticmethod
    def get_machines_by_customer_dropdown(db: Session, customer_id: int) -> List[Dict[str, Any]]:
        """
        Risolve l'albero dei passaggi (Customer -> Plant -> Machine) ed estrae
        direttamente le macchine di un cliente per popolare il secondo dropdown a cascata.
        """
        # Deleghiamo alla repository l'estrazione selettiva tramite join
        return AssetRepository.get_machines_by_customer_selective(
            db, 
            customer_id=customer_id, 
            columns=["id", "machine_id"]
        )

    @staticmethod
    def get_all_machines_dropdown(db: Session) -> List[Dict[str, Any]]:
        """Restituisce tutte le macchine assieme al nome del cliente"""
        return AssetRepository.get_all_machines_with_customer(db)
