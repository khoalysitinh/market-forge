-- Existing sessions have no trustworthy per-session proof; require verification again.
ALTER TABLE signup_sessions ADD COLUMN proof ENUM('NONE','EMAIL','PASSWORD') NOT NULL DEFAULT 'NONE';
UPDATE signup_sessions SET revoked_at = CURRENT_TIMESTAMP(6) WHERE revoked_at IS NULL;
