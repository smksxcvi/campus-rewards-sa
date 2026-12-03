-- Append-only / insert-only enforcement at the database level (security baseline S-30).
-- The application role cannot alter or remove audit / history / ledger rows.
-- NOTE: run this after tables exist; safe to re-run.

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'crsa_app') THEN
    REVOKE UPDATE, DELETE, TRUNCATE ON audit_event FROM crsa_app;
    REVOKE UPDATE, DELETE, TRUNCATE ON event_status_history FROM crsa_app;
    REVOKE UPDATE, DELETE, TRUNCATE ON event_correction FROM crsa_app;
    REVOKE UPDATE, DELETE, TRUNCATE ON reward_ledger_entry FROM crsa_app;
  END IF;
END $$;

-- Reward ledger: no application-side UPDATE/DELETE at all (mirror at app layer too).
-- (Keep SELECT + INSERT for crsa_app.)
