"""
Script para separar PDF de contracheques por colaborador.

Uso:
    python separar_contracheques.py <arquivo.pdf> [pasta_saida]

Dependencias:
    pip install pypdf pdfplumber
"""

import re
import sys
import os
import argparse

# Pasta raiz do projeto (onde este script esta localizado)
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))

try:
    import pdfplumber
except ImportError:
    print("Erro: biblioteca 'pdfplumber' nao encontrada.")
    print("Instale com: pip install pdfplumber")
    sys.exit(1)

try:
    from pypdf import PdfWriter, PdfReader
except ImportError:
    try:
        from PyPDF2 import PdfWriter, PdfReader
    except ImportError:
        print("Erro: biblioteca 'pypdf' nao encontrada.")
        print("Instale com: pip install pypdf")
        sys.exit(1)


def extrair_dados_colaborador(texto_pagina: str) -> tuple[str, str] | None:
    """
    Extrai o cadastro e nome do colaborador a partir do texto da pagina.
    Retorna uma tupla (cadastro, nome) ou None se nao encontrado.
    """
    # Padrao 1: linha do footer tipo "101003849 - ANGELO CAMPANHOLA CERETA"
    padrao_footer = re.search(
        r'(\d{9})\s*-\s*([A-ZÀÁÂÃÉÊÍÓÔÕÚÇ][A-ZÀÁÂÃÉÊÍÓÔÕÚÇ\s]+?)(?:\n|$)',
        texto_pagina
    )
    if padrao_footer:
        cadastro = padrao_footer.group(1).strip()
        nome = padrao_footer.group(2).strip()
        # Remove espacos extras internos
        nome = re.sub(r'\s+', ' ', nome)
        return cadastro, nome

    # Padrao 2: linha CADASTRO "101003849 ANGELO CAMPANHOLA CERETA 02/03/2026"
    padrao_cadastro = re.search(
        r'(\d{9})\s+([A-ZÀÁÂÃÉÊÍÓÔÕÚÇ][A-ZÀÁÂÃÉÊÍÓÔÕÚÇ\s]+?)\s+\d{2}/\d{2}/\d{4}',
        texto_pagina
    )
    if padrao_cadastro:
        cadastro = padrao_cadastro.group(1).strip()
        nome = padrao_cadastro.group(2).strip()
        nome = re.sub(r'\s+', ' ', nome)
        return cadastro, nome

    return None


def sanitizar_nome_arquivo(nome: str) -> str:
    """Remove caracteres invalidos para nomes de arquivo."""
    # Substitui caracteres invalidos em sistemas de arquivo
    invalidos = r'\/:*?"<>|'
    for char in invalidos:
        nome = nome.replace(char, '_')
    return nome.strip()


def separar_pdf(caminho_entrada: str, pasta_saida: str) -> None:
    """
    Abre o PDF, extrai dados de cada pagina e salva PDFs individuais.
    """
    if not os.path.isfile(caminho_entrada):
        print(f"Erro: arquivo '{caminho_entrada}' nao encontrado.")
        sys.exit(1)

    os.makedirs(pasta_saida, exist_ok=True)

    print(f"\nAnalisando: {caminho_entrada}")
    print(f"Pasta de saida: {pasta_saida}\n")

    colaboradores_processados = []

    with pdfplumber.open(caminho_entrada) as pdf_plumber:
        reader = PdfReader(caminho_entrada)
        total_paginas = len(reader.pages)
        print(f"Total de paginas encontradas: {total_paginas}\n")

        for i, pagina_plumber in enumerate(pdf_plumber.pages):
            numero_pagina = i + 1
            texto = pagina_plumber.extract_text() or ""

            dados = extrair_dados_colaborador(texto)

            if not dados:
                print(f"  [AVISO] Pagina {numero_pagina}: nao foi possivel identificar o colaborador.")
                nome_arquivo = f"pagina_{numero_pagina:03d}_sem_identificacao.pdf"
                cadastro = "000000000"
                nome = f"SEM_IDENTIFICACAO_{numero_pagina}"
            else:
                cadastro, nome = dados
                nome_arquivo = sanitizar_nome_arquivo(f"{cadastro} - {nome}.pdf")
                print(f"  Pagina {numero_pagina}: {cadastro} - {nome}")

            caminho_saida = os.path.join(pasta_saida, nome_arquivo)

            # Evita sobrescrever se o mesmo colaborador aparecer em mais de uma pagina
            if os.path.exists(caminho_saida):
                base, ext = os.path.splitext(nome_arquivo)
                contador = 2
                while os.path.exists(caminho_saida):
                    nome_arquivo = f"{base}_({contador}){ext}"
                    caminho_saida = os.path.join(pasta_saida, nome_arquivo)
                    contador += 1

            writer = PdfWriter()
            writer.add_page(reader.pages[i])

            with open(caminho_saida, "wb") as f_out:
                writer.write(f_out)

            colaboradores_processados.append({
                "pagina": numero_pagina,
                "cadastro": cadastro,
                "nome": nome,
                "arquivo": nome_arquivo,
            })

    print(f"\n{'='*60}")
    print(f"Processamento concluido!")
    print(f"Total de arquivos gerados: {len(colaboradores_processados)}")
    print(f"{'='*60}\n")

    print("Relatorio de colaboradores processados:")
    print(f"{'PAG':>4}  {'CADASTRO':<12}  NOME")
    print("-" * 60)
    for item in colaboradores_processados:
        print(f"  {item['pagina']:>2}  {item['cadastro']:<12}  {item['nome']}")


def main():
    parser = argparse.ArgumentParser(
        description="Separa PDF de contracheques por colaborador e renomeia os arquivos."
    )
    parser.add_argument(
        "arquivo",
        help="Caminho para o arquivo PDF de entrada (ex: 01_-_SE_GUARITA.PDF)"
    )
    parser.add_argument(
        "saida",
        nargs="?",
        default=os.path.join(SCRIPT_DIR, "saida"),
        help="Pasta de saida (padrao: saida/)"
    )
    args = parser.parse_args()

    separar_pdf(args.arquivo, args.saida)


if __name__ == "__main__":
    main()
