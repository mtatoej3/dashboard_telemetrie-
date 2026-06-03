import time
import os
import random
from datetime import datetime, timezone, timedelta
from pathlib import Path
import signal
import sys

# Aggiunge la directory principale del progetto al sys.path
# per poter importare i moduli del backend
project_root = Path(__file__).resolve().parent.parent
sys.path.append(str(project_root))

from backend.database.connection import SessionLocal
from backend.model import alerts, assets, files, telemetry
from backend.model.assets import Machine
from backend.model.files import FileExcel
from backend.model.telemetry import EdgeClientStatus, TelemetryDataSender, TelemetryIgnitionStats, TelemetryPcStats

# Parametri di simulazione dello storico connessioni
# Modifica questi valori per cambiare la frequenza e la durata dei periodi online/offline.
CONNECTION_SIMULATION_PERIOD_HOURS = 24
CONNECTION_MIN_UPTIME_MINUTES = 30      # durata minima di una finestra online
CONNECTION_MAX_UPTIME_MINUTES = 180     # durata massima di una finestra online
CONNECTION_MIN_DOWNTIME_MINUTES = 5     # durata minima di una disconnessione
CONNECTION_MAX_DOWNTIME_MINUTES = 45    # durata massima di una disconnessione
CONNECTION_OFFLINE_START_PROBABILITY = 0.15  # probabilità che il primo intervallo inizi offline
CONNECTION_OFFLINE_CHANCE = 0.25      # probabilità di passare offline nella prima transizione

inserted_data_sender_ids = []
inserted_ignition_ids = []
inserted_pc_stats_ids = []
inserted_edge_status_ids = []
inserted_file_excel_ids = []

def cleanup(signum, frame):
    """
    Funzione chiamata quando si termina il programma (es. Ctrl+C).
    Cancella tutti i dati che sono stati inseriti nel database da questo script
    dal momento in cui è stato avviato.
    """
    print("\n[Generatore] Ricevuto segnale di terminazione. Pulizia dati generati in corso...")
    db = SessionLocal()
    try:
        # Pulisco a lotti di 1000 se sono molti, ma in questo caso in.() va bene per numeri ragionevoli
        # Per evitare problemi con query troppo lunghe, cancelliamo a blocchi
        chunk_size = 500
        
        for i in range(0, len(inserted_data_sender_ids), chunk_size):
            chunk = inserted_data_sender_ids[i:i+chunk_size]
            db.query(TelemetryDataSender).filter(TelemetryDataSender.id.in_(chunk)).delete(synchronize_session=False)
            
        for i in range(0, len(inserted_ignition_ids), chunk_size):
            chunk = inserted_ignition_ids[i:i+chunk_size]
            db.query(TelemetryIgnitionStats).filter(TelemetryIgnitionStats.id.in_(chunk)).delete(synchronize_session=False)
            
        for i in range(0, len(inserted_pc_stats_ids), chunk_size):
            chunk = inserted_pc_stats_ids[i:i+chunk_size]
            db.query(TelemetryPcStats).filter(TelemetryPcStats.id.in_(chunk)).delete(synchronize_session=False)

        for i in range(0, len(inserted_edge_status_ids), chunk_size):
            chunk = inserted_edge_status_ids[i:i+chunk_size]
            db.query(EdgeClientStatus).filter(EdgeClientStatus.id.in_(chunk)).delete(synchronize_session=False)

        for i in range(0, len(inserted_file_excel_ids), chunk_size):
            chunk = inserted_file_excel_ids[i:i+chunk_size]
            db.query(FileExcel).filter(FileExcel.id.in_(chunk)).delete(synchronize_session=False)
            
        db.commit()
        print(f"[Generatore] Pulizia completata con successo: {len(inserted_data_sender_ids)} record telemetry_data_sender, {len(inserted_ignition_ids)} record telemetry_ignition_stats, {len(inserted_pc_stats_ids)} record telemetry_pc_stats, {len(inserted_edge_status_ids)} record edge_client_status, {len(inserted_file_excel_ids)} record file_excel.")
    except Exception as e:
        db.rollback()
        print(f"[Generatore] Errore durante la pulizia: {e}")
    finally:
        db.close()
        sys.exit(0)

# Registra la gestione dei segnali (Ctrl+C su Windows / Linux)
signal.signal(signal.SIGINT, cleanup)
signal.signal(signal.SIGTERM, cleanup)

def simulate_connection_history(db, machine_id, start_datetime, end_datetime):
    """
    Simula una sequenza di eventi online/offline per lo storico connessioni.
    - Genera un registro di EdgeClientStatus con timestamp di cambio stato.
    - Inserisce metriche TelemetryPcStats poco prima degli eventi offline,
      in modo che il service possa recuperare cpu/ram "pre-offline".
    """
    current_time = start_datetime
    is_online = random.random() > CONNECTION_OFFLINE_START_PROBABILITY

    while current_time < end_datetime:
        if is_online:
            duration_minutes = random.randint(CONNECTION_MIN_UPTIME_MINUTES, CONNECTION_MAX_UPTIME_MINUTES)
        else:
            duration_minutes = random.randint(CONNECTION_MIN_DOWNTIME_MINUTES, CONNECTION_MAX_DOWNTIME_MINUTES)

        next_time = current_time + timedelta(minutes=duration_minutes)
        if next_time > end_datetime:
            next_time = end_datetime

        status = EdgeClientStatus(
            id_machine=machine_id,
            value=is_online,
            timestamp_utc=current_time
        )
        db.add(status)
        db.flush()
        inserted_edge_status_ids.append(status.id)

        if not is_online:
            # Inseriamo un punto di TelemetryPcStats immediatamente precedente alla disconnessione
            metric_time = current_time - timedelta(minutes=random.randint(1, min(5, max(1, duration_minutes))))
            if metric_time >= start_datetime:
                offline_pc_stats = TelemetryPcStats(
                    id_machine=machine_id,
                    timestamp_utc=metric_time,
                    cpu_percent=round(random.uniform(40.0, 95.0), 2),
                    memory_percent=round(random.uniform(50.0, 95.0), 2),
                    disk_percent=round(random.uniform(30.0, 80.0), 2),
                    os_name="Windows 10 IPC (Mock)"
                )
                db.add(offline_pc_stats)
                db.flush()
                inserted_pc_stats_ids.append(offline_pc_stats.id)

        current_time = next_time
        is_online = not is_online


def get_latest_edge_status(db, machine_id):
    """
    Restituisce l'ultimo evento di connettività per la macchina.
    """
    return (
        db.query(EdgeClientStatus)
          .filter(EdgeClientStatus.id_machine == machine_id)
          .order_by(EdgeClientStatus.timestamp_utc.desc())
          .first()
    )


def append_connection_status(db, machine_id, now_utc):
    """
    Aggiunge uno stato di connettività per l'istante attuale.
    Se non ci sono dati precedenti genera le ultime 24 ore.
    """
    latest_status = get_latest_edge_status(db, machine_id)

    if latest_status is None:
        simulate_connection_history(db, machine_id, now_utc - timedelta(hours=24), now_utc)
        latest_status = get_latest_edge_status(db, machine_id)
        return latest_status.value if latest_status else True

    if (now_utc - latest_status.timestamp_utc) < timedelta(minutes=2):
        return latest_status.value

    next_state = latest_status.value if random.random() > 0.25 else not latest_status.value

    # Scriviamo una nuova riga solo quando lo stato cambia davvero (log di transizione).
    # Così una disconnessione continua resta un unico evento e non viene spezzata in più
    # campioni adiacenti da 2 minuti che la card mostrerebbe come disconnessioni separate.
    if next_state == latest_status.value:
        return next_state

    status = EdgeClientStatus(
        id_machine=machine_id,
        value=next_state,
        timestamp_utc=now_utc
    )
    db.add(status)
    db.flush()
    inserted_edge_status_ids.append(status.id)

    if not next_state:
        metric_time = now_utc - timedelta(
            minutes=random.randint(1, min(5, max(1, int((now_utc - latest_status.timestamp_utc).total_seconds() // 60)))))
        if metric_time > latest_status.timestamp_utc:
            offline_pc_stats = TelemetryPcStats(
                id_machine=machine_id,
                timestamp_utc=metric_time,
                cpu_percent=round(random.uniform(70.0, 99.0), 2),
                memory_percent=round(random.uniform(70.0, 99.0), 2),
                disk_percent=round(random.uniform(40.0, 90.0), 2),
                os_name="Windows 10 IPC (Mock)"
            )
            db.add(offline_pc_stats)
            db.flush()
            inserted_pc_stats_ids.append(offline_pc_stats.id)

    return next_state


def ensure_daily_file_configuration(db, machine, file_date):
    """
    Mantiene una sola configurazione Excel per macchina/data.
    """
    existing = (
        db.query(FileExcel)
          .filter(FileExcel.id_machine == machine.id, FileExcel.file_date == file_date)
          .order_by(FileExcel.uploaded_at.desc())
          .first()
    )
    if existing:
        return existing
    return generate_file_configuration(db, machine, file_date)


def generate_file_configuration(db, machine, file_date):
    """
    Inserisce una riga in file_excel per la configurazione del giorno specifico della macchina.
    """
    file_version = random.randint(1, 20)
    file_name = f"config_{machine.machine_id}_{file_date}"
    original_filename = f"{file_name}.xlsx"
    input_blob_path = f"/configs/{machine.machine_id}/{original_filename}"
    azure_container = "excel-configs"
    uploaded_by = "generator_script"
    customer_name = getattr(machine, 'customer_name', 'Cliente Sconosciuto')

    config = FileExcel(
        name=file_name,
        original_filename=original_filename,
        customer_name=customer_name,
        file_version=file_version,
        file_date=file_date,
        total_tags=random.randint(100, 300),
        total_stops=random.randint(1, 20),
        total_rejects=random.randint(0, 10),
        total_latched=random.randint(0, 5),
        input_blob_path=input_blob_path,
        azure_container=azure_container,
        processing_status="PROCESSED",
        error_message=None,
        uploaded_at=datetime.now(timezone.utc),
        processed_at=datetime.now(timezone.utc),
        uploaded_by=uploaded_by,
        iot_transfer_status="SENT",
        iot_sent_at=datetime.now(timezone.utc),
        iot_delivered_at=datetime.now(timezone.utc),
        iot_error_message=None,
        iot_message_id=f"msg_{machine.machine_id}_{int(time.time())}",
        id_machine=machine.id
    )
    db.add(config)
    db.flush()
    inserted_file_excel_ids.append(config.id)
    return config


def generate_data():
    db = SessionLocal()
    try:
        machines = db.query(Machine).all()
        if not machines:
            print("[Generatore] Nessuna macchina trovata nel DB. Impossibile generare dati.")
            return

        now_utc = datetime.now(timezone.utc).replace(tzinfo=None)
        file_date = now_utc.strftime('%Y%m%d')

        for machine in machines:
            ensure_daily_file_configuration(db, machine, file_date)
            current_online = append_connection_status(db, machine.id, now_utc)

            # 1. TelemetryDataSender (Heatmap)
            # Schema: id_machine, event_subtype, parquet_subfolder, parquet_filename, rows_count, processing_timestamp_utc
            subfolders = ["cpu", "ram", "disk", "jvm", "ignition", "process"]
            for subfolder in subfolders:
                rand_val = random.random()
                if current_online:
                    missing_threshold = 0.15
                    empty_threshold = 0.40
                else:
                    missing_threshold = 0.55
                    empty_threshold = 0.85

                if rand_val < missing_threshold:
                    filename = None
                    rows = 0
                elif rand_val < empty_threshold:
                    filename = f"{subfolder}_mock_{int(now_utc.timestamp())}.parquet"
                    rows = 0
                else:
                    filename = f"{subfolder}_mock_{int(now_utc.timestamp())}.parquet"
                    rows = random.randint(50, 500)

                event_subtype = "data_sender_parquet_chunk" if random.random() > 0.25 else "data_sender_parquet_uploaded"
                sender = TelemetryDataSender(
                    id_machine=machine.id,
                    event_subtype=event_subtype,
                    parquet_subfolder=subfolder,
                    parquet_filename=filename,
                    rows_count=rows,
                    processing_timestamp_utc=now_utc
                )
                db.add(sender)
                db.flush()
                inserted_data_sender_ids.append(sender.id)

            # 2. TelemetryPcStats (CPU, RAM, DISK)
            pc_stats = TelemetryPcStats(
                id_machine=machine.id,
                timestamp_utc=now_utc,
                cpu_percent=round(random.uniform(60.0, 95.0), 2) if not current_online else round(random.uniform(10.0, 75.0), 2),
                memory_percent=round(random.uniform(60.0, 95.0), 2) if not current_online else round(random.uniform(20.0, 80.0), 2),
                disk_percent=round(random.uniform(35.0, 90.0), 2) if not current_online else round(random.uniform(30.0, 80.0), 2),
                os_name="Windows 10 IPC (Mock)"
            )
            db.add(pc_stats)
            db.flush()
            inserted_pc_stats_ids.append(pc_stats.id)

            # 3. TelemetryIgnitionStats (JVM, Ignition, process CPU)
            ign_stats = TelemetryIgnitionStats(
                id_machine=machine.id,
                timestamp_utc=now_utc,
                process_cpu_load_percent=round(random.uniform(20.0, 85.0), 2) if not current_online else round(random.uniform(5.0, 70.0), 2),
                jvm_memory_percent=round(random.uniform(10.0, 80.0), 2),
                db_status="CONNECTED" if current_online else "DISCONNECTED"
            )
            db.add(ign_stats)
            db.flush()
            inserted_ignition_ids.append(ign_stats.id)

        db.commit()
        print(f"[Generatore] {now_utc.strftime('%Y-%m-%d %H:%M:%S')} - Generati nuovi dati per {len(machines)} macchine.")
    except Exception as e:
        db.rollback()
        print(f"[Generatore] Errore durante la generazione: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    print("[Generatore] Avvio generatore dati automatico.")
    print("[Generatore] Generazione iniziale e ciclo ogni 2 minuti.")
    print("[Generatore] PREMI Ctrl+C PER TERMINARE. I dati generati verranno eliminati automaticamente dal DB.")
    try:
        while True:
            generate_data()
            print("[Generatore] Pausa di 2 minuti prima della generazione successiva...")
            time.sleep(120)
    except KeyboardInterrupt:
        pass
    
    # Esegui immediatamente alla partenza
    generate_data()
    
    while True:
        try:
            # Attende 2 minuti (120 secondi)
            time.sleep(120)
            generate_data()
        except KeyboardInterrupt:
            # Fallback in caso i segnali non vengano catturati
            cleanup(None, None)
