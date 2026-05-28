# Schema del Database (Device Manager)

Questo documento descrive in modo ordinato e strutturato la struttura del database PostgreSQL ricavata dal file di dump `backup-dm-dev`.

Il database è organizzato in quattro aree logiche principali:
1. **Anagrafica Impianti e Macchine**: Clienti, Impianti e Macchine Industriali.
2. **Telemetrie**: Stato del PC di bordo, prestazioni del gateway Ignition, tracciamento dei file parquet inviati e stato della connessione client.
3. **Gestione Allarmi**: Tipologie di allarme, regole impostate per macchina e allarmi effettivamente scattati.
4. **Importazione Dati**: Storico dei file Excel caricati per la configurazione ed i relativi file generati dal sistema.

---

## Diagramma ERD (Entity-Relationship)

Di seguito è riportato il diagramma delle relazioni tra le tabelle principali:

```mermaid
erDiagram
    customer {
        integer id PK
        varchar name UK
        varchar adx_database
        timestamp created_at
        timestamp modified_at
    }
    plant {
        integer id PK
        varchar name
        varchar city
        integer customer_id FK
        timestamp created_at
        timestamp modified_at
    }
    machine {
        integer id PK
        varchar name
        varchar machine_id UK
        varchar iot_device_id UK
        integer plant_id FK
        timestamp created_at
        timestamp modified_at
    }
    alert_type {
        integer id PK
        varchar code UK
        varchar description
        varchar severity
        timestamp created_at
        timestamp updated_at
    }
    machine_alert_rule {
        integer id PK
        integer id_machine FK
        integer id_alert_type FK
        boolean enabled
        double threshold
        timestamp created_at
        timestamp updated_at
    }
    alert {
        integer id PK
        integer id_machine FK
        integer id_alert_type FK
        integer id_machine_alert_rule FK
        varchar status
        timestamp timestamp_start
        timestamp timestamp_end
        json comments
        boolean saved_by_user
    }
    edge_client_status {
        integer id PK
        integer id_machine FK
        boolean value
        timestamp timestamp_utc
    }
    telemetry_pc_stats {
        integer id PK
        integer id_machine FK
        timestamp timestamp_utc
        double cpu_percent
        double memory_percent
        double disk_percent
        varchar os_name
    }
    telemetry_ignition_stats {
        integer id PK
        integer id_machine FK
        timestamp timestamp_utc
        double process_cpu_load_percent
        double jvm_memory_percent
        varchar db_status
    }
    telemetry_data_sender {
        integer id PK
        integer id_machine FK
        varchar event_subtype
        varchar parquet_subfolder
        varchar parquet_filename
        integer rows_count
        timestamp processing_timestamp_utc
    }
    file_excel {
        integer id PK
        integer id_machine FK
        varchar name
        varchar original_filename
        varchar customer_name
        integer file_version
        varchar file_date
        integer total_tags
        integer total_stops
        integer total_rejects
        integer total_latched
        varchar input_blob_path
        varchar azure_container
        varchar processing_status
        text error_message
        timestamp uploaded_at
        timestamp processed_at
        varchar uploaded_by
    }
    generated_files {
        integer id PK
        integer file_excel_id FK
        varchar file_type
        integer file_size
        timestamp created_at
        timestamp updated_at
    }

    customer ||--o{ plant : "ha"
    plant ||--o{ machine : "contiene"
    machine ||--o{ telemetry_pc_stats : "invia"
    machine ||--o{ telemetry_ignition_stats : "invia"
    machine ||--o{ telemetry_data_sender : "invia"
    machine ||--o{ edge_client_status : "ha"
    machine ||--o{ machine_alert_rule : "possiede"
    alert_type ||--o{ machine_alert_rule : "definisce"
    machine ||--o{ alert : "sotto"
    alert_type ||--o{ alert : "di tipo"
    machine_alert_rule ||--o{ alert : "scatta da"
    machine ||--o{ file_excel : "carica"
    file_excel ||--o{ generated_files : "genera"
```

---

## Dettaglio Tabelle

> [!NOTE]
> Tutte le chiavi primarie (`id`) utilizzano una sequenza auto-incrementale (`nextval`).

### 1. Anagrafica Impianti e Macchine

#### Tabella `customer`
Memorizza i clienti che possiedono impianti industriali.

| Campo | Tipo di Dato | Nullabile | Vincoli / Default | Descrizione |
| :--- | :--- | :---: | :--- | :--- |
| **id** | `integer` | No | **PK**, Auto-increment | Identificativo univoco del cliente. |
| **name** | `character varying(50)` | No | **UNIQUE** | Nome del cliente. |
| **adx_database** | `character varying(100)` | Sì | - | Nome del database Azure Data Explorer associato. |
| **created_at** | `timestamp with time zone`| No | `DEFAULT now()` | Data e ora di creazione record. |
| **modified_at** | `timestamp with time zone`| Sì | - | Data dell'ultima modifica. |

#### Tabella `plant`
Rappresenta gli impianti industriali dei vari clienti.

| Campo | Tipo di Dato | Nullabile | Vincoli / Default | Descrizione |
| :--- | :--- | :---: | :--- | :--- |
| **id** | `integer` | No | **PK**, Auto-increment | Identificativo dell'impianto. |
| **name** | `character varying(50)` | No | - | Nome dell'impianto. |
| **city** | `character varying(50)` | No | - | Città in cui si trova l'impianto. |
| **customer_id** | `integer` | No | **FK** -> `customer(id)` <br>`ON DELETE CASCADE` | ID del cliente di appartenenza. |
| **created_at** | `timestamp with time zone`| No | `DEFAULT now()` | Data di creazione. |
| **modified_at** | `timestamp with time zone`| Sì | - | Data dell'ultima modifica. |

#### Tabella `machine`
Rappresenta le macchine fisiche installate negli impianti.

| Campo | Tipo di Dato | Nullabile | Vincoli / Default | Descrizione |
| :--- | :--- | :---: | :--- | :--- |
| **id** | `integer` | No | **PK**, Auto-increment | Identificativo interno della macchina. |
| **name** | `character varying(50)` | No | - | Nome descrittivo della macchina. |
| **machine_id** | `character varying(50)` | Sì | **UNIQUE** | Identificativo seriale della macchina. |
| **iot_device_id** | `character varying(255)`| Sì | **UNIQUE** | ID del device associato su Azure IoT Hub. |
| **plant_id** | `integer` | No | **FK** -> `plant(id)` <br>`ON DELETE CASCADE` | Impianto in cui si trova la macchina. |
| **created_at** | `timestamp with time zone`| No | `DEFAULT now()` | Data di registrazione. |
| **modified_at** | `timestamp with time zone`| Sì | - | Data dell'ultima modifica. |

---

### 2. Telemetria e Connessione

#### Tabella `telemetry_pc_stats`
Salva le metriche hardware dell'Edge PC collegato alla macchina.

| Campo | Tipo di Dato | Nullabile | Vincoli / Default | Descrizione |
| :--- | :--- | :---: | :--- | :--- |
| **id** | `integer` | No | **PK**, Auto-increment | Identificativo della lettura. |
| **id_machine** | `integer` | No | **FK** -> `machine(id)` | Macchina a cui appartiene il PC. |
| **timestamp_utc**| `timestamp without time zone`| No| - | Timestamp UTC del campionamento. |
| **cpu_percent** | `double precision` | Sì | - | Percentuale di utilizzo CPU dell'Edge PC. |
| **memory_percent**| `double precision` | Sì | - | Percentuale di utilizzo RAM. |
| **disk_percent** | `double precision` | Sì | - | Percentuale di utilizzo del disco. |
| **os_name** | `character varying(120)`| Sì | - | Sistema operativo dell'Edge PC (es. Windows, Linux). |

> [!TIP]
> **Indici**:
> - `ix_telemetry_pc_stats_id_machine` velocizza i filtri per macchina.
> - `ix_telemetry_pc_stats_timestamp_utc` ottimizza le query per intervalli temporali.

#### Tabella `telemetry_ignition_stats`
Memorizza lo stato del gateway Ignition.

| Campo | Tipo di Dato | Nullabile | Vincoli / Default | Descrizione |
| :--- | :--- | :---: | :--- | :--- |
| **id** | `integer` | No | **PK**, Auto-increment | Identificativo. |
| **id_machine** | `integer` | No | **FK** -> `machine(id)` | Macchina monitorata. |
| **timestamp_utc**| `timestamp without time zone`| No| - | Timestamp UTC. |
| **process_cpu_load_percent** | `double precision`| Sì | - | Carico CPU del processo JVM di Ignition. |
| **jvm_memory_percent** | `double precision`| Sì | - | Memoria JVM consumata. |
| **db_status** | `character varying(20)`| Sì | - | Stato di connessione al database interno (es. `Good`). |

> [!TIP]
> **Indici**:
> - `ix_telemetry_ignition_stats_id_machine`
> - `ix_telemetry_ignition_stats_timestamp_utc`

#### Tabella `telemetry_data_sender`
Traccia la creazione ed invio dei file Parquet contenenti i dati di processo di dettaglio.

| Campo | Tipo di Dato | Nullabile | Vincoli / Default | Descrizione |
| :--- | :--- | :---: | :--- | :--- |
| **id** | `integer` | No | **PK**, Auto-increment | Identificativo record. |
| **id_machine** | `integer` | No | **FK** -> `machine(id)` | Macchina di invio. |
| **event_subtype**| `character varying(40)` | No | - | Sottotipo dell'evento (es. tag_log, alarm_log). |
| **parquet_subfolder**| `character varying(255)`| Sì| - | Cartella logica all'interno del Blob Storage. |
| **parquet_filename**| `character varying(255)`| Sì| - | Nome del file Parquet. |
| **rows_count** | `integer` | Sì | - | Numero di record inseriti nel file. |
| **processing_timestamp_utc**| `timestamp without time zone`| Sì | -| Data/ora UTC di trasmissione. |

#### Tabella `edge_client_status`
Fornisce l'informazione sullo stato online/offline del gateway di telemetria.

| Campo | Tipo di Dato | Nullabile | Vincoli / Default | Descrizione |
| :--- | :--- | :---: | :--- | :--- |
| **id** | `integer` | No | **PK**, Auto-increment | Identificativo. |
| **id_machine** | `integer` | No | **FK** -> `machine(id)` | Macchina. |
| **value** | `boolean` | No | - | Stato: `true` = Connesso (Online), `false` = Disconnesso. |
| **timestamp_utc**| `timestamp without time zone`| No| - | Timestamp UTC del cambio di stato. |

---

### 3. Gestione Allarmi

#### Tabella `alert_type`
Catalogo delle tipologie di allarmi gestibili dal sistema.

| Campo | Tipo di Dato | Nullabile | Vincoli / Default | Descrizione |
| :--- | :--- | :---: | :--- | :--- |
| **id** | `integer` | No | **PK**, Auto-increment | Identificativo. |
| **code** | `character varying(120)`| No | **UNIQUE** | Codice univoco dell'allarme (es. `EDGE_OFFLINE`). |
| **description** | `character varying(255)`| No | - | Spiegazione testuale dell'allarme. |
| **severity** | `character varying(20)`| No | **CHECK** (`severity` IN `'low'`, `'medium'`, `'high'`, `'critical'`) | Gravità dell'evento. |
| **created_at** | `timestamp without time zone`| No | - | Data di inserimento tipologia. |
| **updated_at** | `timestamp without time zone`| No | - | Data di aggiornamento. |

#### Tabella `machine_alert_rule`
Configurazione delle soglie personalizzate per macchina relative alle tipologie di allarme.

| Campo | Tipo di Dato | Nullabile | Vincoli / Default | Descrizione |
| :--- | :--- | :---: | :--- | :--- |
| **id** | `integer` | No | **PK**, Auto-increment | Identificativo regola. |
| **id_machine** | `integer` | No | **FK** -> `machine(id)` | Macchina a cui si applica la regola. |
| **id_alert_type**| `integer` | No | **FK** -> `alert_type(id)`| Allarme associato. |
| **enabled** | `boolean` | No | - | Stato di attivazione della regola. |
| **threshold** | `double precision` | No | - | Valore soglia scatenante (es. percentuale RAM o minuti). |
| **created_at** | `timestamp without time zone`| No | - | Data di creazione. |
| **updated_at** | `timestamp without time zone`| No | - | Data di modifica. |

> [!IMPORTANT]
> **Vincolo di Unicità**:
> Esiste la chiave unica composta `uq_machine_alert_rule_machine_type` su `(id_machine, id_alert_type)` per evitare configurazioni duplicate per la stessa coppia macchina-tipo allarme.

#### Tabella `alert`
Registro degli allarmi scattati storici ed attivi.

| Campo | Tipo di Dato | Nullabile | Vincoli / Default | Descrizione |
| :--- | :--- | :---: | :--- | :--- |
| **id** | `integer` | No | **PK**, Auto-increment | Identificativo allarme. |
| **id_machine** | `integer` | No | **FK** -> `machine(id)` | Macchina interessata. |
| **id_alert_type**| `integer` | No | **FK** -> `alert_type(id)`| Tipologia di allarme. |
| **id_machine_alert_rule**| `integer` | Sì | **FK** -> `machine_alert_rule(id)`| Regola specifica di origine. |
| **status** | `character varying(20)`| No | **CHECK** (`status` IN `'active'`, `'resolved'`) | Stato allarme. |
| **timestamp_start**| `timestamp without time zone`| No | -| Data e ora inizio evento. |
| **timestamp_end**| `timestamp without time zone`| No | -| Data e ora risoluzione evento. |
| **comments** | `json` | No | - | Dati e commenti di diagnostica aggiuntivi in JSON. |
| **saved_by_user**| `boolean` | No | `DEFAULT false` | Indica se l'allarme è stato archiviato/salvato da un utente. |

> [!WARNING]
> **Allarmi Attivi Concorrenti**:
> C'è un indice parziale unico (`uq_alert_active_machine_type` su `id_machine, id_alert_type WHERE status = 'active'`) che impedisce che si verifichi lo stesso allarme contemporaneamente come "attivo" più di una volta per la medesima macchina.

---

### 4. Gestione Importazione File Excel

#### Tabella `file_excel`
Gestione dell'upload dei file Excel contenenti le mappature dei tag e dei fermi macchina.

| Campo | Tipo di Dato | Nullabile | Vincoli / Default | Descrizione |
| :--- | :--- | :---: | :--- | :--- |
| **id** | `integer` | No | **PK**, Auto-increment | Identificativo file. |
| **name** | `character varying(200)`| No | - | Nome del file memorizzato a sistema. |
| **original_filename**| `character varying(200)`| No | - | Nome originale del file sorgente. |
| **customer_name**| `character varying(100)`| No | - | Nome del cliente indicato. |
| **file_version** | `integer` | No | - | Versione della mappatura. |
| **file_date** | `character varying(8)` | No | - | Data del file in formato `YYYYMMDD`. |
| **total_tags** | `integer` | Sì | - | Numero totale di tag letti nel file. |
| **total_stops** | `integer` | Sì | - | Numero totale di fermate definite. |
| **total_rejects**| `integer` | Sì | - | Numero totale di scarti definiti. |
| **total_latched**| `integer` | Sì | - | Tag memorizzati/ritenuti nel file. |
| **input_blob_path**| `character varying(500)`| No | - | Percorso blob di Azure Storage. |
| **azure_container**| `character varying(100)`| No | - | Container Azure Storage di caricamento. |
| **processing_status**| `character varying(50)`| Sì | - | Stato elaborazione (es. `processed`, `failed`). |
| **error_message**| `text` | Sì | - | Tracciamento errori di parsing o validazione. |
| **uploaded_at** | `timestamp with time zone`| Sì | - | Data/ora di upload. |
| **processed_at** | `timestamp with time zone`| Sì | - | Data/ora di completamento parsing. |
| **uploaded_by** | `character varying(100)`| No | - | Utente autore dell'upload. |
| **iot_transfer_status**| `character varying(30)`| Sì | - | Stato di propagazione via IoT Hub alla macchina. |
| **iot_sent_at** | `timestamp with time zone`| Sì | - | Data invio comando IoT. |
| **iot_delivered_at**| `timestamp with time zone`| Sì | - | Data ricezione del pacchetto sulla macchina Edge. |
| **iot_error_message**| `text` | Sì | - | Errori legati al canale di invio IoT Hub. |
| **iot_message_id**| `character varying(100)`| Sì| - | ID del messaggio IoT Hub. |
| **id_machine** | `integer` | No | **FK** -> `machine(id)` <br>`ON DELETE CASCADE` | Macchina configurata da questo file Excel. |

#### Tabella `generated_files`
Traccia i file intermedi o definitivi generati a partire dal file Excel (es. esportazioni o trasformazioni di formato).

| Campo | Tipo di Dato | Nullabile | Vincoli / Default | Descrizione |
| :--- | :--- | :---: | :--- | :--- |
| **id** | `integer` | No | **PK**, Auto-increment | Identificativo univoco. |
| **file_excel_id**| `integer` | No | **FK** -> `file_excel(id)` <br>`ON DELETE CASCADE` | Riferimento al file Excel origine. |
| **file_type** | `character varying(50)`| No | - | Formato o uso del file generato. |
| **file_size** | `integer` | Sì | - | Dimensione in byte del file. |
| **created_at** | `timestamp with time zone`| No | - | Data di generazione. |
| **updated_at** | `timestamp with time zone`| No | - | Data di ultima modifica. |
