import { supabase } from './supabase'

export async function isEmailAllowed(email: string): Promise<boolean> {
  const normalized = email.trim().toLowerCase()
  if (!normalized) return false
  const { data, error } = await supabase
    .from('allowed_emails')
    .select('email')
    .eq('email', normalized)
    .maybeSingle()
  if (error) {
    console.error('Erro ao consultar allowlist:', error.message)
    return false
  }
  return !!data
}

export async function signIn(email: string, password: string) {
  return supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password })
}

export async function signUp(email: string, password: string) {
  return supabase.auth.signUp({ email: email.trim().toLowerCase(), password })
}

export async function signOut() {
  return supabase.auth.signOut()
}
