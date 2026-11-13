/*
# Fix allowlist/admin policies to use auth.jwt() instead of auth.email()

1. Purpose
- Corrige as policies de INSERT/UPDATE/DELETE em allowed_emails que
  usavam auth.email() (função inexistente). Agora extraímos o e-mail
  do JWT via (auth.jwt() ->> 'email').

2. Modified Tables
- `allowed_emails` — policies de INSERT/UPDATE/DELETE recriadas.
- `admins` — sem mudanças (SELECT já é público, mutações bloqueadas).

3. Security
- Mesma lógica: apenas authenticated cujo e-mail está em `admins`
  pode mutar allowed_emails.
*/

DROP POLICY IF EXISTS "admin_insert_allowlist" ON allowed_emails;
CREATE POLICY "admin_insert_allowlist"
  ON allowed_emails FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM admins
      WHERE admins.email = lower((auth.jwt() ->> 'email'))
    )
  );

DROP POLICY IF EXISTS "admin_delete_allowlist" ON allowed_emails;
CREATE POLICY "admin_delete_allowlist"
  ON allowed_emails FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admins
      WHERE admins.email = lower((auth.jwt() ->> 'email'))
    )
  );

DROP POLICY IF EXISTS "admin_update_allowlist" ON allowed_emails;
CREATE POLICY "admin_update_allowlist"
  ON allowed_emails FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admins
      WHERE admins.email = lower((auth.jwt() ->> 'email'))
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM admins
      WHERE admins.email = lower((auth.jwt() ->> 'email'))
    )
  );
