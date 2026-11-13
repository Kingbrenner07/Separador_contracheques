import { useEffect, useState } from 'react'
import { listAllowedEmails, addAllowedEmail, removeAllowedEmail } from '../lib/admin'

interface Props {
  onBack: () => void
}

export default function AdminScreen({ onBack }: Props) {
  const [emails, setEmails] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [newEmail, setNewEmail] = useState('')
  const [actionLoading, setActionLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  useEffect(() => {
    loadEmails()
  }, [])

  async function loadEmails() {
    setLoading(true)
    setError(null)
    try {
      const list = await listAllowedEmails()
      setEmails(list)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar lista.')
    } finally {
      setLoading(false)
    }
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSuccess(null)
    setActionLoading(true)
    try {
      await addAllowedEmail(newEmail)
      setNewEmail('')
      setSuccess('E-mail adicionado com sucesso.')
      await loadEmails()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao adicionar.')
    } finally {
      setActionLoading(false)
    }
  }

  async function handleRemove(email: string) {
    setError(null)
    setSuccess(null)
    setActionLoading(true)
    try {
      await removeAllowedEmail(email)
      setSuccess(`E-mail ${email} removido.`)
      await loadEmails()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao remover.')
    } finally {
      setActionLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <header className="border-b border-white/10">
        <div className="max-w-3xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/20 ring-1 ring-emerald-400/30">
              <svg className="h-5 w-5 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5C7.30558 4.5 3.5 8.30558 3.5 13S7.30558 21.5 12 21.5 20.5 17.6944 20.5 13 16.6944 4.5 12 4.5ZM12 4.5V2M12 4.5C13.8333 4.5 15.5 5.5 16.5 7M12 4.5C10.1667 4.5 8.5 5.5 7.5 7" />
              </svg>
            </div>
            <span className="text-white font-semibold">Admin · Allowlist</span>
          </div>
          <button
            onClick={onBack}
            className="rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 text-slate-200 px-3.5 py-1.5 text-sm font-medium transition"
          >
            Voltar
          </button>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-10">
        <div className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur-xl p-8 shadow-2xl">
          <h1 className="text-2xl font-semibold text-white mb-2">Gerenciar e-mails autorizados</h1>
          <p className="text-sm text-slate-400 mb-6">
            Adicione ou remova e-mails que terão permissão para se cadastrar no sistema.
          </p>

          <form onSubmit={handleAdd} className="flex gap-3 mb-6">
            <input
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              disabled={actionLoading}
              placeholder="novo@empresa.com"
              className="flex-1 rounded-lg bg-slate-900/60 border border-white/10 px-3.5 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-400/60 focus:border-transparent transition"
            />
            <button
              type="submit"
              disabled={actionLoading || !newEmail.trim()}
              className="rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 disabled:cursor-not-allowed text-slate-900 font-semibold px-5 py-2.5 transition-colors whitespace-nowrap"
            >
              Adicionar
            </button>
          </form>

          {error && (
            <div className="rounded-lg bg-red-500/10 border border-red-400/30 px-3.5 py-2.5 text-sm text-red-300 mb-4">
              {error}
            </div>
          )}
          {success && (
            <div className="rounded-lg bg-emerald-500/10 border border-emerald-400/30 px-3.5 py-2.5 text-sm text-emerald-300 mb-4">
              {success}
            </div>
          )}

          {loading ? (
            <div className="flex justify-center py-8">
              <div className="h-6 w-6 rounded-full border-2 border-emerald-400/30 border-t-emerald-400 animate-spin" />
            </div>
          ) : emails.length === 0 ? (
            <div className="text-center py-8 text-slate-500 text-sm">
              Nenhum e-mail autorizado ainda. Adicione o primeiro acima.
            </div>
          ) : (
            <ul className="divide-y divide-white/5 rounded-lg border border-white/10 overflow-hidden">
              {emails.map((email) => (
                <li key={email} className="flex items-center justify-between px-4 py-3 bg-slate-900/40 hover:bg-slate-900/60 transition">
                  <span className="text-slate-200 text-sm font-mono">{email}</span>
                  <button
                    onClick={() => handleRemove(email)}
                    disabled={actionLoading}
                    className="rounded-md border border-red-400/30 bg-red-500/10 hover:bg-red-500/20 text-red-300 px-2.5 py-1 text-xs font-medium transition disabled:opacity-50"
                  >
                    Remover
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </main>
    </div>
  )
}
