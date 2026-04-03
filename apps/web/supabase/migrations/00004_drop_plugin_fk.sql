-- Drop the foreign key from app_sessions to plugins.
-- Plugin definitions live in the code registry, not in the DB.
-- The plugins table can still be used for dynamic/future plugins,
-- but app_sessions should not be blocked by it.

ALTER TABLE app_sessions DROP CONSTRAINT IF EXISTS app_sessions_plugin_id_fkey;
