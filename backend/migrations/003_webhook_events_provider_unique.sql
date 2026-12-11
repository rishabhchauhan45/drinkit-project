-- 003_webhook_events_provider_unique.sql
-- Scope webhook_events uniqueness to (provider, idempotency_key) so ghl_outbound,
-- email_outbound, and ghl_inbound can share `<orderId>:<status>` keys without colliding.

DO $$
DECLARE
  constraint_rec RECORD;
BEGIN
  FOR constraint_rec IN
    SELECT c.conname
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    JOIN pg_namespace n ON n.oid = t.relnamespace
    WHERE n.nspname = 'public'
      AND t.relname = 'webhook_events'
      AND c.contype = 'u'
      AND array_length(c.conkey, 1) = 1
      AND (
        SELECT a.attname
        FROM pg_attribute a
        WHERE a.attrelid = t.oid AND a.attnum = c.conkey[1]
      ) = 'idempotency_key'
  LOOP
    EXECUTE format('ALTER TABLE public.webhook_events DROP CONSTRAINT %I', constraint_rec.conname);
  END LOOP;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    JOIN pg_namespace n ON n.oid = t.relnamespace
    WHERE n.nspname = 'public'
      AND t.relname = 'webhook_events'
      AND c.conname = 'webhook_events_provider_idempotency_key_unique'
  ) THEN
    ALTER TABLE public.webhook_events
      ADD CONSTRAINT webhook_events_provider_idempotency_key_unique UNIQUE (provider, idempotency_key);
  END IF;
END
$$;
