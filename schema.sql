--
-- PostgreSQL database dump
--

\restrict B8CZKZftDkE8SaYgjJnHCiEwe5zFQasCx8ensvAxg9g2Lkw82szpb0JSSCLRohg

-- Dumped from database version 17.4
-- Dumped by pg_dump version 17.0

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: alert; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.alert (
    id integer NOT NULL,
    id_machine integer NOT NULL,
    id_alert_type integer NOT NULL,
    id_machine_alert_rule integer,
    status character varying(20) NOT NULL,
    timestamp_start timestamp without time zone NOT NULL,
    timestamp_end timestamp without time zone NOT NULL,
    comments json NOT NULL,
    saved_by_user boolean DEFAULT false NOT NULL,
    CONSTRAINT ck_alert_status CHECK (((status)::text = ANY ((ARRAY['active'::character varying, 'resolved'::character varying])::text[])))
);


ALTER TABLE public.alert OWNER TO postgres;

--
-- Name: alert_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.alert_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.alert_id_seq OWNER TO postgres;

--
-- Name: alert_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.alert_id_seq OWNED BY public.alert.id;


--
-- Name: alert_type; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.alert_type (
    id integer NOT NULL,
    code character varying(120) NOT NULL,
    description character varying(255) NOT NULL,
    severity character varying(20) NOT NULL,
    created_at timestamp without time zone NOT NULL,
    updated_at timestamp without time zone NOT NULL,
    CONSTRAINT ck_alert_type_severity CHECK (((severity)::text = ANY ((ARRAY['low'::character varying, 'medium'::character varying, 'high'::character varying, 'critical'::character varying])::text[])))
);


ALTER TABLE public.alert_type OWNER TO postgres;

--
-- Name: alert_type_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.alert_type_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.alert_type_id_seq OWNER TO postgres;

--
-- Name: alert_type_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.alert_type_id_seq OWNED BY public.alert_type.id;


--
-- Name: customer; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.customer (
    id integer NOT NULL,
    name character varying(50) NOT NULL,
    adx_database character varying(100),
    created_at timestamp with time zone DEFAULT now(),
    modified_at timestamp with time zone
);


ALTER TABLE public.customer OWNER TO postgres;

--
-- Name: customer_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.customer_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.customer_id_seq OWNER TO postgres;

--
-- Name: customer_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.customer_id_seq OWNED BY public.customer.id;


--
-- Name: edge_client_status; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.edge_client_status (
    id integer NOT NULL,
    id_machine integer NOT NULL,
    value boolean NOT NULL,
    timestamp_utc timestamp without time zone NOT NULL
);


ALTER TABLE public.edge_client_status OWNER TO postgres;

--
-- Name: edge_client_status_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.edge_client_status_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.edge_client_status_id_seq OWNER TO postgres;

--
-- Name: edge_client_status_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.edge_client_status_id_seq OWNED BY public.edge_client_status.id;


--
-- Name: file_excel; Type: TABLE; Schema: public; Owner: postgres
--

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


ALTER TABLE public.file_excel OWNER TO postgres;

--
-- Name: file_excel_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.file_excel_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.file_excel_id_seq OWNER TO postgres;

--
-- Name: file_excel_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.file_excel_id_seq OWNED BY public.file_excel.id;


--
-- Name: generated_files; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.generated_files (
    id integer NOT NULL,
    file_excel_id integer NOT NULL,
    file_type character varying(50) NOT NULL,
    file_size integer,
    created_at timestamp with time zone NOT NULL,
    updated_at timestamp with time zone NOT NULL
);


ALTER TABLE public.generated_files OWNER TO postgres;

--
-- Name: generated_files_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.generated_files_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.generated_files_id_seq OWNER TO postgres;

--
-- Name: generated_files_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.generated_files_id_seq OWNED BY public.generated_files.id;


--
-- Name: machine; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.machine (
    id integer NOT NULL,
    name character varying(50) NOT NULL,
    created_at timestamp with time zone DEFAULT now(),
    modified_at timestamp with time zone,
    machine_id character varying(50),
    iot_device_id character varying(255),
    plant_id integer NOT NULL
);


ALTER TABLE public.machine OWNER TO postgres;

--
-- Name: machine_alert_rule; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.machine_alert_rule (
    id integer NOT NULL,
    id_machine integer NOT NULL,
    id_alert_type integer NOT NULL,
    enabled boolean NOT NULL,
    threshold double precision NOT NULL,
    created_at timestamp without time zone NOT NULL,
    updated_at timestamp without time zone NOT NULL
);


ALTER TABLE public.machine_alert_rule OWNER TO postgres;

--
-- Name: machine_alert_rule_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.machine_alert_rule_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.machine_alert_rule_id_seq OWNER TO postgres;

--
-- Name: machine_alert_rule_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.machine_alert_rule_id_seq OWNED BY public.machine_alert_rule.id;


--
-- Name: machine_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.machine_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.machine_id_seq OWNER TO postgres;

--
-- Name: machine_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.machine_id_seq OWNED BY public.machine.id;


--
-- Name: plant; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.plant (
    id integer NOT NULL,
    name character varying(50) NOT NULL,
    city character varying(50) NOT NULL,
    created_at timestamp with time zone DEFAULT now(),
    modified_at timestamp with time zone,
    customer_id integer NOT NULL
);


ALTER TABLE public.plant OWNER TO postgres;

--
-- Name: plant_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.plant_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.plant_id_seq OWNER TO postgres;

--
-- Name: plant_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.plant_id_seq OWNED BY public.plant.id;


--
-- Name: telemetry_data_sender; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.telemetry_data_sender (
    id integer NOT NULL,
    id_machine integer NOT NULL,
    event_subtype character varying(40) NOT NULL,
    parquet_subfolder character varying(255),
    parquet_filename character varying(255),
    rows_count integer,
    processing_timestamp_utc timestamp without time zone
);


ALTER TABLE public.telemetry_data_sender OWNER TO postgres;

--
-- Name: telemetry_data_sender_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.telemetry_data_sender_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.telemetry_data_sender_id_seq OWNER TO postgres;

--
-- Name: telemetry_data_sender_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.telemetry_data_sender_id_seq OWNED BY public.telemetry_data_sender.id;


--
-- Name: telemetry_ignition_stats; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.telemetry_ignition_stats (
    id integer NOT NULL,
    id_machine integer NOT NULL,
    timestamp_utc timestamp without time zone NOT NULL,
    process_cpu_load_percent double precision,
    jvm_memory_percent double precision,
    db_status character varying(20)
);


ALTER TABLE public.telemetry_ignition_stats OWNER TO postgres;

--
-- Name: telemetry_ignition_stats_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.telemetry_ignition_stats_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.telemetry_ignition_stats_id_seq OWNER TO postgres;

--
-- Name: telemetry_ignition_stats_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.telemetry_ignition_stats_id_seq OWNED BY public.telemetry_ignition_stats.id;


--
-- Name: telemetry_pc_stats; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.telemetry_pc_stats (
    id integer NOT NULL,
    id_machine integer NOT NULL,
    timestamp_utc timestamp without time zone NOT NULL,
    cpu_percent double precision,
    memory_percent double precision,
    disk_percent double precision,
    os_name character varying(120)
);


ALTER TABLE public.telemetry_pc_stats OWNER TO postgres;

--
-- Name: telemetry_pc_stats_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.telemetry_pc_stats_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.telemetry_pc_stats_id_seq OWNER TO postgres;

--
-- Name: telemetry_pc_stats_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.telemetry_pc_stats_id_seq OWNED BY public.telemetry_pc_stats.id;


--
-- Name: alert id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.alert ALTER COLUMN id SET DEFAULT nextval('public.alert_id_seq'::regclass);


--
-- Name: alert_type id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.alert_type ALTER COLUMN id SET DEFAULT nextval('public.alert_type_id_seq'::regclass);


--
-- Name: customer id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.customer ALTER COLUMN id SET DEFAULT nextval('public.customer_id_seq'::regclass);


--
-- Name: edge_client_status id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.edge_client_status ALTER COLUMN id SET DEFAULT nextval('public.edge_client_status_id_seq'::regclass);


--
-- Name: file_excel id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.file_excel ALTER COLUMN id SET DEFAULT nextval('public.file_excel_id_seq'::regclass);


--
-- Name: generated_files id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.generated_files ALTER COLUMN id SET DEFAULT nextval('public.generated_files_id_seq'::regclass);


--
-- Name: machine id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.machine ALTER COLUMN id SET DEFAULT nextval('public.machine_id_seq'::regclass);


--
-- Name: machine_alert_rule id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.machine_alert_rule ALTER COLUMN id SET DEFAULT nextval('public.machine_alert_rule_id_seq'::regclass);


--
-- Name: plant id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.plant ALTER COLUMN id SET DEFAULT nextval('public.plant_id_seq'::regclass);


--
-- Name: telemetry_data_sender id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.telemetry_data_sender ALTER COLUMN id SET DEFAULT nextval('public.telemetry_data_sender_id_seq'::regclass);


--
-- Name: telemetry_ignition_stats id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.telemetry_ignition_stats ALTER COLUMN id SET DEFAULT nextval('public.telemetry_ignition_stats_id_seq'::regclass);


--
-- Name: telemetry_pc_stats id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.telemetry_pc_stats ALTER COLUMN id SET DEFAULT nextval('public.telemetry_pc_stats_id_seq'::regclass);


--
-- Name: alert alert_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.alert
    ADD CONSTRAINT alert_pkey PRIMARY KEY (id);


--
-- Name: alert_type alert_type_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.alert_type
    ADD CONSTRAINT alert_type_pkey PRIMARY KEY (id);


--
-- Name: customer customer_name_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.customer
    ADD CONSTRAINT customer_name_key UNIQUE (name);


--
-- Name: customer customer_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.customer
    ADD CONSTRAINT customer_pkey PRIMARY KEY (id);


--
-- Name: edge_client_status edge_client_status_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.edge_client_status
    ADD CONSTRAINT edge_client_status_pkey PRIMARY KEY (id);


--
-- Name: file_excel file_excel_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.file_excel
    ADD CONSTRAINT file_excel_pkey PRIMARY KEY (id);


--
-- Name: generated_files generated_files_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.generated_files
    ADD CONSTRAINT generated_files_pkey PRIMARY KEY (id);


--
-- Name: machine_alert_rule machine_alert_rule_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.machine_alert_rule
    ADD CONSTRAINT machine_alert_rule_pkey PRIMARY KEY (id);


--
-- Name: machine machine_iot_device_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.machine
    ADD CONSTRAINT machine_iot_device_id_key UNIQUE (iot_device_id);


--
-- Name: machine machine_machine_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.machine
    ADD CONSTRAINT machine_machine_id_key UNIQUE (machine_id);


--
-- Name: machine machine_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.machine
    ADD CONSTRAINT machine_pkey PRIMARY KEY (id);


--
-- Name: plant plant_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.plant
    ADD CONSTRAINT plant_pkey PRIMARY KEY (id);


--
-- Name: telemetry_data_sender telemetry_data_sender_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.telemetry_data_sender
    ADD CONSTRAINT telemetry_data_sender_pkey PRIMARY KEY (id);


--
-- Name: telemetry_ignition_stats telemetry_ignition_stats_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.telemetry_ignition_stats
    ADD CONSTRAINT telemetry_ignition_stats_pkey PRIMARY KEY (id);


--
-- Name: telemetry_pc_stats telemetry_pc_stats_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.telemetry_pc_stats
    ADD CONSTRAINT telemetry_pc_stats_pkey PRIMARY KEY (id);


--
-- Name: machine_alert_rule uq_machine_alert_rule_machine_type; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.machine_alert_rule
    ADD CONSTRAINT uq_machine_alert_rule_machine_type UNIQUE (id_machine, id_alert_type);


--
-- Name: ix_alert_id_alert_type; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX ix_alert_id_alert_type ON public.alert USING btree (id_alert_type);


--
-- Name: ix_alert_id_machine; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX ix_alert_id_machine ON public.alert USING btree (id_machine);


--
-- Name: ix_alert_id_machine_alert_rule; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX ix_alert_id_machine_alert_rule ON public.alert USING btree (id_machine_alert_rule);


--
-- Name: ix_alert_saved_by_user; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX ix_alert_saved_by_user ON public.alert USING btree (saved_by_user);


--
-- Name: ix_alert_status; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX ix_alert_status ON public.alert USING btree (status);


--
-- Name: ix_alert_timestamp_end; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX ix_alert_timestamp_end ON public.alert USING btree (timestamp_end);


--
-- Name: ix_alert_timestamp_start; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX ix_alert_timestamp_start ON public.alert USING btree (timestamp_start);


--
-- Name: ix_alert_type_code; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX ix_alert_type_code ON public.alert_type USING btree (code);


--
-- Name: ix_alert_type_severity; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX ix_alert_type_severity ON public.alert_type USING btree (severity);


--
-- Name: ix_edge_client_status_id_machine; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX ix_edge_client_status_id_machine ON public.edge_client_status USING btree (id_machine);


--
-- Name: ix_edge_client_status_timestamp_utc; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX ix_edge_client_status_timestamp_utc ON public.edge_client_status USING btree (timestamp_utc);


--
-- Name: ix_machine_alert_rule_id_alert_type; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX ix_machine_alert_rule_id_alert_type ON public.machine_alert_rule USING btree (id_alert_type);


--
-- Name: ix_machine_alert_rule_id_machine; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX ix_machine_alert_rule_id_machine ON public.machine_alert_rule USING btree (id_machine);


--
-- Name: ix_telemetry_data_sender_event_subtype; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX ix_telemetry_data_sender_event_subtype ON public.telemetry_data_sender USING btree (event_subtype);


--
-- Name: ix_telemetry_data_sender_id_machine; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX ix_telemetry_data_sender_id_machine ON public.telemetry_data_sender USING btree (id_machine);


--
-- Name: ix_telemetry_ignition_stats_id_machine; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX ix_telemetry_ignition_stats_id_machine ON public.telemetry_ignition_stats USING btree (id_machine);


--
-- Name: ix_telemetry_ignition_stats_timestamp_utc; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX ix_telemetry_ignition_stats_timestamp_utc ON public.telemetry_ignition_stats USING btree (timestamp_utc);


--
-- Name: ix_telemetry_pc_stats_id_machine; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX ix_telemetry_pc_stats_id_machine ON public.telemetry_pc_stats USING btree (id_machine);


--
-- Name: ix_telemetry_pc_stats_timestamp_utc; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX ix_telemetry_pc_stats_timestamp_utc ON public.telemetry_pc_stats USING btree (timestamp_utc);


--
-- Name: uq_alert_active_machine_type; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX uq_alert_active_machine_type ON public.alert USING btree (id_machine, id_alert_type) WHERE ((status)::text = 'active'::text);


--
-- Name: alert alert_id_alert_type_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.alert
    ADD CONSTRAINT alert_id_alert_type_fkey FOREIGN KEY (id_alert_type) REFERENCES public.alert_type(id);


--
-- Name: alert alert_id_machine_alert_rule_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.alert
    ADD CONSTRAINT alert_id_machine_alert_rule_fkey FOREIGN KEY (id_machine_alert_rule) REFERENCES public.machine_alert_rule(id);


--
-- Name: alert alert_id_machine_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.alert
    ADD CONSTRAINT alert_id_machine_fkey FOREIGN KEY (id_machine) REFERENCES public.machine(id);


--
-- Name: edge_client_status edge_client_status_id_machine_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.edge_client_status
    ADD CONSTRAINT edge_client_status_id_machine_fkey FOREIGN KEY (id_machine) REFERENCES public.machine(id);


--
-- Name: file_excel file_excel_id_machine_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.file_excel
    ADD CONSTRAINT file_excel_id_machine_fkey FOREIGN KEY (id_machine) REFERENCES public.machine(id) ON DELETE CASCADE;


--
-- Name: generated_files generated_files_file_excel_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.generated_files
    ADD CONSTRAINT generated_files_file_excel_id_fkey FOREIGN KEY (file_excel_id) REFERENCES public.file_excel(id) ON DELETE CASCADE;


--
-- Name: machine_alert_rule machine_alert_rule_id_alert_type_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.machine_alert_rule
    ADD CONSTRAINT machine_alert_rule_id_alert_type_fkey FOREIGN KEY (id_alert_type) REFERENCES public.alert_type(id);


--
-- Name: machine_alert_rule machine_alert_rule_id_machine_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.machine_alert_rule
    ADD CONSTRAINT machine_alert_rule_id_machine_fkey FOREIGN KEY (id_machine) REFERENCES public.machine(id);


--
-- Name: machine machine_plant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.machine
    ADD CONSTRAINT machine_plant_id_fkey FOREIGN KEY (plant_id) REFERENCES public.plant(id) ON DELETE CASCADE;


--
-- Name: plant plant_customer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.plant
    ADD CONSTRAINT plant_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES public.customer(id) ON DELETE CASCADE;


--
-- Name: telemetry_data_sender telemetry_data_sender_id_machine_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.telemetry_data_sender
    ADD CONSTRAINT telemetry_data_sender_id_machine_fkey FOREIGN KEY (id_machine) REFERENCES public.machine(id);


--
-- Name: telemetry_ignition_stats telemetry_ignition_stats_id_machine_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.telemetry_ignition_stats
    ADD CONSTRAINT telemetry_ignition_stats_id_machine_fkey FOREIGN KEY (id_machine) REFERENCES public.machine(id);


--
-- Name: telemetry_pc_stats telemetry_pc_stats_id_machine_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.telemetry_pc_stats
    ADD CONSTRAINT telemetry_pc_stats_id_machine_fkey FOREIGN KEY (id_machine) REFERENCES public.machine(id);


--
-- PostgreSQL database dump complete
--

\unrestrict B8CZKZftDkE8SaYgjJnHCiEwe5zFQasCx8ensvAxg9g2Lkw82szpb0JSSCLRohg

