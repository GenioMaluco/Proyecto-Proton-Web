#!/usr/bin/env python3
"""
Servidor Local y Caché de Dictado ElevenLabs para Proyecto Protón.
Usa automáticamente tu ELEVENLABS_API_KEY del archivo .env y tu voz clonada
(por defecto voice_id="J1MJX4cMJWohOm67gEFi", modelo "eleven_multilingual_v2").

Cada párrafo que escuchas en el Lector Web se guarda en caché en:
  proyecto_proton/outputs/MiAudiolibro/parrafos_cache/
para que puedas volver a escucharlo infinitas veces sin consumir créditos de ElevenLabs.

Uso:
  python tools/elevenlabs_dictado_server.py
"""

import hashlib
import json
import os
import sys
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

ROOT_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT_DIR))

from config import API_KEY, CLIENT  # noqa: E402

DEFAULT_VOICE_ID = os.getenv("ELEVENLABS_VOICE_ID", "J1MJX4cMJWohOm67gEFi")
DEFAULT_MODEL_ID = "eleven_multilingual_v2"
CACHE_DIR = ROOT_DIR / "proyecto_proton" / "outputs" / "MiAudiolibro" / "parrafos_cache"
CACHE_DIR.mkdir(parents=True, exist_ok=True)


class ElevenLabsDictadoHandler(BaseHTTPRequestHandler):
    def _send_cors(self) -> None:
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, xi-api-key")

    def do_OPTIONS(self) -> None:
        self.send_response(204)
        self._send_cors()
        self.end_headers()

    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        if parsed.path == "/api/status":
            self.send_response(200)
            self._send_cors()
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.end_headers()
            payload = {
                "ok": True,
                "has_env_key": bool(API_KEY),
                "default_voice_id": DEFAULT_VOICE_ID,
                "default_model_id": DEFAULT_MODEL_ID,
                "cache_files": len(list(CACHE_DIR.glob("*.mp3"))),
            }
            self.wfile.write(json.dumps(payload, ensure_ascii=False).encode("utf-8"))
            return

        if parsed.path == "/api/voices":
            self.send_response(200)
            self._send_cors()
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.end_headers()
            voices_list = []
            if CLIENT is not None:
                try:
                    resp = CLIENT.voices.get_all()
                    for v in getattr(resp, "voices", []):
                        voices_list.append(
                            {
                                "voice_id": getattr(v, "voice_id", ""),
                                "name": getattr(v, "name", "Voz"),
                                "category": getattr(v, "category", "custom"),
                            }
                        )
                except Exception as exc:
                    voices_list = [{"error": str(exc)}]
            self.wfile.write(
                json.dumps(
                    {"default_voice_id": DEFAULT_VOICE_ID, "voices": voices_list},
                    ensure_ascii=False,
                ).encode("utf-8")
            )
            return

        self.send_response(404)
        self._send_cors()
        self.end_headers()

    def do_POST(self) -> None:
        parsed = urlparse(self.path)
        if parsed.path != "/api/tts":
            self.send_response(404)
            self._send_cors()
            self.end_headers()
            return

        length = int(self.headers.get("Content-Length", "0"))
        raw_body = self.rfile.read(length).decode("utf-8", errors="ignore")
        try:
            data = json.loads(raw_body or "{}")
        except json.JSONDecodeError:
            data = {}

        text = (data.get("text") or "").strip()
        voice_id = (data.get("voice_id") or DEFAULT_VOICE_ID).strip()
        model_id = (data.get("model_id") or DEFAULT_MODEL_ID).strip()
        para_id = (data.get("para_id") or "custom").strip()

        if not text:
            self.send_response(400)
            self._send_cors()
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.end_headers()
            self.wfile.write(json.dumps({"error": "Texto vacío"}).encode("utf-8"))
            return

        # Hash único por (voice_id + model_id + texto) para caché en disco sin gastar tokens repetidos
        digest = hashlib.sha256(f"{voice_id}|{model_id}|{text}".encode("utf-8")).hexdigest()[:16]
        safe_prefix = "".join(c if c.isalnum() or c in ("-", "_") else "_" for c in para_id)[:32]
        cache_file = CACHE_DIR / f"{safe_prefix}_{digest}.mp3"

        if not cache_file.exists() or cache_file.stat().st_size == 0:
            if CLIENT is None:
                self.send_response(500)
                self._send_cors()
                self.send_header("Content-Type", "application/json; charset=utf-8")
                self.end_headers()
                self.wfile.write(
                    json.dumps(
                        {
                            "error": "No se encontró ELEVENLABS_API_KEY en .env ni cliente ElevenLabs instalado."
                        }
                    ).encode("utf-8")
                )
                return

            try:
                audio_stream = CLIENT.text_to_speech.convert(
                    text=text,
                    voice_id=voice_id,
                    model_id=model_id,
                    output_format="mp3_44100_128",
                )
                with open(cache_file, "wb") as f:
                    for chunk in audio_stream:
                        if chunk:
                            f.write(chunk)
            except Exception as exc:
                if cache_file.exists():
                    cache_file.unlink()
                self.send_response(502)
                self._send_cors()
                self.send_header("Content-Type", "application/json; charset=utf-8")
                self.end_headers()
                self.wfile.write(json.dumps({"error": str(exc)}).encode("utf-8"))
                return

        mp3_bytes = cache_file.read_bytes()
        self.send_response(200)
        self._send_cors()
        self.send_header("Content-Type", "audio/mpeg")
        self.send_header("Content-Length", str(len(mp3_bytes)))
        self.send_header("X-Cache-File", cache_file.name)
        self.end_headers()
        self.wfile.write(mp3_bytes)


def main() -> None:
    port = int(os.getenv("PROTON_TTS_PORT", "8765"))
    server = HTTPServer(("127.0.0.1", port), ElevenLabsDictadoHandler)
    print(f"🎙️ Servidor Local de Dictado ElevenLabs activo en http://127.0.0.1:{port}")
    print(f"   Voz predeterminada: {DEFAULT_VOICE_ID} ({DEFAULT_MODEL_ID})")
    print(f"   Caché de audios en: {CACHE_DIR}")
    server.serve_forever()


if __name__ == "__main__":
    main()
