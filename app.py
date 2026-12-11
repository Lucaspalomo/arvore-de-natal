"""Árvore de Natal Interativa — aplicativo Streamlit.

Como executar:
    streamlit run app.py

Dica de teste: abra com `?simular_natal=1` no final do endereço para ver a
mensagem final de "FELIZ NATAL!" sem precisar esperar o dia 25.
"""

import streamlit as st
import streamlit.components.v1 as components

import config
from renderizador import ErroRecurso, montar_html_cena
from tempo import montar_parametros_contagem

# Estilo da página do Streamlit ao redor da cena: remove menus e margens
# para a árvore ocupar a tela inteira e combinar com o fundo azul-noite.
ESTILO_GLOBAL = """
<style>
    #MainMenu, footer, header[data-testid="stHeader"],
    [data-testid="stToolbar"], [data-testid="stDecoration"] { display: none !important; }
    .stApp { background: #040a1c; }
    .block-container { padding: 0 !important; max-width: 100% !important; }
    iframe { border: 0; display: block; }
</style>
"""


def configurar_pagina() -> None:
    """Define título, ícone e layout da página (deve ser a 1ª chamada do Streamlit)."""
    st.set_page_config(
        page_title=config.TITULO_PAGINA,
        page_icon=config.ICONE_PAGINA,
        layout="wide",
        initial_sidebar_state="collapsed",
    )


def deve_simular_natal() -> bool:
    """Informa se o endereço trouxe `?simular_natal=1` (modo de teste)."""
    try:
        valor = st.query_params.get("simular_natal", "")
    except Exception:  # noqa: BLE001 - versões antigas do Streamlit
        return False
    return str(valor).lower() in {"1", "true", "sim"}


def montar_dados_para_cena() -> dict:
    """Reúne tudo o que o JavaScript da cena precisa saber."""
    dados = montar_parametros_contagem(simular_natal=deve_simular_natal())
    dados["mensagens"] = config.MENSAGENS_NATAL
    return dados


def principal() -> None:
    """Ponto de entrada do aplicativo."""
    configurar_pagina()
    st.markdown(ESTILO_GLOBAL, unsafe_allow_html=True)

    try:
        html_cena = montar_html_cena(montar_dados_para_cena())
    except ErroRecurso as erro:
        st.error(f"Não foi possível carregar a cena de Natal. {erro}")
        st.stop()
    except Exception as erro:  # noqa: BLE001 - mostra o problema em vez de tela branca
        st.error(f"Ocorreu um erro inesperado ao montar a cena: {erro}")
        st.stop()

    components.html(html_cena, height=config.ALTURA_COMPONENTE_PX, scrolling=False)


principal()
