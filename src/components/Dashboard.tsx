import { useEffect, useState } from 'react'
import { signOut } from '../lib/auth'
import { isAdmin } from '../lib/admin'
import AdminScreen from './AdminScreen'
import SeparatorScreen from './SeparatorScreen'
import type { Session } from '@supabase/supabase-js'

interface Props {
  session: Session
  onSignOut: () => void
}

export default function Dashboard({ session, onSignOut }: Props) {
  const email = session.user.email ?? '—'
  const [admin, setAdmin] = useState(false)
  const [view, setView] = useState<'separator' | 'admin'>('separator')

  useEffect(() => {
    isAdmin(email).then(setAdmin)
  }, [email])

  async function handleLogout() {
    await signOut()
    onSignOut()
  }

  if (view === 'admin' && admin) {
    return <AdminScreen onBack={() => setView('separator')} />
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <header className="border-b border-white/10">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/20 ring-1 ring-emerald-400/30">
              <svg className="h-5 w-5 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <div>
              <span className="text-white font-semibold block leading-tight">Separador de Contracheques</span>
              <span className="text-slate-400 text-xs">{email}</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {admin && (
              <button
                onClick={() => setView('admin')}
                className={`rounded-lg border px-3.5 py-1.5 text-sm font-medium transition ${
                  view === 'admin'
                    ? 'border-emerald-400/30 bg-emerald-500/20 text-emerald-300'
                    : 'border-white/10 bg-white/5 hover:bg-white/10 text-slate-200'
                }`}
              >
                Admin
              </button>
            )}
            <button
              onClick={handleLogout}
              className="rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 text-slate-200 px-3.5 py-1.5 text-sm font-medium transition"
            >
              Sair
            </button>
          </div>
        </div>
      </header>

      <main>
        <SeparatorScreen />
      </main>
    </div>
  )
}
