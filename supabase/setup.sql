-- Configuração completa do banco (equivale às 3 migrations desta pasta).
-- Cole tudo no SQL Editor do Supabase e clique em Run.
-- ANTES: troque admin@empresa.com (no final) pelo e-mail do administrador.

CREATE TABLE IF NOT EXISTS allowed_emails (
  email text PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS admins (
  email text PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE allowed_emails ENABLE ROW LEVEL SECURITY;
ALTER TABLE admins ENABLE ROW LEVEL SECURITY;

-- Leitura pública: o app consulta as listas antes do login
DROP POLICY IF EXISTS "anyone_can_read_allowlist" ON allowed_emails;
CREATE POLICY "anyone_can_read_allowlist" ON allowed_emails FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anyone_can_read_admins" ON admins;
CREATE POLICY "anyone_can_read_admins" ON admins FOR SELECT TO anon, authenticated USING (true);

-- admins: ninguém altera pelo app (só pelo painel do Supabase)
DROP POLICY IF EXISTS "block_anon_insert_admins" ON admins;
CREATE POLICY "block_anon_insert_admins" ON admins FOR INSERT TO anon, authenticated WITH CHECK (false);
DROP POLICY IF EXISTS "block_anon_update_admins" ON admins;
CREATE POLICY "block_anon_update_admins" ON admins FOR UPDATE TO anon, authenticated USING (false) WITH CHECK (false);
DROP POLICY IF EXISTS "block_anon_delete_admins" ON admins;
CREATE POLICY "block_anon_delete_admins" ON admins FOR DELETE TO anon, authenticated USING (false);

-- allowed_emails: só administradores logados alteram
DROP POLICY IF EXISTS "admin_insert_allowlist" ON allowed_emails;
CREATE POLICY "admin_insert_allowlist" ON allowed_emails FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM admins WHERE admins.email = lower(auth.jwt() ->> 'email')));
DROP POLICY IF EXISTS "admin_delete_allowlist" ON allowed_emails;
CREATE POLICY "admin_delete_allowlist" ON allowed_emails FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM admins WHERE admins.email = lower(auth.jwt() ->> 'email')));
DROP POLICY IF EXISTS "admin_update_allowlist" ON allowed_emails;
CREATE POLICY "admin_update_allowlist" ON allowed_emails FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM admins WHERE admins.email = lower(auth.jwt() ->> 'email')))
  WITH CHECK (EXISTS (SELECT 1 FROM admins WHERE admins.email = lower(auth.jwt() ->> 'email')));

-- Primeiro administrador (em minúsculas). Ele também precisa estar na lista para se cadastrar.
INSERT INTO admins (email) VALUES ('admin@empresa.com') ON CONFLICT DO NOTHING;
INSERT INTO allowed_emails (email) VALUES ('admin@empresa.com') ON CONFLICT DO NOTHING;
