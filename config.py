"""Configurações centrais do projeto Árvore de Natal.

Tudo que pode ser personalizado (data, textos, mensagens) fica aqui,
para que você não precise mexer no restante do código.
"""

# ---------------------------------------------------------------------------
# Página do Streamlit
# ---------------------------------------------------------------------------
TITULO_PAGINA = "Está chegando o Natal! 🎄"
ICONE_PAGINA = "🎄"

# Altura (em pixels) da área onde a cena é desenhada.
ALTURA_COMPONENTE_PX = 840

# ---------------------------------------------------------------------------
# Data e fuso horário da contagem regressiva
# ---------------------------------------------------------------------------
FUSO_HORARIO = "America/Sao_Paulo"  # Horário de Brasília

# (ano, mês, dia, hora, minuto, segundo) do Natal — 25/12/2026 às 00h00
DATA_NATAL = (2026, 12, 25, 0, 0, 0)

# Diferença máxima (em milissegundos) tolerada entre o relógio do visitante
# e o do servidor. Acima disso, o relógio do visitante é considerado errado
# e usamos o horário do servidor como referência.
TOLERANCIA_RELOGIO_MS = 2 * 60 * 1000

# ---------------------------------------------------------------------------
# Mensagens exibidas pelo botão "Mensagem de Natal"
# (cada clique mostra uma mensagem diferente, em sequência)
# ---------------------------------------------------------------------------
MENSAGENS_NATAL = [
    "Que o Natal traga paz ao seu lar e alegria ao seu coração. 🎄",
    "Que a luz da esperança brilhe em cada momento da sua vida. ✨",
    "Que o amor una as famílias e renove os sonhos de todos nós. ❤️",
    "Que a magia do Natal transforme cada dia em uma nova bênção. 🎁",
    "Desejo a você saúde, união, fé e muitos motivos para sorrir. 🌟",
]
