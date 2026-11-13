import { supabase } from './supabase'

export async function isAdmin(email: string): Promise<boolean> {
  const normalized = email.trim().toLowerCase()
  if (!normalized) return false
  const { data, error } = await supabase
    .from('admins')
    .select('email')
    .eq('email', normalized)
    .maybeSingle()
  if (error) {
    console.error('Erro ao consultar admins:', error.message)
    return false
  }
  return !!data
}

export async function listAllowedEmails(): Promise<string[]> {
  const { data, error } = await supabase
    .from('allowed_emails')
    .select('email')
    .order('email', { ascending: true })
  if (error) throw error
  return (data ?? []).map((r: { email: string }) => r.email)
}

export async function addAllowedEmail(email: string): Promise<void> {
  const normalized = email.trim().toLowerCase()
  if (!normalized) throw new Error('E-mail inválido.')
  const { error } = await supabase
    .from('allowed_emails')
    .insert({ email: normalized })
  if (error) {
    if (error.code === '23505') throw new Error('Este e-mail já está na lista.')
    throw new Error(error.message)
  }
}

export async function removeAllowedEmail(email: string): Promise<void> {
  const { error } = await supabase
    .from('allowed_emails')
    .delete()
    .eq('email', email)
  if (error) throw new Error(error.message)
}
