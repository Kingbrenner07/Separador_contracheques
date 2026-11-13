// Separação feita no navegador: o PDF nunca sai do computador do usuário.
import { PDFDocument } from 'pdf-lib'
import * as pdfjsLib from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { zipSync } from 'fflate'

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl

export interface ArquivoGerado {
  nome: string
  tamanho: number
  colaborador: string
  bytes: Uint8Array
}

export function extrairDadosColaborador(texto: string) {
  // Padrao principal: "101003849 - ANGELO CAMPANHOLA CERETA"
  const m1 = texto.match(/(\d{9})\s*[-–]\s*([A-ZÁÀÂÃÉÊÍÓÔÕÚÇÑ][A-ZÁÀÂÃÉÊÍÓÔÕÚÇÑ\s]+?)(?=\s*\n|\s{2,}|$)/)
  if (m1) return { cadastro: m1[1].trim(), nome: m1[2].trim().replace(/\s+/g, ' ') }

  // Padrao alternativo: "101003849 ANGELO CAMPANHOLA CERETA 02/03/2026"
  const m2 = texto.match(/(\d{9})\s+([A-ZÁÀÂÃÉÊÍÓÔÕÚÇÑ][A-ZÁÀÂÃÉÊÍÓÔÕÚÇÑ\s]{5,}?)\s+\d{2}\/\d{2}\/\d{4}/)
  if (m2) return { cadastro: m2[1].trim(), nome: m2[2].trim().replace(/\s+/g, ' ') }

  return null
}

function sanitizarNome(nome: string) {
  return nome.replace(/[\\/:*?"<>|]/g, '_').replace(/\s+/g, ' ').trim()
}

export async function separarPDF(file: File, onProgresso: (atual: number, total: number) => void) {
  const pdfBytes = new Uint8Array(await file.arrayBuffer())
  const srcDoc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true })
  // pdfjs transfere o buffer para o worker, então recebe uma cópia
  const textDoc = await pdfjsLib.getDocument({ data: pdfBytes.slice(), verbosity: 0 }).promise
  const total = srcDoc.getPageCount()
  const arquivos: ArquivoGerado[] = []
  const usados = new Set<string>()

  try {
    for (let i = 0; i < total; i++) {
      let texto = ''
      try {
        const content = await (await textDoc.getPage(i + 1)).getTextContent()
        texto = content.items.map((item) => ('str' in item ? item.str : '')).join(' ')
      } catch (e) {
        console.warn(`Aviso extração texto página ${i + 1}:`, e)
      }
      const dados = extrairDadosColaborador(texto)

      let nomeArquivo: string
      if (dados) {
        const base = sanitizarNome(`${dados.cadastro} - ${dados.nome}`)
        nomeArquivo = base
        if (usados.has(base)) {
          let n = 2
          while (usados.has(`${base}_(${n})`)) n++
          nomeArquivo = `${base}_(${n})`
        }
        usados.add(nomeArquivo)
      } else {
        nomeArquivo = `pagina_${String(i + 1).padStart(3, '0')}_sem_identificacao`
      }

      const newDoc = await PDFDocument.create()
      const [copiedPage] = await newDoc.copyPages(srcDoc, [i])
      newDoc.addPage(copiedPage)
      const bytes = await newDoc.save()

      arquivos.push({
        nome: `${nomeArquivo}.pdf`,
        tamanho: bytes.length,
        colaborador: dados ? `${dados.cadastro} - ${dados.nome}` : `Página ${i + 1}`,
        bytes,
      })
      onProgresso(i + 1, total)
    }
  } finally {
    await textDoc.destroy()
  }
  return arquivos
}

export function baixar(nome: string, dados: Uint8Array, tipo: string) {
  const url = URL.createObjectURL(new Blob([dados as BlobPart], { type: tipo }))
  const a = document.createElement('a')
  a.href = url
  a.download = nome
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function baixarZip(arquivos: ArquivoGerado[]) {
  // level 0: PDFs já são comprimidos
  const zip = zipSync(Object.fromEntries(arquivos.map((f) => [f.nome, f.bytes])), { level: 0 })
  baixar('contracheques.zip', zip, 'application/zip')
}
