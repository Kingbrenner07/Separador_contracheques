import { useState, useCallback, useRef, useEffect } from 'react'
import { separarPDF, baixar, baixarZip, type ArquivoGerado } from '../lib/separar'

interface Resultado {
  total: number
  arquivos: ArquivoGerado[]
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function AnimatedCounter({ value, duration = 800 }: { value: number; duration?: number }) {
  const [display, setDisplay] = useState(0)
  useEffect(() => {
    if (value === 0) { setDisplay(0); return }
    let start = 0
    const step = value / (duration / 16)
    const timer = setInterval(() => {
      start += step
      if (start >= value) { setDisplay(value); clearInterval(timer) }
      else setDisplay(Math.floor(start))
    }, 16)
    return () => clearInterval(timer)
  }, [value, duration])
  return <>{display}</>
}

export default function SeparatorScreen() {
  const [arquivo, setArquivo] = useState<File | null>(null)
  const [arrastando, setArrastando] = useState(false)
  const [processando, setProcessando] = useState(false)
  const [resultado, setResultado] = useState<Resultado | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [progresso, setProgresso] = useState(0)
  const [etapa, setEtapa] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  const handleArquivo = (file: File | null) => {
    if (!file) return
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setErro('Apenas arquivos PDF são permitidos.')
      return
    }
    setArquivo(file)
    setResultado(null)
    setErro(null)
  }

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setArrastando(false)
    const file = e.dataTransfer.files[0]
    if (file) handleArquivo(file)
  }, [])

  const processar = async () => {
    if (!arquivo) return
    setProcessando(true)
    setErro(null)
    setResultado(null)
    setProgresso(0)
    setEtapa('Lendo o arquivo PDF...')

    try {
      const arquivos = await separarPDF(arquivo, (atual, total) => {
        setProgresso((atual / total) * 100)
        setEtapa(`Separando página ${atual} de ${total}...`)
      })
      setResultado({ total: arquivos.length, arquivos })
    } catch (e) {
      setErro(`Erro ao processar o PDF — ${e instanceof Error ? e.message : String(e)}`)
    } finally {
      setProcessando(false)
    }
  }

  const resetar = () => {
    setArquivo(null)
    setResultado(null)
    setErro(null)
    setProgresso(0)
    setEtapa('')
    if (inputRef.current) inputRef.current.value = ''
  }

  return (
    <div className="max-w-3xl mx-auto px-6 py-10 space-y-8">
      {/* Hero */}
      {!resultado && !processando && (
        <div className="text-center">
          <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/20 ring-1 ring-emerald-400/30 mb-4">
            <svg className="h-8 w-8 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <h2 className="text-2xl font-semibold text-white">Separador de Contracheques</h2>
          <p className="mt-2 text-sm text-slate-400">
            Envie o PDF consolidado e o sistema separa, renomeia e organiza cada contracheque automaticamente.
          </p>
        </div>
      )}

      {/* Card principal */}
      <div className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur-xl p-8 shadow-2xl">
        {/* Upload */}
        {!processando && !resultado && (
          <div className="space-y-5">
            <div
              className={`relative rounded-xl border-2 border-dashed p-10 text-center cursor-pointer transition ${
                arrastando
                  ? 'border-emerald-400 bg-emerald-500/10'
                  : arquivo
                  ? 'border-emerald-400/50 bg-emerald-500/5'
                  : 'border-white/15 bg-slate-900/40 hover:border-white/30 hover:bg-slate-900/60'
              }`}
              onDrop={onDrop}
              onDragOver={(e) => { e.preventDefault(); setArrastando(true) }}
              onDragLeave={() => setArrastando(false)}
              onClick={() => !arquivo && inputRef.current?.click()}
            >
              <input
                ref={inputRef}
                type="file"
                accept=".pdf,application/pdf"
                className="sr-only"
                onChange={(e) => handleArquivo(e.target.files?.[0] ?? null)}
              />
              {arquivo ? (
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="inline-flex h-11 w-11 items-center justify-center rounded-lg bg-emerald-500/20 ring-1 ring-emerald-400/30">
                      <svg className="h-5 w-5 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                      </svg>
                    </div>
                    <div className="text-left">
                      <p className="text-white font-medium text-sm">{arquivo.name}</p>
                      <p className="text-slate-400 text-xs">{formatBytes(arquivo.size)}</p>
                    </div>
                  </div>
                  <button
                    className="rounded-lg border border-white/10 bg-white/5 hover:bg-red-500/20 hover:border-red-400/30 text-slate-300 hover:text-red-300 px-3 py-1.5 text-xs font-medium transition"
                    onClick={(e) => { e.stopPropagation(); resetar() }}
                  >
                    Remover
                  </button>
                </div>
              ) : (
                <div>
                  <div className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-slate-800 mb-4">
                    <svg className="h-7 w-7 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                    </svg>
                  </div>
                  <p className="text-white font-medium">Arraste o PDF aqui</p>
                  <p className="text-sm text-slate-400 mt-1">
                    ou <span className="text-emerald-400 font-medium">clique para selecionar</span>
                  </p>
                  <p className="text-xs text-slate-500 mt-3">PDF · máx. 100 MB</p>
                </div>
              )}
            </div>

            {erro && (
              <div className="rounded-lg bg-red-500/10 border border-red-400/30 px-4 py-3 text-sm text-red-300">
                {erro}
              </div>
            )}

            <button
              className={`w-full rounded-lg font-semibold py-3 transition-colors duration-200 ${
                arquivo
                  ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-900'
                  : 'bg-slate-700 text-slate-400 cursor-not-allowed'
              }`}
              onClick={processar}
              disabled={!arquivo}
            >
              Separar Contracheques
            </button>
          </div>
        )}

        {/* Processando */}
        {processando && (
          <div className="py-8 text-center">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-full border-2 border-emerald-400/30 border-t-emerald-400 animate-spin mb-5" />
            <h3 className="text-lg font-semibold text-white">Processando seu arquivo</h3>
            <p className="text-sm text-slate-400 mt-1">{etapa}</p>
            <div className="mt-6 flex items-center gap-3">
              <div className="flex-1 h-2 rounded-full bg-slate-700 overflow-hidden">
                <div className="h-full rounded-full bg-emerald-400 transition-all duration-300" style={{ width: `${progresso}%` }} />
              </div>
              <span className="text-sm font-medium text-emerald-400 tabular-nums w-10 text-right">{Math.round(progresso)}%</span>
            </div>
          </div>
        )}

        {/* Resultado */}
        {resultado && (
          <div className="space-y-6">
            <div className="flex items-center gap-4">
              <div className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/20 ring-1 ring-emerald-400/30">
                <svg className="h-7 w-7 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <div>
                <h3 className="text-xl font-semibold text-white">Concluído com sucesso!</h3>
                <p className="text-sm text-slate-400">
                  <AnimatedCounter value={resultado.total} /> contracheque{resultado.total !== 1 ? 's' : ''} separado{resultado.total !== 1 ? 's' : ''}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="rounded-xl border border-white/10 bg-slate-900/40 p-4 text-center">
                <p className="text-2xl font-bold text-emerald-400"><AnimatedCounter value={resultado.total} /></p>
                <p className="text-xs text-slate-400 mt-1">Arquivos gerados</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-slate-900/40 p-4 text-center">
                <p className="text-2xl font-bold text-emerald-400">{formatBytes(resultado.arquivos.reduce((s, f) => s + f.tamanho, 0))}</p>
                <p className="text-xs text-slate-400 mt-1">Tamanho total</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-slate-900/40 p-4 text-center">
                <p className="text-2xl">🔒</p>
                <p className="text-xs text-slate-400 mt-1">Processado no seu navegador</p>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                className="flex-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-900 font-semibold py-2.5 text-center transition-colors"
                onClick={() => baixarZip(resultado.arquivos)}
              >
                Baixar todos (.zip)
              </button>
              <button
                className="flex-1 rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 text-slate-200 font-medium py-2.5 transition"
                onClick={resetar}
              >
                Processar novo arquivo
              </button>
            </div>

            <div className="rounded-xl border border-white/10 overflow-hidden">
              <div className="grid grid-cols-[1fr_auto_auto] gap-4 px-4 py-2.5 bg-slate-900/60 border-b border-white/10 text-xs font-medium text-slate-400 uppercase tracking-wide">
                <span>Colaborador</span>
                <span>Tamanho</span>
                <span>Download</span>
              </div>
              {resultado.arquivos.map((f, i) => (
                <div
                  key={f.nome}
                  className="grid grid-cols-[1fr_auto_auto] gap-4 items-center px-4 py-3 border-b border-white/5 last:border-0 hover:bg-slate-900/40 transition"
                  style={{ animationDelay: `${i * 40}ms` }}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-slate-500 text-sm tabular-nums w-6">{i + 1}</span>
                    <span className="text-slate-200 text-sm font-mono truncate">{f.nome.replace('.pdf', '')}</span>
                  </div>
                  <span className="text-slate-400 text-sm">{formatBytes(f.tamanho)}</span>
                  <button
                    aria-label={`Baixar ${f.nome}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 hover:bg-emerald-500/20 hover:border-emerald-400/30 hover:text-emerald-300 text-slate-300 transition"
                    onClick={() => baixar(f.nome, f.bytes, 'application/pdf')}
                  >
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Steps info */}
      {!processando && !resultado && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { icon: '📤', label: 'Upload', desc: 'Envie o PDF consolidado' },
            { icon: '🔍', label: 'Análise', desc: 'Identificamos cada colaborador' },
            { icon: '✂️', label: 'Separação', desc: 'Cada página vira um arquivo' },
            { icon: '🏷️', label: 'Renomeio', desc: 'Nome completo no arquivo' },
          ].map((s) => (
            <div key={s.label} className="rounded-xl border border-white/10 bg-white/5 p-4 text-center">
              <div className="text-2xl mb-2">{s.icon}</div>
              <p className="text-white text-sm font-medium">{s.label}</p>
              <p className="text-slate-400 text-xs mt-1">{s.desc}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
