import argparse
import os
import re
import json
from pathlib import Path
from typing import List, Optional

try:
    from docx import Document
except ImportError:  # pragma: no cover - fallback simple
    Document = None

from config import CLIENT as client
from config import VOICE_ID as voice_id

# Archivo de progreso
ESTADO_FILE = "progreso.json"


def cargar_estado():
    if os.path.exists(ESTADO_FILE):
        with open(ESTADO_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    return {"procesados": []}


def guardar_estado(nombre_archivo):
    estado = cargar_estado()
    procesados = estado.get("procesados", [])
    if nombre_archivo not in procesados:
        procesados.append(nombre_archivo)
    with open(ESTADO_FILE, "w", encoding="utf-8") as f:
        json.dump({"procesados": procesados}, f)


def limpiar_nombre(texto: str) -> str:
    texto_limpio = re.sub(r"[^a-z0-9]+", "_", texto.lower()).strip("_")
    return texto_limpio or "seccion"


def detectar_nivel(style_name: Optional[str]) -> Optional[int]:
    if not style_name:
        return None

    nombre = style_name.strip().lower()
    if "title" in nombre:
        return 0
    if "subtitle" in nombre:
        return 1

    coincidencia = re.search(r"heading\s*(\d+)", nombre)
    if coincidencia:
        return int(coincidencia.group(1))

    return None


def extraer_secciones_docx(ruta_docx: Path) -> List[dict]:
    if Document is None:
        raise RuntimeError("python-docx no está instalado. Instálalo con pip install python-docx")

    documento = Document(str(ruta_docx))
    secciones: List[dict] = []
    heading_path: Optional[List[str]] = None
    texto_actual: List[str] = []

    def procesar_parrafo(parrafo) -> None:
        nonlocal heading_path, texto_actual
        texto = parrafo.text.strip()
        if not texto:
            return

        nivel = detectar_nivel(getattr(parrafo.style, "name", None))
        if nivel is not None:
            if heading_path is not None and texto_actual:
                secciones.append({"heading_path": heading_path, "text": "\n".join(texto_actual).strip()})

            if nivel == 0:
                heading_path = [texto]
            elif heading_path is None:
                heading_path = [texto]
            else:
                heading_path = heading_path[: max(0, nivel - 1)] + [texto]
            texto_actual = []
            return

        if heading_path is None:
            heading_path = ["Seccion"]

        texto_actual.append(texto)

    for parrafo in documento.paragraphs:
        procesar_parrafo(parrafo)

    for tabla in documento.tables:
        for fila in tabla.rows:
            for celda in fila.cells:
                for parrafo in celda.paragraphs:
                    procesar_parrafo(parrafo)

    if heading_path is not None and texto_actual:
        secciones.append({"heading_path": heading_path, "text": "\n".join(texto_actual).strip()})

    return secciones


def dividir_texto(texto: str, limite: int = 4000) -> List[str]:
    return [texto[i:i + limite] for i in range(0, len(texto), limite)]


def leer_texto_archivo(ruta: Path) -> str:
    datos = ruta.read_bytes()
    for encoding in ("utf-8-sig", "utf-8", "cp1252", "latin-1"):
        try:
            return datos.decode(encoding)
        except UnicodeDecodeError:
            continue

    return datos.decode("utf-8", errors="ignore")


def leer_markdown_canon(ruta: Path) -> str:
    """Extrae el texto narrable de un capítulo Markdown canónico."""
    lineas = leer_texto_archivo(ruta).splitlines()
    indice_cuerpo = next(
        (
            indice + 1
            for indice, linea in enumerate(lineas)
            if re.fullmatch(r"\s*[-*_]{3,}\s*", linea)
        ),
        None,
    )
    if indice_cuerpo is None:
        raise ValueError(f"No se encontró el separador entre metadatos y narración: {ruta}")

    parrafos: List[str] = []
    for linea in lineas[indice_cuerpo:]:
        linea = linea.strip()
        if not linea or re.fullmatch(r"[-*_]{3,}", linea) or linea.startswith("|"):
            continue
        linea = re.sub(r"^#{1,6}\s*", "", linea)
        linea = re.sub(r"^>\s?", "", linea)
        linea = re.sub(r"!\[[^\]]*\]\([^)]*\)", "", linea)
        linea = re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", linea)
        linea = re.sub(r"[*_`~]+", "", linea)
        linea = re.sub(r"^\s*[-+*]\s+", "", linea)
        linea = re.sub(r"\s+", " ", linea).strip()
        if linea:
            parrafos.append(linea)

    texto = "\n\n".join(parrafos).strip()
    if not texto:
        raise ValueError(f"No se encontró texto narrable en: {ruta}")
    return texto


def split_into_chapters(texto: str) -> List[dict]:
    """Divide un texto plano en capítulos buscando líneas que parezcan títulos de capítulo.

    Devuelve lista de dicts: {"title": str, "text": str, "index": int}
    """
    lines = texto.splitlines()
    heading_re = re.compile(r"^\s*(cap[ií]tulo|capitulo|chapter)\b.*", re.I)

    chapters: List[dict] = []
    current_title: Optional[str] = None
    current_lines: List[str] = []
    chapter_idx = -1

    for line in lines:
        if heading_re.match(line):
            # start new chapter
            if current_title is not None or current_lines:
                chapters.append({
                    "title": current_title or f"Capitulo {chapter_idx}",
                    "text": "\n".join(current_lines).strip(),
                    "index": chapter_idx,
                })

            chapter_idx += 1
            current_title = line.strip()
            current_lines = []
            continue

        current_lines.append(line)

    # push last
    if current_title is None and current_lines:
        # no headings found -> single chapter
        chapters.append({"title": "Capitulo 0", "text": "\n".join(current_lines).strip(), "index": 0})
    elif current_title is not None:
        chapters.append({"title": current_title, "text": "\n".join(current_lines).strip(), "index": chapter_idx})

    return chapters


def _generar_parte_mp3(texto: str, ruta_final: Path, forzar: bool = False) -> bool:
    if client is None:
        raise RuntimeError("ElevenLabs no está disponible. Configura ELEVENLABS_API_KEY o instala la librería.")
    if not voice_id:
        raise RuntimeError("Configura ELEVENLABS_VOICE_ID con el ID de tu voz clonada.")
    if ruta_final.exists() and ruta_final.stat().st_size > 0 and not forzar:
        return False

    ruta_temporal = ruta_final.with_suffix(ruta_final.suffix + ".tmp")
    try:
        audio_stream = client.text_to_speech.convert(
            text=texto,
            voice_id=voice_id,
            model_id="eleven_multilingual_v2",
            output_format="mp3_44100_128",
        )
        bytes_escritos = 0
        with ruta_temporal.open("wb") as archivo:
            for chunk in audio_stream:
                archivo.write(chunk)
                bytes_escritos += len(chunk)
        if bytes_escritos == 0:
            raise RuntimeError(f"ElevenLabs no devolvió audio para {ruta_final.name}.")
        ruta_temporal.replace(ruta_final)
    finally:
        if ruta_temporal.exists():
            ruta_temporal.unlink()
    return True


def generar_audio_capitulo(
    base_output: Path,
    base_name: str,
    chapter_idx: int,
    texto: str,
    limite: int = 4000,
    forzar: bool = False,
) -> None:
    """Genera archivos mp3 para un capítulo dividido en trozos.

    Los archivos se guardan en una subcarpeta capitulo_X y se nombran según la parte.
    """
    if not texto:
        raise ValueError(f"El capítulo {chapter_idx} no contiene texto para narrar.")

    carpeta_capitulo = base_output / f"capitulo_{chapter_idx}"
    carpeta_capitulo.mkdir(parents=True, exist_ok=True)

    trozos = dividir_texto(texto, limite=limite)
    for i, trozo in enumerate(trozos, start=1):
        nombre_mp3 = f"{limpiar_nombre(base_name)}_Capitulo_{chapter_idx}_parte{str(i).zfill(2)}.mp3"
        ruta_final = carpeta_capitulo / nombre_mp3

        if _generar_parte_mp3(trozo, ruta_final, forzar=forzar):
            print(f"Guardado en {ruta_final}")


def generar_audio(texto: str, ruta_destino: Path) -> None:
    trozos = dividir_texto(texto)
    for i, trozo in enumerate(trozos, start=1):
        nombre_base = limpiar_nombre(ruta_destino.stem)
        nombre_mp3 = f"{nombre_base}_parte_{i}.mp3"
        ruta_final = ruta_destino.parent / nombre_mp3

        if _generar_parte_mp3(trozo, ruta_final):
            print(f"Guardado en {ruta_final}")


def _fusionar_partes_capitulo(partes: List[Path], ruta_destino: Path) -> None:
    from Creador_Capitulos import concatenar_mp3

    temporal = ruta_destino.with_name(f".{ruta_destino.name}.tmp")
    try:
        concatenar_mp3(partes, temporal)
        if not temporal.exists() or temporal.stat().st_size == 0:
            raise RuntimeError(f"No se pudo crear el MP3 fusionado: {ruta_destino}")
        temporal.replace(ruta_destino)
    finally:
        if temporal.exists():
            temporal.unlink()


def procesar_capitulos_canon(
    indices: List[int],
    forzar_capitulos: Optional[List[int]] = None,
    solo_validar: bool = False,
) -> None:
    if client is None:
        raise RuntimeError("ElevenLabs no está disponible. Configura ELEVENLABS_API_KEY o instala la librería.")
    if not voice_id:
        raise RuntimeError("Configura ELEVENLABS_VOICE_ID con el ID de tu voz clonada.")
    if not indices:
        raise ValueError("Indica al menos un número de capítulo.")
    if len(set(indices)) != len(indices) or any(indice < 0 or indice > 10 for indice in indices):
        raise ValueError("Los capítulos deben ser números únicos entre 0 y 10.")

    raiz = Path(__file__).resolve().parent
    carpeta_fuentes = raiz / "Proyecto-Proton" / "Capitulos"
    carpeta_salida = raiz / "proyecto_proton" / "outputs" / "MiAudiolibro"
    capitulos_forzados = set(forzar_capitulos or [])
    if not capitulos_forzados.issubset(indices):
        raise ValueError("--forzar-capitulos solo puede incluir capítulos solicitados.")

    preparados: List[tuple[int, str, str, List[str]]] = []
    caracteres_solicitados = 0
    llamadas_solicitadas = 0
    for indice in indices:
        coincidencias = sorted(carpeta_fuentes.glob(f"Capitulo_{indice:02d}_*.md"))
        if len(coincidencias) != 1:
            raise FileNotFoundError(
                f"Se esperaba un único Markdown para el capítulo {indice}; encontrados: {len(coincidencias)}."
            )
        texto = leer_markdown_canon(coincidencias[0])
        trozos = dividir_texto(texto)
        base_name = "proyecto_proton"
        carpeta_capitulo = carpeta_salida / f"capitulo_{indice}"
        for numero, trozo in enumerate(trozos, start=1):
            parte = carpeta_capitulo / (
                f"{limpiar_nombre(base_name)}_Capitulo_{indice}_parte{str(numero).zfill(2)}.mp3"
            )
            forzar = indice in capitulos_forzados
            if forzar or not parte.exists() or parte.stat().st_size == 0:
                caracteres_solicitados += len(trozo)
                llamadas_solicitadas += 1
        preparados.append((indice, texto, base_name, trozos))

    suscripcion = client.user.subscription.get()
    consumidos = getattr(suscripcion, "character_count", None)
    limite = getattr(suscripcion, "character_limit", None)
    if not isinstance(consumidos, int) or not isinstance(limite, int):
        raise RuntimeError("No se pudo verificar el saldo de caracteres de ElevenLabs.")
    disponibles = max(0, limite - consumidos)
    if caracteres_solicitados > disponibles:
        raise RuntimeError(
            f"Generación cancelada sin enviar texto: se requieren {caracteres_solicitados:,} "
            f"caracteres y quedan {disponibles:,}."
        )

    print(
        f"Preflight ElevenLabs: {caracteres_solicitados:,} caracteres en "
        f"{llamadas_solicitadas} partes; saldo disponible {disponibles:,}."
    )
    if solo_validar:
        return

    for indice, texto, base_name, trozos in preparados:
        forzar = indice in capitulos_forzados
        generar_audio_capitulo(carpeta_salida, base_name, indice, texto, forzar=forzar)
        carpeta_capitulo = carpeta_salida / f"capitulo_{indice}"
        partes = [
            carpeta_capitulo
            / f"{limpiar_nombre(base_name)}_Capitulo_{indice}_parte{str(numero).zfill(2)}.mp3"
            for numero in range(1, len(trozos) + 1)
        ]
        if any(not parte.exists() or parte.stat().st_size == 0 for parte in partes):
            raise RuntimeError(f"El capítulo {indice} tiene partes MP3 faltantes o vacías.")
        ruta_fusionada = carpeta_capitulo / f"{limpiar_nombre(base_name)}_Capitulo_{indice}.mp3"
        _fusionar_partes_capitulo(partes, ruta_fusionada)
        print(f"Capítulo {indice} completo: {ruta_fusionada}")


def procesar_archivo(ruta_entrada: str | Path, carpeta_destino: Optional[str | Path] = None) -> None:
    entrada = Path(ruta_entrada)
    if not entrada.exists():
        raise FileNotFoundError(f"No se encontró el archivo: {entrada}")

    if entrada.suffix.lower() == ".docx":
        secciones = extraer_secciones_docx(entrada)
        base_output = Path(carpeta_destino) if carpeta_destino else entrada.with_suffix("")
        base_output.mkdir(parents=True, exist_ok=True)

        for seccion in secciones:
            heading_path = seccion["heading_path"]
            contenido = seccion["text"].strip()
            if not contenido:
                continue

            ruta_carpeta = base_output.joinpath(*[limpiar_nombre(p) for p in heading_path])
            ruta_carpeta.mkdir(parents=True, exist_ok=True)

            nombre_base = "_".join(limpiar_nombre(p) for p in heading_path)
            texto_audio = f"{' '.join(heading_path)}. {contenido}"
            generar_audio(texto_audio, ruta_carpeta / nombre_base)
        return

    if entrada.suffix.lower() == ".txt":
        nombre_carpeta = Path(carpeta_destino) if carpeta_destino else entrada.with_suffix("")
        nombre_carpeta.mkdir(parents=True, exist_ok=True)
        texto = leer_texto_archivo(entrada)

        # Dividir por capítulos detectando títulos (líneas que empiecen por "Capitulo"/"Capítulo"/"Chapter")
        capitulos = split_into_chapters(texto)

        base_name = entrada.stem
        for cap in capitulos:
            cap_idx = cap.get("index", 0)
            cap_text = cap.get("text", "").strip()
            if not cap_text:
                continue

            generar_audio_capitulo(nombre_carpeta, base_name, cap_idx, cap_text)
        return

    raise ValueError("Solo se admiten archivos .txt o .docx")


def procesar_libro(directorio: str | Path = "."):
    carpeta = Path(directorio)
    archivos = []
    for patron in ("capitulo_*.txt", "*.txt", "*.docx"):
        archivos.extend(carpeta.glob(patron))

    archivos = sorted(set(archivos), key=lambda ruta: ruta.name.lower())

    if not archivos:
        print("No se encontraron archivos .txt o .docx para procesar.")
        return

    estado = cargar_estado()
    procesados = set(estado.get("procesados", []))

    for archivo in archivos:
        if archivo.name in procesados:
            print(f"Saltando {archivo.name} (ya procesado)")
            continue

        print(f"Procesando {archivo.name}...")
        try:
            procesar_archivo(archivo, carpeta_destino=carpeta / archivo.stem)
            guardar_estado(archivo.name)
            print(f"Progreso guardado en {ESTADO_FILE}")
        except Exception as e:
            print(f"Error al procesar {archivo.name}: {e}")
            print("No se actualizará el progreso. Corrige el error y vuelve a ejecutar.")
            break


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Genera archivos MP3 a partir de un documento .docx o .txt")
    parser.add_argument("entrada", nargs="?", help="Ruta al archivo .txt o .docx")
    parser.add_argument("--output", help="Carpeta de salida para los MP3")
    parser.add_argument("--canon-capitulos", type=int, nargs="+", help="Números de capítulos canónicos Markdown")
    parser.add_argument("--forzar-capitulos", type=int, nargs="*", default=[], help="Regenerar todas las partes de capítulos indicados")
    parser.add_argument("--solo-validar", action="store_true", help="Verificar texto y saldo sin generar audio")
    args = parser.parse_args()

    if args.canon_capitulos is not None:
        procesar_capitulos_canon(
            args.canon_capitulos,
            forzar_capitulos=args.forzar_capitulos,
            solo_validar=args.solo_validar,
        )
    elif args.entrada:
        if args.solo_validar or args.forzar_capitulos:
            parser.error("--solo-validar y --forzar-capitulos requieren --canon-capitulos")
        procesar_archivo(args.entrada, carpeta_destino=args.output)
    else:
        if args.solo_validar or args.forzar_capitulos:
            parser.error("--solo-validar y --forzar-capitulos requieren --canon-capitulos")
        procesar_libro()