-- K-26 Server-Side Leaderboard Anti-Cheat Validation
-- Paste and run in Supabase SQL Editor (Project -> SQL Editor -> New Query)

ALTER TABLE public.k26_leaderboard
  DROP CONSTRAINT IF EXISTS k26_time_bounds,
  DROP CONSTRAINT IF EXISTS k26_kills_bounds,
  DROP CONSTRAINT IF EXISTS k26_corr_bounds,
  DROP CONSTRAINT IF EXISTS k26_callsign_len;

ALTER TABLE public.k26_leaderboard
  ADD CONSTRAINT k26_time_bounds CHECK (time_sec >= 0 AND time_sec <= 7200),
  ADD CONSTRAINT k26_kills_bounds CHECK (kills >= 0 AND kills <= (time_sec * 5 + 30)),
  ADD CONSTRAINT k26_corr_bounds CHECK (corruption >= 0 AND corruption <= 100),
  ADD CONSTRAINT k26_callsign_len CHECK (char_length(callsign) BETWEEN 1 AND 16);

-- Optional rate-limit / integrity index for weekly rankings
CREATE INDEX IF NOT EXISTS idx_k26_leaderboard_created_at
  ON public.k26_leaderboard (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_k26_leaderboard_time_kills
  ON public.k26_leaderboard (time_sec DESC, kills DESC);
