"""Micro-serviço HTTP para gerar e servir js/arquivos.json a partir do Google Drive.

Lê a pasta pública do Google Drive (sem API e sem chave) em paralelo, mantém
cache curto em memória com trava de concorrência e salva cópia em disco como
fallback caso o Google Drive falhe temporariamente.
"""

from __future__ import annotations

from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
import gzip
from http import HTTPStatus
from http.client import HTTPSConnection
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import html
import json
import logging
import os
from pathlib import Path
import re
import socket
import ssl
import threading
import time
from typing import Any
from urllib.parse import parse_qs, urlparse
from urllib.request import HTTPSHandler, Request, build_opener

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
)
logger = logging.getLogger("diogo-drive")

BASE_DIR = Path(__file__).resolve().parent
ARQUIVO_JSON = BASE_DIR / "js" / "arquivos.json"

PASTA_RAIZ = os.getenv("DRIVE_FOLDER_ID", "1v49uuV6QQ6FwDaeGJteNiSJul7sp7wti")
HOST = os.getenv("HOST", "127.0.0.1")
PORT = int(os.getenv("PORT", "9007"))
CACHE_TTL = int(os.getenv("CACHE_TTL", "30"))
REQUEST_TIMEOUT = int(os.getenv("DRIVE_TIMEOUT", "15"))
FORCE_IPV4 = os.getenv("FORCE_IPV4", "1").lower() not in ("0", "false", "no")

EMBED_URL = "https://drive.google.com/embeddedfolderview?id={folder_id}"
USER_AGENT = "Mozilla/5.0 (compatible; DiogoMatBr/1.0)"
RX_ENTRY = re.compile(
    r'<div class="flip-entry" id="entry-([^"]+)".*?'
    r'<a href="([^"]+)".*?'
    r'<div class="flip-entry-title">(.*?)</div>',
    re.DOTALL,
)


class _IPv4HTTPSConnection(HTTPSConnection):
    """Conexão HTTPS que prioriza IPv4 para evitar atraso de fallback IPv6."""

    def connect(self) -> None:
        infos = socket.getaddrinfo(self.host, self.port, socket.AF_INET, socket.SOCK_STREAM)
        ultimo_erro: OSError | None = None
        for familia, tipo, proto, _, endereco in infos:
            sock: socket.socket | None = None
            try:
                sock = socket.socket(familia, tipo, proto)
                sock.settimeout(self.timeout)
                sock.connect(endereco)
                self.sock = self._context.wrap_socket(sock, server_hostname=self.host)
                return
            except OSError as exc:
                ultimo_erro = exc
                if sock is not None:
                    sock.close()
        if ultimo_erro is not None:
            raise ultimo_erro
        raise OSError(f"Não foi possível resolver IPv4 para {self.host}")


class _IPv4HTTPSHandler(HTTPSHandler):
    def https_open(self, req: Request) -> Any:
        return self.do_open(_IPv4HTTPSConnection, req, context=ssl.create_default_context())


_OPENER = build_opener(_IPv4HTTPSHandler()) if FORCE_IPV4 else build_opener()


def _chave_ordenacao_natural(nome: str) -> str:
    """Ordenação natural (ex.: Lista 2 antes de Lista 10)."""
    return re.sub(r"\d+", lambda m: m.group(0).zfill(10), nome.casefold())


def _ordenar_por_nome(itens: list[dict[str, Any]]) -> list[dict[str, Any]]:
    return sorted(itens, key=lambda item: _chave_ordenacao_natural(item["nome"]))


def _ler_pasta_drive(folder_id: str) -> list[dict[str, Any]]:
    """Baixa e interpreta o HTML público de uma pasta do Google Drive."""
    url = EMBED_URL.format(folder_id=folder_id)
    req = Request(
        url,
        headers={
            "User-Agent": USER_AGENT,
            "Accept-Encoding": "gzip",
        },
    )

    conteudo = ""
    for tentativa in range(1, 4):
        try:
            with _OPENER.open(req, timeout=REQUEST_TIMEOUT) as resp:
                bruto = resp.read()
                if resp.headers.get("Content-Encoding") == "gzip":
                    bruto = gzip.decompress(bruto)
                conteudo = bruto.decode("utf-8", errors="replace")
            break
        except Exception as exc:
            if tentativa == 3:
                raise RuntimeError(f"Falha ao ler pasta {folder_id}: {exc}") from exc
            time.sleep(0.5)

    itens: list[dict[str, Any]] = []
    for match in RX_ENTRY.finditer(conteudo):
        item_id = match.group(1)
        item_url = html.unescape(match.group(2))
        nome = html.unescape(match.group(3)).strip()
        itens.append(
            {
                "id": item_id,
                "nome": nome,
                "pasta": "/folders/" in item_url,
                "url": item_url,
            }
        )
    return itens


def buscar_estrutura_drive() -> dict[str, Any]:
    """Percorre a árvore (pastas principais -> subpastas -> arquivos) em paralelo."""
    inicio = time.monotonic()
    itens_raiz = _ler_pasta_drive(PASTA_RAIZ)
    pastas_raw = _ordenar_por_nome([i for i in itens_raiz if i["pasta"]])

    with ThreadPoolExecutor(max_workers=10) as executor:
        # 1º estágio: lê todas as pastas principais em paralelo
        filhos_por_pasta = list(executor.map(lambda p: _ler_pasta_drive(p["id"]), pastas_raw))

        subpastas_por_pasta: list[list[dict[str, Any]]] = []
        todas_subpastas: list[dict[str, Any]] = []
        for filhos in filhos_por_pasta:
            subs = _ordenar_por_nome([i for i in filhos if i["pasta"]])
            subpastas_por_pasta.append(subs)
            todas_subpastas.extend(subs)

        # 2º estágio: lê todas as subpastas em paralelo
        arquivos_por_sub = list(executor.map(lambda s: _ler_pasta_drive(s["id"]), todas_subpastas))

    indice_sub = 0
    pastas: list[dict[str, Any]] = []
    for pasta, subs in zip(pastas_raw, subpastas_por_pasta):
        lista_subs: list[dict[str, Any]] = []
        for sub in subs:
            itens_sub = arquivos_por_sub[indice_sub]
            indice_sub += 1
            arquivos = [
                {"nome": item["nome"], "url": item["url"]}
                for item in _ordenar_por_nome([i for i in itens_sub if not i["pasta"]])
            ]
            lista_subs.append({"nome": sub["nome"], "arquivos": arquivos})
        pastas.append({"nome": pasta["nome"], "subpastas": lista_subs})

    duracao = time.monotonic() - inicio
    logger.info("Drive sincronizado em %.2fs (%d pastas principais).", duracao, len(pastas))
    return {
        "atualizado": datetime.now().isoformat(timespec="seconds"),
        "pastas": pastas,
    }


class CacheDrive:
    """Cache em memória com TTL curto, trava de concorrência e fallback em disco."""

    def __init__(self, caminho_json: Path, ttl_segundos: int) -> None:
        self._caminho = caminho_json
        self._ttl = ttl_segundos
        self._lock = threading.Lock()
        self._payload_bytes: bytes | None = self._ler_disco()
        self._atualizado_em: float = 0.0

    def _ler_disco(self) -> bytes | None:
        if not self._caminho.is_file():
            return None
        try:
            return self._caminho.read_bytes()
        except OSError as exc:
            logger.warning("Não foi possível ler cache em disco: %s", exc)
            return None

    def _salvar_disco(self, payload: bytes) -> None:
        try:
            self._caminho.parent.mkdir(parents=True, exist_ok=True)
            temporario = self._caminho.with_suffix(".json.tmp")
            temporario.write_bytes(payload)
            os.replace(temporario, self._caminho)
        except OSError as exc:
            logger.warning("Não foi possível salvar cache em disco: %s", exc)

    def _cache_valido(self) -> bool:
        return (
            self._payload_bytes is not None
            and self._atualizado_em > 0.0
            and (time.monotonic() - self._atualizado_em) < self._ttl
        )

    def obter_json(self, forcar: bool = False) -> bytes:
        if not forcar and self._cache_valido():
            assert self._payload_bytes is not None
            return self._payload_bytes

        with self._lock:
            if not forcar and self._cache_valido():
                assert self._payload_bytes is not None
                return self._payload_bytes

            try:
                dados = buscar_estrutura_drive()
                payload = json.dumps(dados, ensure_ascii=False, indent=2).encode("utf-8")
                self._payload_bytes = payload
                self._atualizado_em = time.monotonic()
                self._salvar_disco(payload)
                return payload
            except Exception as exc:
                logger.error("Erro ao atualizar lista do Drive: %s", exc)
                if self._payload_bytes is not None:
                    logger.warning("Usando último JSON em cache como fallback.")
                    return self._payload_bytes
                raise


cache_drive = CacheDrive(ARQUIVO_JSON, CACHE_TTL)


class DriveHandler(BaseHTTPRequestHandler):
    """Handler HTTP mínimo para servir /js/arquivos.json e /health."""

    def log_message(self, format: str, *args: Any) -> None:
        logger.info("%s - %s", self.address_string(), format % args)

    def _enviar_bytes(self, status: HTTPStatus, content_type: str, corpo: bytes) -> None:
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(corpo)))
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate")
        self.end_headers()
        self.wfile.write(corpo)

    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        caminho = parsed.path.rstrip("/") or "/"

        if caminho == "/health":
            self._enviar_bytes(HTTPStatus.OK, "application/json; charset=utf-8", b'{"status":"ok"}')
            return

        if caminho in ("/", "/js/arquivos.json", "/arquivos.json"):
            query = parse_qs(parsed.query)
            forcar = query.get("atualizar", ["0"])[0] in ("1", "true", "sim")
            try:
                payload = cache_drive.obter_json(forcar=forcar)
                self._enviar_bytes(HTTPStatus.OK, "application/json; charset=utf-8", payload)
            except Exception:
                erro = b'{"erro":"Falha ao consultar o Google Drive."}'
                self._enviar_bytes(HTTPStatus.SERVICE_UNAVAILABLE, "application/json; charset=utf-8", erro)
            return

        self._enviar_bytes(HTTPStatus.NOT_FOUND, "application/json; charset=utf-8", b'{"erro":"Nao encontrado"}')


def main() -> None:
    servidor = ThreadingHTTPServer((HOST, PORT), DriveHandler)
    logger.info(
        "Servidor Drive iniciado em http://%s:%d (TTL=%ds, pasta=%s)",
        HOST,
        PORT,
        CACHE_TTL,
        PASTA_RAIZ,
    )
    try:
        servidor.serve_forever()
    except KeyboardInterrupt:
        logger.info("Encerrando servidor.")
    finally:
        servidor.server_close()


if __name__ == "__main__":
    main()
