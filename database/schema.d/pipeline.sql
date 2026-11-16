-- [pipeline] Revocation record for certificates. Idempotent.
ALTER TABLE certificates ADD COLUMN IF NOT EXISTS revoked_at TIMESTAMPTZ;
ALTER TABLE certificates ADD COLUMN IF NOT EXISTS revoked_by TEXT REFERENCES users (id);
ALTER TABLE certificates ADD COLUMN IF NOT EXISTS revoke_reason TEXT;
