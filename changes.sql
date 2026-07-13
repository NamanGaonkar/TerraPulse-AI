-- ============================================================
-- TerraPulse — Changes for Dashboard Features
-- Execute this file in the Supabase SQL Editor
-- AFTER running supabase-schema.sql
-- ============================================================

-- ------------------------------------------------------------
-- 1. Add notification_prefs column to profiles table
-- Stores email/sms/in-app notification preferences as JSON
-- ------------------------------------------------------------
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS notification_prefs JSONB DEFAULT '{"email": false, "sms": false, "in_app": true}';

-- ------------------------------------------------------------
-- 2. Add log_interval column to user_coordinates table
-- Stores the user's preferred logging interval in seconds
-- ------------------------------------------------------------
ALTER TABLE public.user_coordinates
ADD COLUMN IF NOT EXISTS log_interval INTEGER DEFAULT 60;

-- ------------------------------------------------------------
-- 3. Create chat_history table for AI chatbot conversations
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.chat_history (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role        TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content     TEXT NOT NULL,
  metadata    JSONB,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.chat_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "chat_history_select_own"
  ON public.chat_history FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "chat_history_insert_own"
  ON public.chat_history FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "chat_history_delete_own"
  ON public.chat_history FOR DELETE
  USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_chat_history_user_id ON public.chat_history(user_id);
CREATE INDEX IF NOT EXISTS idx_chat_history_created_at ON public.chat_history(created_at DESC);

-- ------------------------------------------------------------
-- 4. Add export_logs tracking table (optional)
-- Tracks when users export data
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.export_logs (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  format      TEXT NOT NULL CHECK (format IN ('csv', 'json', 'pdf')),
  metric_count INTEGER,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.export_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "export_logs_select_own"
  ON public.export_logs FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "export_logs_insert_own"
  ON public.export_logs FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_export_logs_user_id ON public.export_logs(user_id);
