-- 002_enable_rls_policies.sql
-- Non-superuser application role + forced PostgreSQL Row-Level Security policies

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'drinkit_app_user') THEN
    CREATE ROLE drinkit_app_user NOLOGIN NOBYPASSRLS;
  END IF;

  -- Allow the migrating/connection owner role to execute SET LOCAL ROLE drinkit_app_user (PostgreSQL 16+)
  IF current_user <> 'drinkit_app_user' THEN
    EXECUTE format('GRANT drinkit_app_user TO %I WITH INHERIT FALSE, SET TRUE', current_user);
  END IF;
END
$$;

GRANT USAGE ON SCHEMA public TO drinkit_app_user;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO drinkit_app_user;
GRANT USAGE, SELECT, UPDATE ON ALL SEQUENCES IN SCHEMA public TO drinkit_app_user;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO drinkit_app_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT USAGE, SELECT, UPDATE ON SEQUENCES TO drinkit_app_user;

-- Enable and force RLS across tenant-scoped core tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE users FORCE ROW LEVEL SECURITY;

ALTER TABLE addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE addresses FORCE ROW LEVEL SECURITY;

ALTER TABLE age_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE age_verifications FORCE ROW LEVEL SECURITY;

ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders FORCE ROW LEVEL SECURITY;

ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items FORCE ROW LEVEL SECURITY;

ALTER TABLE dispatch_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE dispatch_assignments FORCE ROW LEVEL SECURITY;

-- Drop existing policies if re-applied to guarantee idempotency
DROP POLICY IF EXISTS users_admin_all ON users;
DROP POLICY IF EXISTS users_customer_self ON users;
DROP POLICY IF EXISTS users_customer_select_self ON users;
DROP POLICY IF EXISTS users_customer_update_self ON users;

DROP POLICY IF EXISTS addresses_admin_all ON addresses;
DROP POLICY IF EXISTS addresses_customer_own ON addresses;

DROP POLICY IF EXISTS age_verifications_admin_all ON age_verifications;
DROP POLICY IF EXISTS age_verifications_customer_own ON age_verifications;

DROP POLICY IF EXISTS orders_admin_all ON orders;
DROP POLICY IF EXISTS orders_customer_own ON orders;
DROP POLICY IF EXISTS orders_rider_assigned ON orders;
DROP POLICY IF EXISTS orders_rider_select ON orders;
DROP POLICY IF EXISTS orders_rider_update ON orders;

DROP POLICY IF EXISTS order_items_admin_all ON order_items;
DROP POLICY IF EXISTS order_items_customer_own ON order_items;

DROP POLICY IF EXISTS dispatch_assignments_admin_all ON dispatch_assignments;
DROP POLICY IF EXISTS dispatch_assignments_rider_assigned ON dispatch_assignments;
DROP POLICY IF EXISTS dispatch_assignments_rider_select ON dispatch_assignments;
DROP POLICY IF EXISTS dispatch_assignments_rider_update ON dispatch_assignments;

-- ---------------------------------------------------------------------------
-- 1. users
-- ---------------------------------------------------------------------------
CREATE POLICY users_admin_all ON users
  FOR ALL
  TO drinkit_app_user
  USING (current_setting('app.current_role', true) = 'admin')
  WITH CHECK (current_setting('app.current_role', true) = 'admin');

CREATE POLICY users_customer_select_self ON users
  FOR SELECT
  TO drinkit_app_user
  USING (
    current_setting('app.current_role', true) = 'customer'
    AND id::text = current_setting('app.current_user_id', true)
  );

CREATE POLICY users_customer_update_self ON users
  FOR UPDATE
  TO drinkit_app_user
  USING (
    current_setting('app.current_role', true) = 'customer'
    AND id::text = current_setting('app.current_user_id', true)
  )
  WITH CHECK (
    current_setting('app.current_role', true) = 'customer'
    AND id::text = current_setting('app.current_user_id', true)
    AND role = 'customer'
  );

-- ---------------------------------------------------------------------------
-- 2. addresses
-- ---------------------------------------------------------------------------
CREATE POLICY addresses_admin_all ON addresses
  FOR ALL
  TO drinkit_app_user
  USING (current_setting('app.current_role', true) = 'admin')
  WITH CHECK (current_setting('app.current_role', true) = 'admin');

CREATE POLICY addresses_customer_own ON addresses
  FOR ALL
  TO drinkit_app_user
  USING (
    current_setting('app.current_role', true) = 'customer'
    AND user_id::text = current_setting('app.current_user_id', true)
  )
  WITH CHECK (
    current_setting('app.current_role', true) = 'customer'
    AND user_id::text = current_setting('app.current_user_id', true)
  );

-- ---------------------------------------------------------------------------
-- 3. age_verifications
-- ---------------------------------------------------------------------------
CREATE POLICY age_verifications_admin_all ON age_verifications
  FOR ALL
  TO drinkit_app_user
  USING (current_setting('app.current_role', true) = 'admin')
  WITH CHECK (current_setting('app.current_role', true) = 'admin');

CREATE POLICY age_verifications_customer_own ON age_verifications
  FOR ALL
  TO drinkit_app_user
  USING (
    current_setting('app.current_role', true) = 'customer'
    AND user_id::text = current_setting('app.current_user_id', true)
  )
  WITH CHECK (
    current_setting('app.current_role', true) = 'customer'
    AND user_id::text = current_setting('app.current_user_id', true)
  );

-- ---------------------------------------------------------------------------
-- 4. orders
-- ---------------------------------------------------------------------------
CREATE POLICY orders_admin_all ON orders
  FOR ALL
  TO drinkit_app_user
  USING (current_setting('app.current_role', true) = 'admin')
  WITH CHECK (current_setting('app.current_role', true) = 'admin');

CREATE POLICY orders_customer_own ON orders
  FOR ALL
  TO drinkit_app_user
  USING (
    current_setting('app.current_role', true) = 'customer'
    AND user_id::text = current_setting('app.current_user_id', true)
  )
  WITH CHECK (
    current_setting('app.current_role', true) = 'customer'
    AND user_id::text = current_setting('app.current_user_id', true)
  );

CREATE POLICY orders_rider_select ON orders
  FOR SELECT
  TO drinkit_app_user
  USING (
    current_setting('app.current_role', true) = 'rider'
    AND rider_id::text = current_setting('app.current_user_id', true)
  );

CREATE POLICY orders_rider_update ON orders
  FOR UPDATE
  TO drinkit_app_user
  USING (
    current_setting('app.current_role', true) = 'rider'
    AND rider_id::text = current_setting('app.current_user_id', true)
  )
  WITH CHECK (
    current_setting('app.current_role', true) = 'rider'
    AND rider_id::text = current_setting('app.current_user_id', true)
  );

-- ---------------------------------------------------------------------------
-- 5. order_items
-- ---------------------------------------------------------------------------
CREATE POLICY order_items_admin_all ON order_items
  FOR ALL
  TO drinkit_app_user
  USING (current_setting('app.current_role', true) = 'admin')
  WITH CHECK (current_setting('app.current_role', true) = 'admin');

CREATE POLICY order_items_customer_own ON order_items
  FOR ALL
  TO drinkit_app_user
  USING (
    current_setting('app.current_role', true) = 'customer'
    AND EXISTS (
      SELECT 1
      FROM orders o
      WHERE o.id = order_items.order_id
        AND o.user_id::text = current_setting('app.current_user_id', true)
    )
  )
  WITH CHECK (
    current_setting('app.current_role', true) = 'customer'
    AND EXISTS (
      SELECT 1
      FROM orders o
      WHERE o.id = order_items.order_id
        AND o.user_id::text = current_setting('app.current_user_id', true)
    )
  );

-- ---------------------------------------------------------------------------
-- 6. dispatch_assignments
-- ---------------------------------------------------------------------------
CREATE POLICY dispatch_assignments_admin_all ON dispatch_assignments
  FOR ALL
  TO drinkit_app_user
  USING (current_setting('app.current_role', true) = 'admin')
  WITH CHECK (current_setting('app.current_role', true) = 'admin');

CREATE POLICY dispatch_assignments_rider_select ON dispatch_assignments
  FOR SELECT
  TO drinkit_app_user
  USING (
    current_setting('app.current_role', true) = 'rider'
    AND rider_id::text = current_setting('app.current_user_id', true)
  );

CREATE POLICY dispatch_assignments_rider_update ON dispatch_assignments
  FOR UPDATE
  TO drinkit_app_user
  USING (
    current_setting('app.current_role', true) = 'rider'
    AND rider_id::text = current_setting('app.current_user_id', true)
  )
  WITH CHECK (
    current_setting('app.current_role', true) = 'rider'
    AND rider_id::text = current_setting('app.current_user_id', true)
  );
