"""Monta o HTML completo da cena de Natal.

A cena (árvore, neve, luzes, contagem) roda inteiramente no navegador do
visitante, em HTML + CSS + JavaScript. Assim as animações ficam fluidas e não
dependem de recarregar a página a cada quadro (o que o Streamlit faria lento).

Os três arquivos da pasta `recursos/` são juntados em um único HTML:
    cena.html       -> estrutura da página
    estilos.css     -> aparência e animações CSS
    animacoes.js    -> neve, luzes, contagem e botões
"""

import json
from pathlib import Path

# Localiza os arquivos HTML, CSS e JavaScript na pasta principal do projeto
PASTA_RECURSOS = Path(__file__).resolve().parent


class ErroRecurso(Exception):
    """Erro ao ler um dos arquivos da pasta `recursos/`."""


def _ler_recurso(nome_arquivo: str) -> str:
    """Lê um arquivo de texto da pasta `recursos/` com mensagem de erro clara."""
    caminho = PASTA_RECURSOS / nome_arquivo
    try:
        return caminho.read_text(encoding="utf-8")
    except OSError as erro:
        raise ErroRecurso(
            f"Não foi possível ler '{caminho}'. Verifique se o arquivo existe."
        ) from erro


def _converter_para_js(dados: dict) -> str:
    """Converte um dicionário em JSON seguro para ser colocado dentro de <script>."""
    texto = json.dumps(dados, ensure_ascii=False)
    # Evita que um "</script>" dentro dos textos feche o script antes da hora.
    return texto.replace("</", "<\\/")


def montar_html_cena(dados_js: dict) -> str:
    """Retorna o HTML completo da cena, com CSS, JS e configurações embutidos."""
    html = _ler_recurso("cena.html")
    css = _ler_recurso("estilos.css")
    js = _ler_recurso("animacoes.js")

    return (
        html.replace("/*__CSS__*/", css)
        .replace("/*__JS__*/", js)
        .replace("/*__CONFIG__*/", _converter_para_js(dados_js))
    )
