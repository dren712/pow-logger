-- Durable L2 snapshot cache for GitHub profiles, year stats, and repo spotlights.
CREATE TABLE IF NOT EXISTS public.profile_snapshots (
  cache_key text PRIMARY KEY,
  kind text NOT NULL,
  payload jsonb NOT NULL,
  fetched_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL
);

CREATE INDEX IF NOT EXISTS profile_snapshots_expires_at_idx
  ON public.profile_snapshots (expires_at);

ALTER TABLE public.profile_snapshots ENABLE ROW LEVEL SECURITY;

-- Access goes through the service role only; no public read/write policies are defined.
REVOKE ALL ON TABLE public.profile_snapshots FROM anon, authenticated;
