"""Funções de data e hora (horário de Brasília) usadas pela contagem regressiva."""

from datetime import datetime, timedelta, timezone, tzinfo

import config

try:  # zoneinfo faz parte do Python 3.9+
    from zoneinfo import ZoneInfo
except ImportError:  # pragma: no cover - só em Python muito antigo
    ZoneInfo = None  # type: ignore


def obter_fuso_brasilia() -> tzinfo:
    """Retorna o fuso America/Sao_Paulo.

    Se o sistema não tiver o banco de fusos instalado (comum no Windows sem o
    pacote `tzdata`), usa UTC-3 fixo — o Brasil não tem horário de verão
    desde 2019, então o resultado é o mesmo.
    """
    if ZoneInfo is not None:
        try:
            return ZoneInfo(config.FUSO_HORARIO)
        except Exception:  # noqa: BLE001 - qualquer falha cai no plano B
            pass
    return timezone(timedelta(hours=-3), "BRT")


def obter_alvo_natal(fuso: tzinfo) -> datetime:
    """Monta a data/hora do Natal (25/12/2026 às 00h00) já com o fuso."""
    ano, mes, dia, hora, minuto, segundo = config.DATA_NATAL
    return datetime(ano, mes, dia, hora, minuto, segundo, tzinfo=fuso)


def montar_parametros_contagem(simular_natal: bool = False) -> dict:
    """Prepara os números que o JavaScript usa para a contagem regressiva.

    Retorna um dicionário com:
      - alvoMs: instante do Natal, em milissegundos (época Unix);
      - agoraServidorMs: instante atual segundo o servidor, em milissegundos;
      - toleranciaRelogioMs: tolerância para detectar relógio errado no aparelho.

    Com `simular_natal=True` o alvo fica no passado, o que permite testar a
    mensagem final de "FELIZ NATAL!" sem esperar o dia 25.
    """
    fuso = obter_fuso_brasilia()
    agora = datetime.now(fuso)
    alvo = agora - timedelta(minutes=1) if simular_natal else obter_alvo_natal(fuso)

    return {
        "alvoMs": int(alvo.timestamp() * 1000),
        "agoraServidorMs": int(agora.timestamp() * 1000),
        "toleranciaRelogioMs": config.TOLERANCIA_RELOGIO_MS,
    }
