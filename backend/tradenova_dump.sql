--
-- PostgreSQL database dump
--

\restrict 82BesJUnl3jo3zApP2aU2HSBKtxukeQ6HG2NOp5oH3zNSVdQiguVksdPYTo8y8P

-- Dumped from database version 16.16
-- Dumped by pg_dump version 16.16

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: uuid-ossp; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA public;


--
-- Name: EXTENSION "uuid-ossp"; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION "uuid-ossp" IS 'generate universally unique identifiers (UUIDs)';


--
-- Name: payment_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.payment_status AS ENUM (
    'PENDING',
    'SUCCESS',
    'FAILED',
    'REFUNDED'
);


--
-- Name: plan_tier; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.plan_tier AS ENUM (
    'FREE',
    'PRO',
    'PREMIUM'
);


--
-- Name: risk_level; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.risk_level AS ENUM (
    'LOW',
    'MEDIUM',
    'HIGH'
);


--
-- Name: signal_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.signal_status AS ENUM (
    'ACTIVE',
    'TP1_HIT',
    'TP2_HIT',
    'SL_HIT',
    'CLOSED'
);


--
-- Name: sub_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.sub_status AS ENUM (
    'ACTIVE',
    'EXPIRED',
    'CANCELLED'
);


--
-- Name: trade_direction; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.trade_direction AS ENUM (
    'BUY',
    'SELL'
);


--
-- Name: user_role; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.user_role AS ENUM (
    'USER',
    'ADMIN'
);


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: broker_links; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.broker_links (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    broker_name character varying(100) NOT NULL,
    referral_url text NOT NULL,
    ib_code character varying(100),
    instructions text,
    is_active boolean DEFAULT true,
    updated_at timestamp with time zone DEFAULT now()
);


--
-- Name: class_recordings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.class_recordings (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    class_id uuid,
    title character varying(200) NOT NULL,
    module_category character varying(100) NOT NULL,
    sequence_order integer DEFAULT 1,
    video_hls_path text NOT NULL,
    duration_minutes integer,
    min_plan_required public.plan_tier DEFAULT 'PRO'::public.plan_tier,
    created_at timestamp with time zone DEFAULT now()
);


--
-- Name: copy_strategies; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.copy_strategies (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    name character varying(120) NOT NULL,
    symbol character varying(20) DEFAULT 'XAUUSD'::character varying,
    risk_level public.risk_level DEFAULT 'MEDIUM'::public.risk_level,
    min_capital numeric(12,2) DEFAULT 500.00,
    monthly_return_pct numeric(6,2),
    description text,
    is_active boolean DEFAULT false,
    created_at timestamp with time zone DEFAULT now()
);


--
-- Name: copy_subscribers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.copy_subscribers (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    user_id uuid NOT NULL,
    strategy_id uuid NOT NULL,
    broker_account_id uuid NOT NULL,
    lot_multiplier numeric(4,2) DEFAULT 1.00,
    is_active boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT now()
);


--
-- Name: notifications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.notifications (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    user_id uuid,
    title character varying(200) NOT NULL,
    message text NOT NULL,
    is_read boolean DEFAULT false,
    created_at timestamp with time zone DEFAULT now()
);


--
-- Name: payments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.payments (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    user_id uuid NOT NULL,
    plan public.plan_tier NOT NULL,
    amount numeric(10,2) NOT NULL,
    currency character varying(10) DEFAULT 'INR'::character varying,
    gateway_order_id character varying(255) NOT NULL,
    gateway_payment_id character varying(255),
    status public.payment_status DEFAULT 'PENDING'::public.payment_status,
    created_at timestamp with time zone DEFAULT now()
);


--
-- Name: signals; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.signals (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    symbol character varying(20) DEFAULT 'XAUUSD'::character varying NOT NULL,
    direction public.trade_direction NOT NULL,
    entry_zone character varying(50) NOT NULL,
    stop_loss numeric(12,4) NOT NULL,
    tp1 numeric(12,4) NOT NULL,
    tp2 numeric(12,4),
    risk_reward character varying(20),
    timeframe character varying(20) DEFAULT '1H'::character varying,
    analysis text,
    status public.signal_status DEFAULT 'ACTIVE'::public.signal_status,
    pips_gained numeric(8,2) DEFAULT 0.00,
    telegram_message_id bigint,
    created_by uuid,
    closed_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now()
);


--
-- Name: subscriptions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.subscriptions (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    user_id uuid NOT NULL,
    plan public.plan_tier DEFAULT 'FREE'::public.plan_tier NOT NULL,
    status public.sub_status DEFAULT 'ACTIVE'::public.sub_status NOT NULL,
    start_date timestamp with time zone DEFAULT now() NOT NULL,
    expiry_date timestamp with time zone,
    telegram_invite_link text,
    created_at timestamp with time zone DEFAULT now()
);


--
-- Name: trading_classes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.trading_classes (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    title character varying(200) NOT NULL,
    topic character varying(255) NOT NULL,
    description text,
    scheduled_at timestamp with time zone NOT NULL,
    live_meeting_link text,
    min_plan_required public.plan_tier DEFAULT 'PRO'::public.plan_tier,
    reminder_24h_sent boolean DEFAULT false,
    reminder_30m_sent boolean DEFAULT false,
    created_at timestamp with time zone DEFAULT now(),
    recording_url text,
    status character varying(30) DEFAULT 'UPCOMING'::character varying
);


--
-- Name: user_broker_accounts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.user_broker_accounts (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    user_id uuid NOT NULL,
    broker_id uuid,
    broker_account_number character varying(100) NOT NULL,
    is_verified boolean DEFAULT false,
    created_at timestamp with time zone DEFAULT now()
);


--
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    id uuid DEFAULT public.uuid_generate_v4() NOT NULL,
    full_name character varying(120) NOT NULL,
    email character varying(255) NOT NULL,
    mobile character varying(20) NOT NULL,
    password_hash text NOT NULL,
    role public.user_role DEFAULT 'USER'::public.user_role,
    is_verified boolean DEFAULT false,
    telegram_user_id bigint,
    telegram_username character varying(100),
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);


--
-- Data for Name: broker_links; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.broker_links (id, broker_name, referral_url, ib_code, instructions, is_active, updated_at) FROM stdin;
3f55bbed-297b-4f39-823f-4b59fedfdb55	Exness	https://one.exness.link/a/tradenova	TRADENOVA	Create account using this link for Gold/XAUUSD trading.	t	2026-12-12 19:57:23.392311+00
\.


--
-- Data for Name: class_recordings; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.class_recordings (id, class_id, title, module_category, sequence_order, video_hls_path, duration_minutes, min_plan_required, created_at) FROM stdin;
\.


--
-- Data for Name: copy_strategies; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.copy_strategies (id, name, symbol, risk_level, min_capital, monthly_return_pct, description, is_active, created_at) FROM stdin;
\.


--
-- Data for Name: copy_subscribers; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.copy_subscribers (id, user_id, strategy_id, broker_account_id, lot_multiplier, is_active, created_at) FROM stdin;
\.


--
-- Data for Name: notifications; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.notifications (id, user_id, title, message, is_read, created_at) FROM stdin;
\.


--
-- Data for Name: payments; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.payments (id, user_id, plan, amount, currency, gateway_order_id, gateway_payment_id, status, created_at) FROM stdin;
\.


--
-- Data for Name: signals; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.signals (id, symbol, direction, entry_zone, stop_loss, tp1, tp2, risk_reward, timeframe, analysis, status, pips_gained, telegram_message_id, created_by, closed_at, created_at) FROM stdin;
\.


--
-- Data for Name: subscriptions; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.subscriptions (id, user_id, plan, status, start_date, expiry_date, telegram_invite_link, created_at) FROM stdin;
\.


--
-- Data for Name: trading_classes; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.trading_classes (id, title, topic, description, scheduled_at, live_meeting_link, min_plan_required, reminder_24h_sent, reminder_30m_sent, created_at, recording_url, status) FROM stdin;
\.


--
-- Data for Name: user_broker_accounts; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.user_broker_accounts (id, user_id, broker_id, broker_account_number, is_verified, created_at) FROM stdin;
\.


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.users (id, full_name, email, mobile, password_hash, role, is_verified, telegram_user_id, telegram_username, created_at, updated_at) FROM stdin;
24530d1d-704e-420f-88d5-43b715d4b6c5	Anubhav mishra	anubhavmishra458282@gmail.com	7307277988	$2b$12$n5SyY1YD7QVoDMSkHPOHbOA7SSvPQWQMdJCLg6cKopTGEldYhhN46	USER	f	\N	\N	2026-12-14 20:06:40.510606+00	2026-12-14 20:06:40.510606+00
acab6c25-4899-40e2-b60e-6b4c10920015	Himanshu Singh	hs768522@gmail.com	9305178117	$2b$12$Mde94bHVp4EZGnd9OpZSAeHQ/YqHLrjeIn8P6/0RNiFTlE41LTVSG	USER	f	\N	\N	2026-12-15 02:33:02.593733+00	2026-12-15 02:33:02.593733+00
\.


--
-- Name: broker_links broker_links_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.broker_links
    ADD CONSTRAINT broker_links_pkey PRIMARY KEY (id);


--
-- Name: class_recordings class_recordings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.class_recordings
    ADD CONSTRAINT class_recordings_pkey PRIMARY KEY (id);


--
-- Name: copy_strategies copy_strategies_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.copy_strategies
    ADD CONSTRAINT copy_strategies_pkey PRIMARY KEY (id);


--
-- Name: copy_subscribers copy_subscribers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.copy_subscribers
    ADD CONSTRAINT copy_subscribers_pkey PRIMARY KEY (id);


--
-- Name: notifications notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_pkey PRIMARY KEY (id);


--
-- Name: payments payments_gateway_order_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payments
    ADD CONSTRAINT payments_gateway_order_id_key UNIQUE (gateway_order_id);


--
-- Name: payments payments_gateway_payment_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payments
    ADD CONSTRAINT payments_gateway_payment_id_key UNIQUE (gateway_payment_id);


--
-- Name: payments payments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payments
    ADD CONSTRAINT payments_pkey PRIMARY KEY (id);


--
-- Name: signals signals_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.signals
    ADD CONSTRAINT signals_pkey PRIMARY KEY (id);


--
-- Name: subscriptions subscriptions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscriptions
    ADD CONSTRAINT subscriptions_pkey PRIMARY KEY (id);


--
-- Name: trading_classes trading_classes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.trading_classes
    ADD CONSTRAINT trading_classes_pkey PRIMARY KEY (id);


--
-- Name: user_broker_accounts user_broker_accounts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_broker_accounts
    ADD CONSTRAINT user_broker_accounts_pkey PRIMARY KEY (id);


--
-- Name: users users_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key UNIQUE (email);


--
-- Name: users users_mobile_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_mobile_key UNIQUE (mobile);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: users users_telegram_user_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_telegram_user_id_key UNIQUE (telegram_user_id);


--
-- Name: class_recordings class_recordings_class_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.class_recordings
    ADD CONSTRAINT class_recordings_class_id_fkey FOREIGN KEY (class_id) REFERENCES public.trading_classes(id) ON DELETE SET NULL;


--
-- Name: copy_subscribers copy_subscribers_broker_account_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.copy_subscribers
    ADD CONSTRAINT copy_subscribers_broker_account_id_fkey FOREIGN KEY (broker_account_id) REFERENCES public.user_broker_accounts(id);


--
-- Name: copy_subscribers copy_subscribers_strategy_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.copy_subscribers
    ADD CONSTRAINT copy_subscribers_strategy_id_fkey FOREIGN KEY (strategy_id) REFERENCES public.copy_strategies(id);


--
-- Name: copy_subscribers copy_subscribers_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.copy_subscribers
    ADD CONSTRAINT copy_subscribers_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: notifications notifications_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: payments payments_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payments
    ADD CONSTRAINT payments_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: signals signals_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.signals
    ADD CONSTRAINT signals_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id);


--
-- Name: subscriptions subscriptions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscriptions
    ADD CONSTRAINT subscriptions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: user_broker_accounts user_broker_accounts_broker_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_broker_accounts
    ADD CONSTRAINT user_broker_accounts_broker_id_fkey FOREIGN KEY (broker_id) REFERENCES public.broker_links(id);


--
-- Name: user_broker_accounts user_broker_accounts_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_broker_accounts
    ADD CONSTRAINT user_broker_accounts_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict 82BesJUnl3jo3zApP2aU2HSBKtxukeQ6HG2NOp5oH3zNSVdQiguVksdPYTo8y8P

