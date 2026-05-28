import os
from pathlib import Path
from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

# 1. CARICAMENTO VARIABILI D'AMBIENTE
BASE_DIR = Path(__file__).resolve().parent.parent
env_path = BASE_DIR / ".env"
load_dotenv(dotenv_path=env_path)

DATABASE_URL = os.getenv("DATABASE_URL")

if not DATABASE_URL:
    raise ValueError(f"DATABASE_URL non configurato o file .env non trovato in: {env_path}")


# 2. CONFIGURAZIONE AVANZATA ENGINE (Ottimizzato per PostgreSQL e carichi di telemetria)
engine = create_engine(
    DATABASE_URL,
    pool_size=20,           # Mantiene fino a 20 connessioni persistenti nel pool (evita l'overhead di aprirne di nuove)
    max_overflow=10,        # Permette fino a 10 connessioni extra in caso di picchi di traffico temporanei
    pool_pre_ping=True,     # SCONGIURA I CRASH: controlla se la connessione è ancora viva prima di passare la sessione a FastAPI
    pool_recycle=1800       # Ricicla le connessioni ogni 30 minuti per evitare memory leak o timeout lato PostgreSQL
)


# 3. FACTORY DELLE SESSIONI
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


# 4. FASTAPI DEPENDENCY (Dependency Injection per i Router)
def get_db():
    """
    Generatore di sessioni del database. 
    Inietta una sessione pulita nell'endpoint e garantisce la chiusura automatica
    alla fine della richiesta HTTP, rilasciando la connessione al pool.
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()