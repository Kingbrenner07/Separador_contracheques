import { useState } from 'react'
import { isEmailAllowed, signIn, signUp } from '../lib/auth'
import { supabase } from '../lib/supabase'
import type { Session } from '@supabase/supabase-js'

type Mode = 'login' | 'signup'

interface Props {
  onSuccess: (session: Session) => void
}

export default function LoginScreen({ onSuccess }: Props) {
  const [mode, setMode] = useState<Mode>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const normalized = email.trim().toLowerCase()
      if (!normalized || !password) {
        setError('Informe e-mail e senha.')
        return
      }

      if (mode === 'signup') {
        const allowed = await isEmailAllowed(normalized)
        if (!allowed) {
          setError('Este e-mail não está autorizado. Peça acesso ao administrador.')
          return
        }
        const { data, error } = await signUp(normalized, password)
        if (error) {
          setError(translateError(error.message))
          return
        }
        if (data.session) {
          onSuccess(data.session)
        } else {
          setError('Conta criada. Faça login para entrar.')
          setMode('login')
        }
        return
      }

      const { data, error } = await signIn(normalized, password)
      if (error) {
        setError(translateError(error.message))
        return
      }
      if (data.session) {
        onSuccess(data.session)
        return
      }
      // Fallback: session não veio na resposta — busca explicitamente
      const { data: sessData } = await supabase.auth.getSession()
      if (sessData.session) {
        onSuccess(sessData.session)
      } else {
        setError('Login OK, mas não foi possível obter a sessão. Recarregue a página.')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro inesperado.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 px-4">
      <div className="w-full max-w-md">
        <div className="bg-white/5 backdrop-blur-xl rounded-2xl border border-white/10 shadow-2xl p-8">
          <div className="mb-8 text-center">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/20 ring-1 ring-emerald-400/30 mb-4">
              <LockIcon />
            </div>
            <h1 className="text-2xl font-semibold text-white">
              {mode === 'login' ? 'Bem-vindo de volta' : 'Criar conta'}
            </h1>
            <p className="mt-2 text-sm text-slate-400">
              Acesso restrito a usuários autorizados.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-slate-300 mb-1.5">
                E-mail
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading}
                placeholder="voce@empresa.com"
                className="w-full rounded-lg bg-slate-900/60 border border-white/10 px-3.5 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-400/60 focus:border-transparent transition"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-slate-300 mb-1.5">
                Senha
              </label>
              <input
                id="password"
                type="password"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
                placeholder="••••••••"
                className="w-full rounded-lg bg-slate-900/60 border border-white/10 px-3.5 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-400/60 focus:border-transparent transition"
              />
            </div>

            {error && (
              <div className="rounded-lg bg-red-500/10 border border-red-400/30 px-3.5 py-2.5 text-sm text-red-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 disabled:cursor-not-allowed text-slate-900 font-semibold py-2.5 transition-colors duration-200"
            >
              {loading ? 'Entrando...' : mode === 'login' ? 'Entrar' : 'Criar conta'}
            </button>
          </form>

          <div className="mt-6 text-center text-sm text-slate-400">
            {mode === 'login' ? (
              <>
                Não tem conta?{' '}
                <button
                  onClick={() => { setMode('signup'); setError(null) }}
                  className="text-emerald-400 hover:text-emerald-300 font-medium transition"
                >
                  Cadastre-se
                </button>
              </>
            ) : (
              <>
                Já tem conta?{' '}
                <button
                  onClick={() => { setMode('login'); setError(null) }}
                  className="text-emerald-400 hover:text-emerald-300 font-medium transition"
                >
                  Entrar
                </button>
              </>
            )}
          </div>
        </div>
        <p className="mt-6 text-center text-xs text-slate-500">
          Somente e-mails previamente autorizados podem se cadastrar.
        </p>
      </div>
    </div>
  )
}

function LockIcon() {
  return (
    <svg className="h-6 w-6 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 11c0-.55.45-1 1-1s1 .45 1 1v2H10v-2c0-.55.45-1 1-1s1 .45 1 1m-4 5h8v-5H8v5zm2-8V7a2 2 0 012-2h0a2 2 0 012 2v1" />
    </svg>
  )
}

function translateError(message: string): string {
  const m = message.toLowerCase()
  if (m.includes('invalid login credentials')) return 'E-mail ou senha incorretos.'
  if (m.includes('user already registered')) return 'Este e-mail já está cadastrado. Faça login.'
  if (m.includes('password should be at least')) return 'A senha deve ter pelo menos 6 caracteres.'
  if (m.includes('email')) return 'E-mail inválido.'
  return message
}
