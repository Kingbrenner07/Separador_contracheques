/*
# Add admins table + allow admin-managed allowlist mutations

1. Purpose
- Permite que um administrador gerencie a allowlist (allowed_emails)
  diretamente pela interface, sem precisar do painel do Supabase.
- O admin é identificado por e-mail na tabela `admins`.
- Apenas usuários cujo e-mail está em `admins` podem inserir/remover
  linhas em `allowed_emails`.

2. New Tables
- `admins`
  - `email` (text, primary key) — e-mail do administrador, em minúsculas.
  - `created_at` (timestamptz, default now()).

3. Security — admins table
- RLS habilitado.
- SELECT para anon, authenticated: o app precisa consultar se o usuário
  logado é admin (leitura de lista de e-mails autorizados como admin).
- INSERT/UPDATE/DELETE bloqueados para anon/authenticated (apenas
  service_role pode adicionar admins, via painel Supabase).

4. Security — allowed_emails table (updated policies)
- SELECT continua liberado para anon, authenticated (validação no signup).
- INSERT/UPDATE/DELETE: agora permitidos apenas para authenticated cujo
  e-mail está na tabela `admins`. Substitui as policies anteriores que
  bloqueavam tudo.

5. Important Notes
1. Para nomear o primeiro admin, insira o e-mail via painel do Supabase
   (Table Editor) ou SQL com service role:
     insert into admins (email) values ('admin@empresa.com');
2. A partir daí, esse usuário logado consegue adicionar/remover e-mails
   da allowlist pela tela de admin no app.
3. O e-mail do admin também deve estar em allowed_emails se ele precisar
   se cadastrar; ou pode ser criado diretamente no Auth do Supabase.
*/

CREATE TABLE IF NOT EXISTS admins (
  email text PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE admins ENABLE ROW LEVEL SECURITY;

-- Leitura: qualquer um pode consultar (app checa se o logado é admin)
DROP POLICY IF EXISTS "anyone_can_read_admins" ON admins;
CREATE POLICY "anyone_can_read_admins"
  ON admins FOR SELECT
  TO anon, authenticated
  USING (true);

-- Bloqueia mutações por anon/authenticated (service_role bypassa RLS)
DROP POLICY IF EXISTS "block_anon_insert_admins" ON admins;
CREATE POLICY "block_anon_insert_admins"
  ON admins FOR INSERT
  TO anon, authenticated
  WITH CHECK (false);

DROP POLICY IF EXISTS "block_anon_update_admins" ON admins;
CREATE POLICY "block_anon_update_admins"
  ON admins FOR UPDATE
  TO anon, authenticated
  USING (false) WITH CHECK (false);

DROP POLICY IF EXISTS "block_anon_delete_admins" ON admins;
CREATE POLICY "block_anon_delete_admins"
  ON admins FOR DELETE
  TO anon, authenticated
  USING (false);

-- === allowed_emails: atualiza policies de mutação ===

-- Remove as policies bloqueadoras anteriores
DROP POLICY IF EXISTS "block_anon_insert_allowlist" ON allowed_emails;
DROP POLICY IF EXISTS "block_anon_update_allowlist" ON allowed_emails;
DROP POLICY IF EXISTS "block_anon_delete_allowlist" ON allowed_emails;

-- INSERT: apenas admin autenticado
DROP POLICY IF EXISTS "admin_insert_allowlist" ON allowed_emails;
CREATE POLICY "admin_insert_allowlist"
  ON allowed_emails FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM admins WHERE admins.email = auth.email()::text)
  );

-- DELETE: apenas admin autenticado
DROP POLICY IF EXISTS "admin_delete_allowlist" ON allowed_emails;
CREATE POLICY "admin_delete_allowlist"
  ON allowed_emails FOR DELETE
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM admins WHERE admins.email = auth.email()::text)
  );

-- UPDATE: apenas admin autenticado (permite renomear e-mail)
DROP POLICY IF EXISTS "admin_update_allowlist" ON allowed_emails;
CREATE POLICY "admin_update_allowlist"
  ON allowed_emails FOR UPDATE
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM admins WHERE admins.email = auth.email()::text)
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM admins WHERE admins.email = auth.email()::text)
  );
