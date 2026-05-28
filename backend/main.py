from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

# Importa i modelli ORM per registrarli su Base.metadata
# (necessario perché SQLAlchemy possa mappare le tabelle)
from backend.model import assets, telemetry, alerts, files  # noqa: F401

# Importa i router API
from backend.controller.api.assests_api import router as assets_router
from backend.controller.api.telemetry_api import router as telemetry_router
from backend.controller.api.files_api import router as files_router

# ─── Creazione dell'applicazione FastAPI ───
app = FastAPI(
    title="Dashboard Telemetria API",
    description="API backend per il pannello di monitoraggio telemetria macchinari industriali",
    version="0.1.0",
)

# ─── CORS (consente al frontend Vite di comunicare col backend) ───
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",   # Vite dev server
        "http://127.0.0.1:5173",
        "http://localhost:3000",   # Eventuale alternativa
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── Registrazione Router con prefisso /api/v1 ───
app.include_router(assets_router, prefix="/api/v1")
app.include_router(telemetry_router, prefix="/api/v1")
app.include_router(files_router, prefix="/api/v1")

# ─── Health check ───
@app.get("/health", tags=["System"])
def health_check():
    return {"status": "ok"}
