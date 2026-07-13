-- ============================================================
-- TerraPulse Supabase Schema
-- Execute this entire file in the Supabase SQL Editor
-- ============================================================

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ------------------------------------------------------------
-- 1. PROFILES TABLE
-- Links each auth user to a public profile row.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name   TEXT,
  avatar_url  TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Auto-create a profile row when a new user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, full_name)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'name', '')
  );
  RETURN NEW;
END;
$$;

-- Trigger the function every time a user is created
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Row-Level Security (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "profiles_select_own"
  ON public.profiles FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "profiles_update_own"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = user_id);

-- ------------------------------------------------------------
-- 2. IMPACT LOGS TABLE
-- Stores micro-environmental sensor data logs recorded by users.
-- Matches the "Impact Logs" landing page feature.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.impact_logs (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id           UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  zone_label        TEXT NOT NULL DEFAULT 'Default',
  temperature       DOUBLE PRECISION,
  humidity          DOUBLE PRECISION,
  air_quality_index DOUBLE PRECISION,
  soil_moisture     DOUBLE PRECISION,
  logged_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.impact_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "impact_logs_select_own"
  ON public.impact_logs FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "impact_logs_insert_own"
  ON public.impact_logs FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "impact_logs_delete_own"
  ON public.impact_logs FOR DELETE
  USING (auth.uid() = user_id);

-- ------------------------------------------------------------
-- 3. ALERT THRESHOLDS TABLE
-- Allows users to define custom thresholds for AQI, CO2,
-- temperature, and humidity.
-- Matches the "Alert Thresholds" landing page feature.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.alert_thresholds (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id             UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  metric              TEXT NOT NULL CHECK (metric IN ('aqi', 'temperature', 'humidity', 'co2', 'pm2_5', 'ozone')),
  min_threshold       DOUBLE PRECISION,
  max_threshold       DOUBLE PRECISION,
  enabled             BOOLEAN NOT NULL DEFAULT true,
  notification_method TEXT DEFAULT 'in_app',   -- 'in_app', 'email', 'sms'
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, metric)
);

ALTER TABLE public.alert_thresholds ENABLE ROW LEVEL SECURITY;

CREATE POLICY "alert_thresholds_select_own"
  ON public.alert_thresholds FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "alert_thresholds_insert_own"
  ON public.alert_thresholds FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "alert_thresholds_update_own"
  ON public.alert_thresholds FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "alert_thresholds_delete_own"
  ON public.alert_thresholds FOR DELETE
  USING (auth.uid() = user_id);

-- ------------------------------------------------------------
-- 4. AI ANALYSIS TABLE
-- Caches Gemini analysis results so users can revisit past reports.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.ai_analysis (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  prompt_text     TEXT NOT NULL,
  response_text   TEXT NOT NULL,
  metric_snapshot JSONB,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.ai_analysis ENABLE ROW LEVEL SECURITY;

CREATE POLICY "ai_analysis_select_own"
  ON public.ai_analysis FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "ai_analysis_insert_own"
  ON public.ai_analysis FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "ai_analysis_delete_own"
  ON public.ai_analysis FOR DELETE
  USING (auth.uid() = user_id);

-- ------------------------------------------------------------
-- 5. BIO_JOURNAL TABLE
-- Stores organic journal notes with timestamps + metric snapshot.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.bio_journal (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  content         TEXT NOT NULL,
  metric_snapshot JSONB,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.bio_journal ENABLE ROW LEVEL SECURITY;

CREATE POLICY "bio_journal_select_own"
  ON public.bio_journal FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "bio_journal_insert_own"
  ON public.bio_journal FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "bio_journal_delete_own"
  ON public.bio_journal FOR DELETE
  USING (auth.uid() = user_id);

-- ------------------------------------------------------------
-- 6. USER_COORDINATES TABLE
-- Persists the user's lat/lng for dashboard API calls.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_coordinates (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id    UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  latitude   DOUBLE PRECISION NOT NULL DEFAULT 40.7128,
  longitude  DOUBLE PRECISION NOT NULL DEFAULT -74.0060,
  label      TEXT DEFAULT 'Default',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.user_coordinates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "user_coordinates_select_own"
  ON public.user_coordinates FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "user_coordinates_insert_own"
  ON public.user_coordinates FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "user_coordinates_update_own"
  ON public.user_coordinates FOR UPDATE
  USING (auth.uid() = user_id);

-- ------------------------------------------------------------
-- 7. INDEXES for performance
-- ------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_impact_logs_user_id    ON public.impact_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_impact_logs_logged_at  ON public.impact_logs(logged_at DESC);
CREATE INDEX IF NOT EXISTS idx_alert_thresholds_user   ON public.alert_thresholds(user_id);
CREATE INDEX IF NOT EXISTS idx_ai_analysis_user_id    ON public.ai_analysis(user_id);
CREATE INDEX IF NOT EXISTS idx_ai_analysis_created_at ON public.ai_analysis(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_bio_journal_user_id    ON public.bio_journal(user_id);
CREATE INDEX IF NOT EXISTS idx_bio_journal_created_at ON public.bio_journal(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_profiles_user_id       ON public.profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_coordinates_user_id    ON public.user_coordinates(user_id);
