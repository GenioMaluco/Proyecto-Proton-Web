// ============================================================================
// Exportador Completo de los 244 Sprites por Defecto de PixelFX (gallery/index.html)
// Reemplaza los archivos actuales en el proyecto del videojuego con las
// animaciones y el personaje por DEFAULT de pixelfx-main (setCharacterRig(null)):
//   1. Exporta las 244 hojas de sprites (.png + .json + index.json) organizadas
//      por sus 25 categorías en:
//        - saga/Proyecto Proton el video Juego/godot4_proyecto_proton/assets/sprites/pixelfx/
//        - saga/Proyecto Proton el video Juego/pixelfx-main/sheets/
//   2. Reemplaza los archivos en godot4_proyecto_proton/assets/sprites/personajes/
//      y godot4_proyecto_proton/assets/sprites/fx/ con el personaje y animaciones
//      por default de PixelFX.
//   3. Genera scripts/PixelFxLibrary.gd en Godot 4 para cargar cualquiera de los
//      244 sprites por su ID (ej. "moves/sword-combo", "scifi/tractor-beam").
// ============================================================================

import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

import {
  createFrame,
  clearFrame,
  createFx,
  createAct,
  actBounds,
  actTiming,
  composite,
  READY,
  STAND,
  posed,
  setCharacterRig,
} from "../saga/Proyecto Proton el video Juego/pixelfx-main/src/core/index.js";

import {
  allIds,
  loadEffect,
  renderFrames,
  spriteSheet,
} from "../saga/Proyecto Proton el video Juego/pixelfx-main/tools/lib/fxlib.mjs";

import * as fxTractorBeam from "../saga/Proyecto Proton el video Juego/pixelfx-main/src/fx/scifi/tractor-beam.js";
import * as fxCrystalShard from "../saga/Proyecto Proton el video Juego/pixelfx-main/src/fx/pickups/crystal-shard.js";
import * as fxShieldBlock from "../saga/Proyecto Proton el video Juego/pixelfx-main/src/fx/impacts/shield-block.js";
import * as fxHeavyLanding from "../saga/Proyecto Proton el video Juego/pixelfx-main/src/fx/impacts/heavy-landing.js";
import * as fxDashStrike from "../saga/Proyecto Proton el video Juego/pixelfx-main/src/fx/moves/dash-strike.js";
import * as fxSwordCombo from "../saga/Proyecto Proton el video Juego/pixelfx-main/src/fx/moves/sword-combo.js";

const ROOT = process.cwd();
const GODOT_ROOT = path.resolve(
  ROOT,
  "saga/Proyecto Proton el video Juego/godot4_proyecto_proton"
);
const GODOT_ASSETS = path.join(GODOT_ROOT, "assets");
const PIXELFX_SHEETS = path.resolve(
  ROOT,
  "saga/Proyecto Proton el video Juego/pixelfx-main/sheets"
);

// Forzar siempre el personaje y colores por DEFAULT de PixelFX (gallery/index.html)
setCharacterRig(null);

// ---- Codificador PNG RGBA ----
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePNG(width, height, rgbaData) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const r0 = y * (stride + 1);
    raw[r0] = 0;
    for (let i = 0; i < stride; i++) raw[r0 + 1 + i] = rgbaData[y * stride + i];
  }
  return Buffer.concat([
    sig,
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", zlib.deflateSync(raw, { level: 6 })),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

function savePNG(filePath, w, h, rgba) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, encodePNG(w, h, rgba));
}

class PixelBuf {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.data = new Uint8ClampedArray(w * h * 4);
  }
  setPx(x, y, r, g, b, a = 255) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || iy < 0 || ix >= this.w || iy >= this.h) return;
    const idx = (iy * this.w + ix) * 4;
    this.data[idx] = r;
    this.data[idx + 1] = g;
    this.data[idx + 2] = b;
    this.data[idx + 3] = a;
  }
  blit(srcBuf, dstX, dstY) {
    for (let y = 0; y < srcBuf.h; y++) {
      for (let x = 0; x < srcBuf.w; x++) {
        const sIdx = (y * srcBuf.w + x) * 4;
        const a = srcBuf.data[sIdx + 3];
        if (a > 0) {
          this.setPx(dstX + x, dstY + y, srcBuf.data[sIdx], srcBuf.data[sIdx + 1], srcBuf.data[sIdx + 2], a);
        }
      }
    }
  }
}

// ---- 1. Reemplazar los Sprites de Personajes con el Personaje por Default de PixelFX ----
function exportDefaultCharacters() {
  setCharacterRig(null);
  const charDir = path.join(GODOT_ASSETS, "sprites/personajes");
  fs.mkdirSync(charDir, { recursive: true });

  const CHAR_WEAPONS = {
    cisco: "sword",
    don_paco: "baston_chaman",
    droid: "sword",
    nawa: "sword",
  };

  for (const [charId, weaponType] of Object.entries(CHAR_WEAPONS)) {
    for (const mode of ["unarmed", "armed"]) {
      setCharacterRig(null);
      const wpn = mode === "unarmed" ? undefined : weaponType;
      const poseDefs = {
        idle0: { ...READY, weapon: wpn, crouch: 2, lean: 1, fx: 10, fy: -20, bx: 7, by: -20, sa: -0.65 },
        idle1: { ...READY, weapon: wpn, crouch: 4, lean: 2, fx: 11, fy: -19, bx: 8, by: -19, sa: -0.55 },
        run0: { ...READY, weapon: wpn, crouch: 3, lean: 6, fx: 12, fy: -20, bx: -6, by: -20, ffx: -10, ffy: -5, fbx: 10, fby: -4, sa: -0.35 },
        run1: { ...READY, weapon: wpn, crouch: 1, lean: 6, fx: 3, fy: -21, bx: 3, by: -21, ffx: -1, ffy: -7, fbx: 2, fby: -4, sa: -0.45 },
        run2: { ...READY, weapon: wpn, crouch: 3, lean: 6, fx: -5, fy: -19, bx: 12, by: -21, ffx: 10, ffy: -4, fbx: -10, fby: -5, sa: -0.55 },
        run3: { ...READY, weapon: wpn, crouch: 1, lean: 6, fx: 3, fy: -21, bx: 3, by: -21, ffx: 2, ffy: -4, fbx: -1, fby: -7, sa: -0.45 },
        jump: { ...READY, weapon: wpn, crouch: 0, lean: 2, fx: 11, fy: -28, bx: -5, by: -25, ffx: 5, ffy: -8, fbx: -5, fby: -9, sa: -0.8 },
        double_jump: { ...READY, weapon: wpn, crouch: 5, lean: 8, fx: 14, fy: -26, bx: -10, by: -26, ffx: 8, ffy: -10, fbx: -8, fby: -10, sa: -0.4 },
        fall: { ...READY, weapon: wpn, crouch: 2, lean: 3, fx: 9, fy: -24, bx: -6, by: -23, ffx: 6, ffy: -5, fbx: -6, fby: -6, sa: -0.75 },
        dash: { ...READY, weapon: wpn, crouch: 5, lean: 9, fx: 17, fy: -20, bx: -9, by: -19, ffx: 11, ffy: -4, fbx: -11, fby: -5, sa: 0.15 },
        attack: { ...READY, weapon: wpn, crouch: 4, lean: 6, fx: 16, fy: -20, bx: -6, by: -19, ffx: 8, ffy: -4, fbx: -8, fby: -4, sa: 0.25 },
        combo: { ...READY, weapon: wpn, crouch: 3, lean: 8, fx: 18, fy: -23, bx: 12, by: -22, ffx: 9, ffy: -4, fbx: -9, fby: -4, sa: -0.35 },
        shield: { ...STAND, weapon: wpn, crouch: 4, lean: -1, fx: 12, fy: -25, bx: 8, by: -22, ffx: 6, ffy: -4, fbx: -6, fby: -4, sa: -0.8 },
      };

      const keys = Object.keys(poseDefs);
      const sheet = new PixelBuf(56 * keys.length, 56);
      const atlasMeta = {
        character: charId,
        rig: "pixelfx_default",
        mode,
        frameWidth: 56,
        frameHeight: 56,
        frames: {},
      };

      keys.forEach((k, idx) => {
        const buf = new PixelBuf(56, 56);
        const r = posed(poseDefs[k]);
        for (let i = 0; i < r.n; i++) {
          const px = 28 + r.xs[i];
          const py = 50 + r.ys[i];
          if (px >= 0 && py >= 0 && px < 56 && py < 56) {
            const c = r.color[i];
            buf.setPx(px, py, c & 255, (c >>> 8) & 255, (c >>> 16) & 255, (c >>> 24) & 255);
          }
        }
        sheet.blit(buf, idx * 56, 0);
        atlasMeta.frames[k] = { x: idx * 56, y: 0, w: 56, h: 56 };
        if (k === "idle0") {
          savePNG(path.join(charDir, `${charId}_${mode}_idle.png`), 56, 56, buf.data);
        }
      });

      savePNG(path.join(charDir, `${charId}_${mode}.sheet.png`), sheet.w, sheet.h, sheet.data);
      fs.writeFileSync(
        path.join(charDir, `${charId}_${mode}.sheet.json`),
        JSON.stringify(atlasMeta, null, 2),
        "utf8"
      );
    }
  }
}

// ---- 2. Exportar Efectos Principales por Defecto de PixelFX ----
function exportCoreFxDefault(name, fxMod, numFrames = 16, isActed = false) {
  setCharacterRig(null);
  const m = fxMod.meta;
  const b = isActed ? actBounds(fxMod) : null;
  const w = isActed ? b.x1 - b.x0 : m.size[0];
  const h = isActed ? b.y1 - b.y0 : m.size[1];
  const ox = isActed ? -b.x0 : m.origin[0];
  const oy = isActed ? -b.y0 : m.origin[1];

  const frame = createFrame(w, h);
  const inst = (isActed ? createAct : createFx)(fxMod, {
    x: ox,
    y: oy,
    ...(m.options || {}),
  });
  const dt = m.duration / numFrames;
  const cols = Math.min(numFrames, 6);
  const rows = Math.ceil(numFrames / cols);
  const sheet = new PixelBuf(cols * w, rows * h);
  const singleRgba = new Uint8ClampedArray(w * h * 4);

  for (let i = 0; i < numFrames; i++) {
    if (i > 0) inst.update(dt);
    clearFrame(frame);
    if (isActed) {
      inst.draw(frame, { body: true, target: false });
    } else {
      inst.draw(frame, "back");
      inst.draw(frame, "front");
    }
    singleRgba.fill(0);
    composite(frame, singleRgba, null);

    const fBuf = new PixelBuf(w, h);
    fBuf.data.set(singleRgba);
    const gx = (i % cols) * w;
    const gy = Math.floor(i / cols) * h;
    sheet.blit(fBuf, gx, gy);

    if (i === Math.floor(numFrames / 3)) {
      savePNG(path.join(GODOT_ASSETS, `sprites/fx/${name}_preview.png`), w, h, fBuf.data);
    }
  }
  savePNG(path.join(GODOT_ASSETS, `sprites/fx/${name}.sheet.png`), sheet.w, sheet.h, sheet.data);
}

// ---- 3. Exportar TODOS los 244 Sprites de la Biblioteca PixelFX (gallery/index.html) ----
async function exportAll244PixelFxLibrary() {
  setCharacterRig(null);
  const ids = allIds();
  const godotLibDir = path.join(GODOT_ASSETS, "sprites/pixelfx");
  fs.mkdirSync(godotLibDir, { recursive: true });
  fs.mkdirSync(PIXELFX_SHEETS, { recursive: true });

  const index = [];
  console.log(`Exportando los ${ids.length} sprites por defecto de PixelFX (gallery/index.html)...`);

  for (const id of ids) {
    const fx = await loadEffect(id);
    const r = renderFrames(fx, { bg: "none" });
    const name = id.split("/")[1];
    const s = spriteSheet(fx, r, name);

    // Guardar en godot4_proyecto_proton/assets/sprites/pixelfx/<category>/<name>.png + .json
    const gPng = path.join(godotLibDir, `${id}.png`);
    const gJson = path.join(godotLibDir, `${id}.json`);
    fs.mkdirSync(path.dirname(gPng), { recursive: true });
    fs.writeFileSync(gPng, s.png);
    fs.writeFileSync(gJson, JSON.stringify(s.json, null, 1), "utf8");

    // Guardar también en pixelfx-main/sheets/<category>/<name>.png + .json
    const pPng = path.join(PIXELFX_SHEETS, `${id}.png`);
    const pJson = path.join(PIXELFX_SHEETS, `${id}.json`);
    fs.mkdirSync(path.dirname(pPng), { recursive: true });
    fs.writeFileSync(pPng, s.png);
    fs.writeFileSync(pJson, JSON.stringify(s.json, null, 1), "utf8");

    const m = fx.meta;
    index.push({
      id,
      name: m.name,
      desc: m.desc,
      tags: m.tags,
      loop: m.loop,
      fps: r.fps,
      frames: r.n,
      frameSize: m.size,
      pivot: m.origin,
      columns: s.json.meta.pixelfx.columns,
      image: `res://assets/sprites/pixelfx/${id}.png`,
      ...(fx.mod.act ? { act: actTiming(fx.mod) } : {}),
    });
  }

  const indexJsonStr = JSON.stringify(index, null, 2);
  fs.writeFileSync(path.join(godotLibDir, "index.json"), indexJsonStr, "utf8");
  fs.writeFileSync(path.join(PIXELFX_SHEETS, "index.json"), indexJsonStr, "utf8");

  // Generar script GDScript (PixelFxLibrary.gd) para seleccionar cualquiera de los 244 sprites desde Godot 4
  const gdScript = `extends Node
class_name PixelFxLibrary
## Biblioteca Completa de los ${ids.length} Sprites por Defecto de PixelFX (gallery/index.html)
## Permite cargar y reproducir cualquier efecto o animación por su ID:
##   var tex = PixelFxLibrary.load_sheet("moves/sword-combo")
##   var meta = PixelFxLibrary.get_meta_info("scifi/tractor-beam")

const INDEX_PATH := "res://assets/sprites/pixelfx/index.json"
static var _catalog: Dictionary = {}

static func _ensure_loaded() -> void:
	if not _catalog.is_empty():
		return
	if not FileAccess.file_exists(INDEX_PATH):
		return
	var txt := FileAccess.get_file_as_string(INDEX_PATH)
	var arr = JSON.parse_string(txt)
	if typeof(arr) == TYPE_ARRAY:
		for item in arr:
			_catalog[item["id"]] = item

static func list_all_ids() -> Array:
	_ensure_loaded()
	return _catalog.keys()

static func get_meta_info(fx_id: String) -> Dictionary:
	_ensure_loaded()
	return _catalog.get(fx_id, {})

static func load_sheet(fx_id: String) -> Texture2D:
	var path := "res://assets/sprites/pixelfx/%s.png" % fx_id
	if ResourceLoader.exists(path):
		return load(path) as Texture2D
	return null
`;
  fs.writeFileSync(path.join(GODOT_ROOT, "scripts/PixelFxLibrary.gd"), gdScript, "utf8");
  console.log(`✅ ${ids.length} hojas de sprites de PixelFX exportadas a Godot 4 y pixelfx-main/sheets/`);
}

async function main() {
  exportDefaultCharacters();
  exportCoreFxDefault("tractor_beam", fxTractorBeam, 18, false);
  exportCoreFxDefault("gema_blanca_crystal_shard", fxCrystalShard, 18, false);
  exportCoreFxDefault("escudo_defensa", fxShieldBlock, 14, false);
  exportCoreFxDefault("impacto_salto", fxHeavyLanding, 12, false);
  exportCoreFxDefault("dash_strike", fxDashStrike, 14, true);
  exportCoreFxDefault("sword_combo", fxSwordCombo, 18, true);
  await exportAll244PixelFxLibrary();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
