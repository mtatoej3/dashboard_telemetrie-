-- DDL minimale per il generatore di dati
-- Contiene solo le tabelle effettivamente utilizzate da generatore_dati/generatore.py
-- Le tabelle incluse sono: machine, file_excel, telemetry_data_sender,
-- telemetry_ignition_stats, telemetry_pc_stats, edge_client_status.

CREATE TABLE public.machine (
    id integer NOT NULL,
    name character varying(50) NOT NULL,
    created_at timestamp with time zone DEFAULT now(),
    modified_at timestamp with time zone,
    machine_id character varying(50),
    iot_device_id character varying(255),
    plant_id integer NOT NULL
);

CREATE SEQUENCE public.machine_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.machine_id_seq OWNER TO postgres;
ALTER SEQUENCE public.machine_id_seq OWNED BY public.machine.id;
ALTER TABLE ONLY public.machine ALTER COLUMN id SET DEFAULT nextval('public.machine_id_seq'::regclass);
ALTER TABLE ONLY public.machine
    ADD CONSTRAINT machine_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.machine
    ADD CONSTRAINT machine_iot_device_id_key UNIQUE (iot_device_id);
ALTER TABLE ONLY public.machine
    ADD CONSTRAINT machine_machine_id_key UNIQUE (machine_id);

-- Nota: la foreign key originale macchina->plant è stata omessa in questa versione minimale
-- perché il file contiene solo le tabelle utilizzate direttamente dal generatore.

CREATE TABLE public.file_excel (
    id integer NOT NULL,
    name character varying(200) NOT NULL,
    original_filename character varying(200) NOT NULL,
    customer_name character varying(100) NOT NULL,
    file_version integer NOT NULL,
    file_date character varying(8) NOT NULL,
    total_tags integer,
    total_stops integer,
    total_rejects integer,
    total_latched integer,
    input_blob_path character varying(500) NOT NULL,
    azure_container character varying(100) NOT NULL,
    processing_status character varying(50),
    error_message text,
    uploaded_at timestamp with time zone,
    processed_at timestamp with time zone,
    uploaded_by character varying(100) NOT NULL,
    iot_transfer_status character varying(30),
    iot_sent_at timestamp with time zone,
    iot_delivered_at timestamp with time zone,
    iot_error_message text,
    iot_message_id character varying(100),
    id_machine integer NOT NULL
);

CREATE SEQUENCE public.file_excel_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.file_excel_id_seq OWNER TO postgres;
ALTER SEQUENCE public.file_excel_id_seq OWNED BY public.file_excel.id;
ALTER TABLE ONLY public.file_excel ALTER COLUMN id SET DEFAULT nextval('public.file_excel_id_seq'::regclass);
ALTER TABLE ONLY public.file_excel
    ADD CONSTRAINT file_excel_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.file_excel
    ADD CONSTRAINT file_excel_id_machine_fkey FOREIGN KEY (id_machine) REFERENCES public.machine(id) ON DELETE CASCADE;

CREATE TABLE public.telemetry_data_sender (
    id integer NOT NULL,
    id_machine integer NOT NULL,
    event_subtype character varying(40) NOT NULL,
    parquet_subfolder character varying(255),
    parquet_filename character varying(255),
    rows_count integer,
    processing_timestamp_utc timestamp without time zone
);

CREATE SEQUENCE public.telemetry_data_sender_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.telemetry_data_sender_id_seq OWNER TO postgres;
ALTER SEQUENCE public.telemetry_data_sender_id_seq OWNED BY public.telemetry_data_sender.id;
ALTER TABLE ONLY public.telemetry_data_sender ALTER COLUMN id SET DEFAULT nextval('public.telemetry_data_sender_id_seq'::regclass);
ALTER TABLE ONLY public.telemetry_data_sender
    ADD CONSTRAINT telemetry_data_sender_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.telemetry_data_sender
    ADD CONSTRAINT telemetry_data_sender_id_machine_fkey FOREIGN KEY (id_machine) REFERENCES public.machine(id);

CREATE TABLE public.telemetry_ignition_stats (
    id integer NOT NULL,
    id_machine integer NOT NULL,
    timestamp_utc timestamp without time zone NOT NULL,
    process_cpu_load_percent double precision,
    jvm_memory_percent double precision,
    db_status character varying(20)
);

CREATE SEQUENCE public.telemetry_ignition_stats_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.telemetry_ignition_stats_id_seq OWNER TO postgres;
ALTER SEQUENCE public.telemetry_ignition_stats_id_seq OWNED BY public.telemetry_ignition_stats.id;
ALTER TABLE ONLY public.telemetry_ignition_stats ALTER COLUMN id SET DEFAULT nextval('public.telemetry_ignition_stats_id_seq'::regclass);
ALTER TABLE ONLY public.telemetry_ignition_stats
    ADD CONSTRAINT telemetry_ignition_stats_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.telemetry_ignition_stats
    ADD CONSTRAINT telemetry_ignition_stats_id_machine_fkey FOREIGN KEY (id_machine) REFERENCES public.machine(id);

CREATE TABLE public.telemetry_pc_stats (
    id integer NOT NULL,
    id_machine integer NOT NULL,
    timestamp_utc timestamp without time zone NOT NULL,
    cpu_percent double precision,
    memory_percent double precision,
    disk_percent double precision,
    os_name character varying(120)
);

CREATE SEQUENCE public.telemetry_pc_stats_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.telemetry_pc_stats_id_seq OWNER TO postgres;
ALTER SEQUENCE public.telemetry_pc_stats_id_seq OWNED BY public.telemetry_pc_stats.id;
ALTER TABLE ONLY public.telemetry_pc_stats ALTER COLUMN id SET DEFAULT nextval('public.telemetry_pc_stats_id_seq'::regclass);
ALTER TABLE ONLY public.telemetry_pc_stats
    ADD CONSTRAINT telemetry_pc_stats_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.telemetry_pc_stats
    ADD CONSTRAINT telemetry_pc_stats_id_machine_fkey FOREIGN KEY (id_machine) REFERENCES public.machine(id);

CREATE TABLE public.edge_client_status (
    id integer NOT NULL,
    id_machine integer NOT NULL,
    value boolean NOT NULL,
    timestamp_utc timestamp without time zone NOT NULL
);

CREATE SEQUENCE public.edge_client_status_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.edge_client_status_id_seq OWNER TO postgres;
ALTER SEQUENCE public.edge_client_status_id_seq OWNED BY public.edge_client_status.id;
ALTER TABLE ONLY public.edge_client_status ALTER COLUMN id SET DEFAULT nextval('public.edge_client_status_id_seq'::regclass);
ALTER TABLE ONLY public.edge_client_status
    ADD CONSTRAINT edge_client_status_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.edge_client_status
    ADD CONSTRAINT edge_client_status_id_machine_fkey FOREIGN KEY (id_machine) REFERENCES public.machine(id);
