--
-- PostgreSQL database dump
--

\restrict JWkHf5kU4qBsf9MRCCLE8gcomfXRk7enfNQdmMqQf53MPcuqCP44ndpic40QHGt

-- Dumped from database version 17.12
-- Dumped by pg_dump version 17.12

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
-- Name: chamados; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.chamados (
    id integer NOT NULL,
    titulo character varying(120) NOT NULL,
    descricao text NOT NULL,
    solicitante character varying(100) NOT NULL,
    prioridade character varying(10) DEFAULT 'media'::character varying NOT NULL,
    status character varying(20) DEFAULT 'aberto'::character varying NOT NULL,
    criado_em timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT chamados_prioridade_check CHECK (((prioridade)::text = ANY ((ARRAY['baixa'::character varying, 'media'::character varying, 'alta'::character varying, 'urgente'::character varying])::text[]))),
    CONSTRAINT chamados_status_check CHECK (((status)::text = ANY ((ARRAY['aberto'::character varying, 'em_andamento'::character varying, 'resolvido'::character varying, 'fechado'::character varying])::text[])))
);


--
-- Name: chamados_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.chamados ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.chamados_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: chamados chamados_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chamados
    ADD CONSTRAINT chamados_pkey PRIMARY KEY (id);


--
-- PostgreSQL database dump complete
--

\unrestrict JWkHf5kU4qBsf9MRCCLE8gcomfXRk7enfNQdmMqQf53MPcuqCP44ndpic40QHGt

