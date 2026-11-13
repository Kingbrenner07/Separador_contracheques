/*
# Create allowed_emails table (access control)

1. Purpose
- Controla quais e-mails têm permissão para criar conta e acessar o app.
- Apenas o administrador (via service role / painel Supabase) insere linhas.
- O frontend (anon key) consulta a tabela para validar o e-mail antes de
  chamar supabase.auth.signUp.

2. New Tables
- `allowed_emails`
  - `email` (text, primary key) — e-mail autorizado, em minúsculas.
  - `created_at` (timestamptz, default now()) — quando foi adicionado.

3. Security
- RLS habilitado.
- SELECT liberado para `anon, authenticated`: o app precisa consultar
  se um e-mail está na lista ANTES do login (sem sessão ainda). É leitura
  de uma lista de permissão, não de dados sensíveis.
- INSERT/UPDATE/DELETE apenas para `service_role` (admin), bloqueados
  para o cliente anônimo. Nenhum usuário comum pode se autoautorizar.
*/

CREATE TABLE IF NOT EXISTS allowed_emails (
  email text PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE allowed_emails ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anyone_can_read_allowlist" ON allowed_emails;
CREATE POLICY "anyone_can_read_allowlist"
  ON allowed_emails FOR SELECT
  TO anon, authenticated
  USING (true);

-- service_role bypasses RLS, so no INSERT/UPDATE/DELETE policies needed.
-- Explicitly block anon/authenticated from mutating the allowlist.
DROP POLICY IF EXISTS "block_anon_insert_allowlist" ON allowed_emails;
CREATE POLICY "block_anon_insert_allowlist"
  ON allowed_emails FOR INSERT
  TO anon, authenticated
  WITH CHECK (false);

DROP POLICY IF EXISTS "block_anon_update_allowlist" ON allowed_emails;
CREATE POLICY "block_anon_update_allowlist"
  ON allowed_emails FOR UPDATE
  TO anon, authenticated
  USING (false) WITH CHECK (false);

DROP POLICY IF EXISTS "block_anon_delete_allowlist" ON allowed_emails;
CREATE POLICY "block_anon_delete_allowlist"
  ON allowed_emails FOR DELETE
  TO anon, authenticated
  USING (false);
