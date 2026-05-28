# Dashboard Telemetria

Progetto per monitorare telemetria macchine, health score, heatmap e configurazioni Excel.

## Tecnologie usate

- Backend: FastAPI
- Database: SQLAlchemy + PostgreSQL
- Validazione: Pydantic
- Frontend: React + Vite
- Grafici: Recharts
- Stile: Tailwind CSS

## Requisiti

- Python 3.12+ (o compatibile)
- Node.js 20+ (o compatibile)
- PostgreSQL o database configurato con `DATABASE_URL`
- file `.env` nella cartella `backend/` con la variabile `DATABASE_URL`

## Avvio backend

1. Vai nella cartella `backend`
2. Installa i pacchetti Python:
   ```bash
   pip install -r requirements.txt
   ```
3. Avvia il server FastAPI:
   ```bash
   uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload
   ```

## Avvio frontend

1. Vai nella cartella `fe`
2. Installa i pacchetti JavaScript:
   ```bash
   npm install
   ```
3. Avvia Vite:
   ```bash
   npm run dev
   ```

## Generatore dati

Per eseguire il generatore automatico:

```bash
python generatore_dati/generatore.py
```

Il generatore crea dati e ripete la generazione ogni 2 minuti.

## Note

- Il backend legge la connessione dal file `.env` in `backend/`
- Il frontend usa le API esposte da FastAPI
- Il generatore scrive dati nel database e rimuove i record quando viene fermato con Ctrl+C
