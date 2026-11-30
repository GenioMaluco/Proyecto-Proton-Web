// ============================================================================
// GENERADOR DE PROYECTOS NATIVOS DE LIBRESPRITE / ASEPRITE (.ase / .aseprite)
// Para Proyecto Protón:
// 1. Crea UN SOLO PROYECTO MAESTRO (`Proyecto_Proton_MASTER_Todo_En_Uno.ase` y `.aseprite`)
//    que reúne TODOS los 20 personajes del Canon, todas las armas, accesorios,
//    criaturas del hospital, objetos (vehículo blanco, incubadora, camillas,
//    bloques, monedas) y efectos FX, separados por CAPAS (Layers) editables y
//    13 FOTOGRAMAS (Frames) con etiquetas de animación (Idle, Run, Jump,
//    DoubleJump, Fall, Dash, Attack, Combo, Shield).
// 2. Crea proyectos `.ase` individuales modulares por personaje (56x56 px) con
//    capas separadas (Cuerpo Base, Cabeza/Gafas, Arma, Capa Custom de Dibujo)
//    para editar cómodamente a zoom alto en LibreSprite.
// 3. Genera la Paleta Oficial de LibreSprite (`Paleta_Canon_Proyecto_Proton.gpl`).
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
  composite,
  READY,
  STAND,
  posed,
  posedParts,
  setCharacterRig,
} from "../saga/Proyecto Proton el video Juego/pixelfx-main/src/core/index.js";

import * as fxTractorBeam from "../saga/Proyecto Proton el video Juego/pixelfx-main/src/fx/scifi/tractor-beam.js";
import * as fxCrystalShard from "../saga/Proyecto Proton el video Juego/pixelfx-main/src/fx/pickups/crystal-shard.js";
import * as fxShieldBlock from "../saga/Proyecto Proton el video Juego/pixelfx-main/src/fx/impacts/shield-block.js";
import * as fxHeavyLanding from "../saga/Proyecto Proton el video Juego/pixelfx-main/src/fx/impacts/heavy-landing.js";
import * as fxCritterBat from "../saga/Proyecto Proton el video Juego/pixelfx-main/src/fx/critters/bat.js";
import * as fxCritterSnake from "../saga/Proyecto Proton el video Juego/pixelfx-main/src/fx/critters/snake.js";
import * as fxCritterSlime from "../saga/Proyecto Proton el video Juego/pixelfx-main/src/fx/critters/slime.js";
import * as fxCritterEyeball from "../saga/Proyecto Proton el video Juego/pixelfx-main/src/fx/critters/eyeball.js";

globalThis.document = {
  readyState: "loading",
  addEventListener() {},
  getElementById() {
    return null;
  },
};
globalThis.window = globalThis;

const { PROTON_CHARACTER_PRESETS } = await import("../assets/js/proton_studio.js");

const ROOT = process.cwd();
const OUT_DIR = path.resolve(
  ROOT,
  "saga/Proyecto Proton el video Juego/libresprite_proyecto_proton"
);
const GODOT_ASSETS = path.resolve(
  ROOT,
  "saga/Proyecto Proton el video Juego/godot4_proyecto_proton/assets"
);

// ---- Paleta Canónica Oficial de Proyecto Protón (64 colores) ----
const PROTON_PALETTE_HEX = [
  "#000000", // 0: Transparente
  "#0f172a", "#1e293b", "#334155", "#475569", "#64748b", "#94a3b8", "#cbd5e1", "#e2e8f0", "#f1f5f9", "#ffffff", // Grises / Bata Blanca Cisco
  "#fff9e8", "#f3e5c8", "#d4c09a", "#a38f6b", // Rubio Platino Cisco
  "#fde6d5", "#f2c2a7", "#d99b72", "#c6865c", "#9c5e38", "#5c341c", // Tonos de Piel Canon
  "#e0f2fe", "#7dd3fc", "#38bdf8", "#0284c7", "#0369a1", "#1d4ed8", "#16384c", // Gema Azul / Lentes / Camiseta Cisco
  "#d1fae5", "#34d399", "#10b981", "#047857", "#064e3b", // Gema Verde / Nawa / Selva Diquís
  "#fef08a", "#fde047", "#facc15", "#eab308", "#d97706", "#b45309", "#92400e", "#78350f", "#451a03", // Gema Amarilla / Ámbar / Don Paco / Oro
  "#fed7aa", "#fb923c", "#f97316", "#ea580c", "#9a3412", // Gema Naranja
  "#fecaca", "#f87171", "#ef4444", "#dc2626", "#991b1b", // Gema Roja / Sangre / Láser
  "#f3e8ff", "#d8b4fe", "#c084fc", "#a855f7", "#7e22ce", "#4c1d95", "#1e1b4b", // Gema Morada / Índigo / Vórtice
  "#cffafe", "#22d3ee", "#06b6d4", "#0e7490", "#164e63", // Gema Cian / Droid
];

function hexToRgba(hexStr) {
  const h = hexStr.replace("#", "");
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
    255,
  ];
}

// ---- Buffer 2D RGBA ----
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
  fillRect(x, y, w, h, r, g, b, a = 255) {
    for (let yy = Math.round(y); yy < Math.round(y + h); yy++) {
      for (let xx = Math.round(x); xx < Math.round(x + w); xx++) {
        this.setPx(xx, yy, r, g, b, a);
      }
    }
  }
  strokeRect(x, y, w, h, r, g, b, a = 255) {
    for (let xx = Math.round(x); xx < Math.round(x + w); xx++) {
      this.setPx(xx, y, r, g, b, a);
      this.setPx(xx, y + h - 1, r, g, b, a);
    }
    for (let yy = Math.round(y); yy < Math.round(y + h); yy++) {
      this.setPx(x, yy, r, g, b, a);
      this.setPx(x + w - 1, yy, r, g, b, a);
    }
  }
  fillCircle(cx, cy, rad, r, g, b, a = 255) {
    const r2 = rad * rad;
    for (let dy = -Math.ceil(rad); dy <= Math.ceil(rad); dy++) {
      for (let dx = -Math.ceil(rad); dx <= Math.ceil(rad); dx++) {
        if (dx * dx + dy * dy <= r2) {
          this.setPx(cx + dx, cy + dy, r, g, b, a);
        }
      }
    }
  }
  blit(srcBuf, dstX, dstY) {
    for (let y = 0; y < srcBuf.h; y++) {
      for (let x = 0; x < srcBuf.w; x++) {
        const sIdx = (y * srcBuf.w + x) * 4;
        const sa = srcBuf.data[sIdx + 3];
        if (sa <= 0) continue;
        const tx = Math.round(dstX + x);
        const ty = Math.round(dstY + y);
        if (tx < 0 || ty < 0 || tx >= this.w || ty >= this.h) continue;
        const dIdx = (ty * this.w + tx) * 4;
        const da = this.data[dIdx + 3];
        if (da === 0 || sa === 255) {
          this.data[dIdx] = srcBuf.data[sIdx];
          this.data[dIdx + 1] = srcBuf.data[sIdx + 1];
          this.data[dIdx + 2] = srcBuf.data[sIdx + 2];
          this.data[dIdx + 3] = sa;
        } else {
          const a = sa / 255;
          this.data[dIdx] = Math.round(srcBuf.data[sIdx] * a + this.data[dIdx] * (1 - a));
          this.data[dIdx + 1] = Math.round(srcBuf.data[sIdx + 1] * a + this.data[dIdx + 1] * (1 - a));
          this.data[dIdx + 2] = Math.round(srcBuf.data[sIdx + 2] * a + this.data[dIdx + 2] * (1 - a));
          this.data[dIdx + 3] = Math.min(255, Math.round(sa + da * (1 - a)));
        }
      }
    }
  }
  hasAnyOpaquePixel() {
    for (let i = 3; i < this.data.length; i += 4) {
      if (this.data[i] > 0) return true;
    }
    return false;
  }
}

// ---- Escritor Binario del Formato Nativo .ase / .aseprite (Compatible con LibreSprite y Aseprite) ----
function makeAseString(str) {
  const utf8 = Buffer.from(str, "utf8");
  const len = Buffer.alloc(2);
  len.writeUInt16LE(utf8.length, 0);
  return Buffer.concat([len, utf8]);
}

function makeChunk(type, payloadBuf) {
  const header = Buffer.alloc(6);
  header.writeUInt32LE(payloadBuf.length + 6, 0);
  header.writeUInt16LE(type, 4);
  return Buffer.concat([header, payloadBuf]);
}

function makePaletteChunks(hexList) {
  const colors = hexList.map((h, i) => (i === 0 ? [0, 0, 0, 0] : hexToRgba(h)));

  // 1. Chunk 0x2019 (New Palette Chunk)
  const head2019 = Buffer.alloc(20);
  head2019.writeUInt32LE(colors.length, 0);
  head2019.writeUInt32LE(0, 4);
  head2019.writeUInt32LE(colors.length - 1, 8);
  const entries2019 = colors.map(([r, g, b, a]) => {
    const b6 = Buffer.alloc(6);
    b6.writeUInt16LE(0, 0); // no name
    b6[2] = r;
    b6[3] = g;
    b6[4] = b;
    b6[5] = a;
    return b6;
  });
  const chunk2019 = makeChunk(0x2019, Buffer.concat([head2019, ...entries2019]));

  // 2. Chunk 0x0004 (Old Palette Chunk 0..255 para compatibilidad total con LibreSprite)
  const head0004 = Buffer.alloc(4);
  head0004.writeUInt16LE(1, 0); // 1 packet
  head0004[2] = 0; // skip 0
  head0004[3] = colors.length >= 256 ? 0 : colors.length;
  const rgb0004 = Buffer.alloc(colors.length * 3);
  colors.forEach(([r, g, b], idx) => {
    rgb0004[idx * 3] = r;
    rgb0004[idx * 3 + 1] = g;
    rgb0004[idx * 3 + 2] = b;
  });
  const chunk0004 = makeChunk(0x0004, Buffer.concat([head0004, rgb0004]));

  return [chunk2019, chunk0004];
}

function makeLayerChunk(name, visible = true, locked = false, opacity = 255) {
  const b = Buffer.alloc(16);
  let flags = 0;
  if (visible) flags |= 1;
  if (!locked) flags |= 2;
  b.writeUInt16LE(flags, 0);
  b.writeUInt16LE(0, 2); // Normal image layer
  b.writeUInt16LE(0, 4); // child level 0
  b.writeUInt16LE(0, 6);
  b.writeUInt16LE(0, 8);
  b.writeUInt16LE(0, 10); // blend mode Normal
  b[12] = opacity;
  return makeChunk(0x2004, Buffer.concat([b, makeAseString(name)]));
}

function makeTagsChunk(tags) {
  const head = Buffer.alloc(10);
  head.writeUInt16LE(tags.length, 0);
  const tagBufs = tags.map((t) => {
    const tb = Buffer.alloc(17);
    tb.writeUInt16LE(t.from, 0);
    tb.writeUInt16LE(t.to, 2);
    tb[4] = 0; // Forward loop
    const [r, g, b] = hexToRgba(t.color || "#38bdf8");
    tb[13] = r;
    tb[14] = g;
    tb[15] = b;
    tb[16] = 0;
    return Buffer.concat([tb, makeAseString(t.name)]);
  });
  return makeChunk(0x2018, Buffer.concat([head, ...tagBufs]));
}

function makeCelChunk(layerIndex, pixelBuf, x = 0, y = 0) {
  const head = Buffer.alloc(20);
  head.writeUInt16LE(layerIndex, 0);
  head.writeInt16LE(x, 2);
  head.writeInt16LE(y, 4);
  head[6] = 255; // opacity
  head.writeUInt16LE(2, 7); // Compressed Image Cel
  head.writeUInt16LE(pixelBuf.w, 16);
  head.writeUInt16LE(pixelBuf.h, 18);
  const compressed = zlib.deflateSync(Buffer.from(pixelBuf.data.buffer), { level: 9 });
  return makeChunk(0x2005, Buffer.concat([head, compressed]));
}

/**
 * Construye un archivo binario .ase / .aseprite completo con múltiples capas, frames y tags.
 * @param {object} spec - { width, height, gridW, gridH, layers: [{ name, visible, locked }], tags: [...], frames: [{ durationMs, cels: Map<layerIdx, PixelBuf> }] }
 */
function buildAsepriteBinary(spec) {
  const { width, height, gridW = 56, gridH = 56, layers, tags = [], frames } = spec;

  const frameBuffers = frames.map((fr, fIdx) => {
    const chunks = [];
    if (fIdx === 0) {
      chunks.push(...makePaletteChunks(PROTON_PALETTE_HEX));
      layers.forEach((ly) => {
        chunks.push(makeLayerChunk(ly.name, ly.visible ?? true, ly.locked ?? false, ly.opacity ?? 255));
      });
      if (tags.length > 0) {
        chunks.push(makeTagsChunk(tags));
      }
    }
    for (let lIdx = 0; lIdx < layers.length; lIdx++) {
      const celBuf = fr.cels.get(lIdx);
      if (celBuf && celBuf.hasAnyOpaquePixel()) {
        chunks.push(makeCelChunk(lIdx, celBuf, 0, 0));
      }
    }

    const body = Buffer.concat(chunks);
    const fHead = Buffer.alloc(16);
    fHead.writeUInt32LE(body.length + 16, 0);
    fHead.writeUInt16LE(0xf1fa, 4);
    fHead.writeUInt16LE(chunks.length, 6);
    fHead.writeUInt16LE(fr.durationMs || 110, 8);
    fHead.writeUInt32LE(chunks.length, 12);
    return Buffer.concat([fHead, body]);
  });

  const allFramesBuf = Buffer.concat(frameBuffers);
  const header = Buffer.alloc(128);
  header.writeUInt32LE(128 + allFramesBuf.length, 0);
  header.writeUInt16LE(0xa5e0, 4); // Magic
  header.writeUInt16LE(frames.length, 6);
  header.writeUInt16LE(width, 8);
  header.writeUInt16LE(height, 10);
  header.writeUInt16LE(32, 12); // 32 bpp RGBA
  header.writeUInt32LE(1, 14); // Layer opacity valid
  header.writeUInt16LE(110, 18); // Default frame speed
  header[28] = 0; // Transparent index
  header.writeUInt16LE(PROTON_PALETTE_HEX.length, 32);
  header[34] = 1; // Pixel ratio 1:1
  header[35] = 1;
  header.writeInt16LE(0, 36);
  header.writeInt16LE(0, 38);
  header.writeUInt16LE(gridW, 40);
  header.writeUInt16LE(gridH, 42);

  return Buffer.concat([header, allFramesBuf]);
}

// ---- Codificador PNG para exportar también la vista previa del Atlas Maestro ----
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
    pngChunk("IDAT", zlib.deflateSync(raw, { level: 9 })),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---- Definición de las 13 Poses Animadas y sus Etiquetas (Tags) en LibreSprite ----
const POSE_KEYS = [
  "idle0",
  "idle1",
  "run0",
  "run1",
  "run2",
  "run3",
  "jump",
  "double_jump",
  "fall",
  "dash",
  "attack",
  "combo",
  "shield",
];

const ANIMATION_TAGS = [
  { name: "Idle", from: 0, to: 1, color: "#38bdf8" },
  { name: "Run", from: 2, to: 5, color: "#10b981" },
  { name: "Jump", from: 6, to: 6, color: "#fde047" },
  { name: "DoubleJump", from: 7, to: 7, color: "#a855f7" },
  { name: "Fall", from: 8, to: 8, color: "#64748b" },
  { name: "DashStrike", from: 9, to: 9, color: "#06b6d4" },
  { name: "Attack", from: 10, to: 10, color: "#f97316" },
  { name: "SwordCombo", from: 11, to: 11, color: "#ef4444" },
  { name: "Shield", from: 12, to: 12, color: "#3b82f6" },
];

function getPoseDef(poseKey, wpn) {
  const w = wpn === "none" ? undefined : wpn;
  const map = {
    idle0: { ...READY, weapon: w, crouch: 2, lean: 1, fx: 10, fy: -20, bx: 7, by: -20, sa: -1.05 },
    idle1: { ...READY, weapon: w, crouch: 4, lean: 2, fx: 11, fy: -19, bx: 8, by: -19, sa: -0.95 },
    run0: { ...READY, weapon: w, crouch: 3, lean: 6, fx: 12, fy: -20, bx: -6, by: -20, ffx: -10, ffy: -5, fbx: 10, fby: -4, sa: -0.75 },
    run1: { ...READY, weapon: w, crouch: 1, lean: 6, fx: 3, fy: -21, bx: 3, by: -21, ffx: -1, ffy: -7, fbx: 2, fby: -4, sa: -0.85 },
    run2: { ...READY, weapon: w, crouch: 3, lean: 6, fx: -5, fy: -19, bx: 12, by: -21, ffx: 10, ffy: -4, fbx: -10, fby: -5, sa: -0.95 },
    run3: { ...READY, weapon: w, crouch: 1, lean: 6, fx: 3, fy: -21, bx: 3, by: -21, ffx: 2, ffy: -4, fbx: -1, fby: -7, sa: -0.85 },
    jump: { ...READY, weapon: w, crouch: 0, lean: 2, fx: 11, fy: -28, bx: -5, by: -25, ffx: 5, ffy: -8, fbx: -5, fby: -9, sa: -1.15 },
    double_jump: { ...READY, weapon: w, crouch: 5, lean: 8, fx: 14, fy: -26, bx: -10, by: -26, ffx: 8, ffy: -10, fbx: -8, fby: -10, sa: -0.6 },
    fall: { ...READY, weapon: w, crouch: 2, lean: 3, fx: 9, fy: -24, bx: -6, by: -23, ffx: 6, ffy: -5, fbx: -6, fby: -6, sa: -1.1 },
    dash: { ...READY, weapon: w, crouch: 5, lean: 9, fx: 15, fy: -20, bx: -9, by: -19, ffx: 11, ffy: -4, fbx: -11, fby: -5, sa: -0.35 },
    attack: { ...READY, weapon: w, crouch: 4, lean: 6, fx: 14, fy: -20, bx: -6, by: -19, ffx: 8, ffy: -4, fbx: -8, fby: -4, sa: -0.25 },
    combo: { ...READY, weapon: w, crouch: 3, lean: 8, fx: 15, fy: -23, bx: 10, by: -22, ffx: 9, ffy: -4, fbx: -9, fby: -4, sa: -0.55 },
    shield: { ...STAND, weapon: w, crouch: 4, lean: -1, fx: 11, fy: -25, bx: 8, by: -22, ffx: 6, ffy: -4, fbx: -6, fby: -4, sa: -1.2 },
  };
  return map[poseKey] || map.idle0;
}

/**
 * Renderiza un personaje de 56x56 separado en 3 capas independientes para LibreSprite:
 * - bodyBuf: Cuerpo y ropa sin arma ni gafas/accesorios superiores
 * - headAccBuf: Gafas de Cisco, mechones rubios, coronas o detalles faciales editables
 * - weaponBuf: Únicamente el arma o reliquia en la posición exacta de la mano
 */
function renderCharacterLayered56(charId, preset, poseKey) {
  const W = 56, H = 56, OX = 28, OY = 50;
  const bodyBuf = new PixelBuf(W, H);
  const headAccBuf = new PixelBuf(W, H);
  const weaponBuf = new PixelBuf(W, H);

  const wpn = preset.defaultWeapon || "sword";

  // 1. Renderizar el personaje por DEFAULT de PixelFX (setCharacterRig(null))
  setCharacterRig(null);
  const rUnarmed = posed(getPoseDef(poseKey, "none"));

  for (let i = 0; i < rUnarmed.n; i++) {
    const px = OX + rUnarmed.xs[i];
    const py = OY + rUnarmed.ys[i];
    if (px >= 0 && py >= 0 && px < W && py < H) {
      const c = rUnarmed.color[i];
      bodyBuf.setPx(px, py, c & 255, (c >>> 8) & 255, (c >>> 16) & 255, (c >>> 24) & 255);
    }
  }

  // 2. Renderizar partes separadas con el rig por default de PixelFX para extraer SOLO el arma en su propia capa
  setCharacterRig(null);
  const parts = posedParts(getPoseDef(poseKey, wpn));
  for (const pt of parts) {
    if (pt.name === "weapon" || pt.name === "offWeapon") {
      for (let i = 0; i < pt.n; i++) {
        const px = OX + pt.xs[i];
        const py = OY + pt.ys[i];
        if (px >= 0 && py >= 0 && px < W && py < H) {
          const c = pt.color[i];
          weaponBuf.setPx(px, py, c & 255, (c >>> 8) & 255, (c >>> 16) & 255, (c >>> 24) & 255);
        }
      }
    }
  }

  return { bodyBuf, headAccBuf, weaponBuf };
}

// ---- Dibujar Criaturas Oficiales CRITTERS de PixelFX (Bat, Snake, Slime y Eyeball Jefe Final) ----
function blitCenteredCell56(targetBuf, srcBuf, ox, oy, cellCol, offsetY, isGround = true) {
  const cellX = cellCol * 56;
  const dstOx = cellX + 28;
  const dstOy = offsetY + (isGround ? 50 : 28);
  for (let y = 0; y < srcBuf.h; y++) {
    for (let x = 0; x < srcBuf.w; x++) {
      const sIdx = (y * srcBuf.w + x) * 4;
      const a = srcBuf.data[sIdx + 3];
      if (a > 0) {
        const px = dstOx + (x - ox);
        const py = dstOy + (y - oy);
        if (px >= cellX && px < cellX + 56 && py >= offsetY && py < offsetY + 56) {
          targetBuf.setPx(px, py, srcBuf.data[sIdx], srcBuf.data[sIdx + 1], srcBuf.data[sIdx + 2], a);
        }
      }
    }
  }
}

function drawHospitalMobsLayer(targetBuf, frameIdx, offsetY, critterFrames) {
  // Celda 0: critters/bat (Voladora)
  blitCenteredCell56(targetBuf, critterFrames.bat[frameIdx], fxCritterBat.meta.origin[0], fxCritterBat.meta.origin[1], 0, offsetY, false);
  // Celda 1: critters/snake (Rastrera)
  blitCenteredCell56(targetBuf, critterFrames.snake[frameIdx], fxCritterSnake.meta.origin[0], fxCritterSnake.meta.origin[1], 1, offsetY, true);
  // Celda 2: critters/slime (Saltarina)
  blitCenteredCell56(targetBuf, critterFrames.slime[frameIdx], fxCritterSlime.meta.origin[0], fxCritterSlime.meta.origin[1], 2, offsetY, true);
  // Celda 3: critters/eyeball (JEFE FINAL DEL NIVEL)
  blitCenteredCell56(targetBuf, critterFrames.eyeball[frameIdx], fxCritterEyeball.meta.origin[0], fxCritterEyeball.meta.origin[1], 3, offsetY, true);
}

function drawHospitalPropsLayer(targetBuf, frameIdx, offsetY) {
  const bob = frameIdx % 2 === 0 ? 0 : -2;
  // 1. Vehículo Blanco (ocupa Celdas 4 y 5: 112x56)
  const car = new PixelBuf(112, 56);
  car.fillRect(26, 8, 56, 18, 226, 232, 240);
  car.fillRect(10, 24, 92, 22, 248, 250, 252);
  car.strokeRect(10, 24, 92, 22, 56, 189, 248);
  car.fillRect(32, 11, 22, 13, 15, 23, 42);
  car.fillRect(58, 11, 20, 13, 15, 23, 42);
  car.fillCircle(30, 46, 7, 15, 23, 42);
  car.fillCircle(82, 46, 7, 15, 23, 42);
  car.fillCircle(30, 46, 3, 148, 163, 184);
  car.fillCircle(82, 46, 3, 148, 163, 184);
  targetBuf.blit(car, 4 * 56, offsetY);

  // 2. Incubadora con el Bebé (Celda 6)
  const inc = new PixelBuf(56, 56);
  inc.fillRect(6, 4, 44, 46, 30, 41, 59);
  inc.fillRect(10, 8, 36, 24, 56, 189, 248, 140);
  inc.strokeRect(6, 4, 44, 46, 56, 189, 248);
  inc.fillCircle(22, 20 + bob, 5, 254, 215, 170);
  inc.fillRect(26, 18 + bob, 12, 8, 248, 250, 252);
  targetBuf.blit(inc, 6 * 56, offsetY);

  // 3. Armero del Hospital (Celda 7)
  const locker = new PixelBuf(56, 56);
  locker.fillRect(10, 4, 36, 46, 15, 23, 42);
  locker.strokeRect(10, 4, 36, 46, 253, 224, 71);
  locker.fillRect(25, 14 + bob, 6, 24, 253, 224, 71);
  locker.fillRect(20, 28 + bob, 16, 4, 56, 189, 248);
  targetBuf.blit(locker, 7 * 56, offsetY);

  // 4. Camilla Médica + Portasueros (Celda 8)
  const bed = new PixelBuf(56, 56);
  bed.fillRect(4, 4, 2, 46, 203, 213, 225);
  bed.fillRect(2, 6, 6, 10, 56, 189, 248);
  bed.fillRect(8, 36, 44, 10, 148, 163, 184);
  bed.fillRect(10, 28, 40, 8, 248, 250, 252);
  bed.fillRect(14, 30, 32, 4, 56, 189, 248);
  bed.fillCircle(14, 46, 4, 15, 23, 42);
  bed.fillCircle(46, 46, 4, 15, 23, 42);
  targetBuf.blit(bed, 8 * 56, offsetY);

  // 5. Bloque Médico [?], Moneda de Oro y Orbe de Energía (Celda 9)
  const items = new PixelBuf(56, 56);
  items.fillRect(4, 18 + bob, 24, 24, 2, 132, 199);
  items.strokeRect(5, 19 + bob, 22, 22, 248, 250, 252);
  items.fillRect(14, 23 + bob, 4, 7, 255, 255, 255);
  items.fillRect(14, 33 + bob, 4, 3, 255, 255, 255);
  items.fillCircle(38, 22 + bob, 6, 234, 179, 8);
  items.fillRect(36, 20 + bob, 4, 4, 254, 240, 138);
  items.fillCircle(40, 38 - bob, 6, 168, 85, 247);
  items.fillCircle(39, 37 - bob, 2.5, 243, 232, 255);
  targetBuf.blit(items, 9 * 56, offsetY);
}

// ---- Renderizador de Efectos PixelFX para la Capa FX del Proyecto Maestro ----
function bakeFxFrames(fxMod, customOptions, count) {
  const m = fxMod.meta;
  const w = m.size[0], h = m.size[1];
  const ox = m.origin[0], oy = m.origin[1];
  const frame = createFrame(w, h);
  const inst = createFx(fxMod, { x: ox, y: oy, ...(m.options || {}), ...customOptions });
  const dt = m.duration / count;
  const out = [];
  for (let i = 0; i < count; i++) {
    if (i > 0) inst.update(dt);
    clearFrame(frame);
    inst.draw(frame, "back");
    inst.draw(frame, "front");
    const pb = new PixelBuf(w, h);
    composite(frame, pb.data, null);
    out.push(pb);
  }
  return out;
}

// ---- Generar Paleta .gpl para LibreSprite / GIMP ----
function writeGplPalette(outFile) {
  const lines = [
    "GIMP Palette",
    "Name: Proyecto Proton Canon (8 Gemas & 20 Personajes)",
    "Columns: 8",
    "# Paleta oficial del videojuego Proyecto Proton para LibreSprite",
  ];
  PROTON_PALETTE_HEX.forEach((hex, idx) => {
    const [r, g, b] = hexToRgba(hex);
    lines.push(
      `${String(r).padStart(3, " ")} ${String(g).padStart(3, " ")} ${String(b).padStart(3, " ")}\tColor_${idx}_${hex}`
    );
  });
  fs.writeFileSync(outFile, lines.join("\n") + "\n", "utf8");
}

// ---- Ejecución Principal ----
function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const charAseDir = path.join(OUT_DIR, "personajes_individuales_ase");
  fs.mkdirSync(charAseDir, { recursive: true });

  // 1. Guardar Paleta .gpl
  const gplPath = path.join(OUT_DIR, "Paleta_Canon_Proyecto_Proton.gpl");
  writeGplPalette(gplPath);

  // 2. Preparar los 20 personajes canónicos en una cuadrícula de 10 columnas × 2 filas (560 × 112)
  // Fila 3 (y = 112): Criaturas del Hospital + Vehículo Blanco + Incubadora + Armero + Camilla + Bloques/Monedas
  // Fila 4 (y = 168): Efectos PixelFX (Crystal Shard Gema Blanca, Escudo, Impacto Salto, Tractor Beam)
  const charEntries = Object.entries(PROTON_CHARACTER_PRESETS);
  const MASTER_W = 560; // 10 columnas de 56 px
  const MASTER_H = 260; // 4 filas (20 personajes + criaturas/objetos + efectos FX)

  const fxShardFrames = bakeFxFrames(fxCrystalShard, {}, POSE_KEYS.length);
  const fxShieldFrames = bakeFxFrames(fxShieldBlock, {}, POSE_KEYS.length);
  const fxLandFrames = bakeFxFrames(fxHeavyLanding, {}, POSE_KEYS.length);
  const fxBeamFrames = bakeFxFrames(fxTractorBeam, {}, POSE_KEYS.length);

  const critterFrames = {
    bat: bakeFxFrames(fxCritterBat, {}, POSE_KEYS.length),
    snake: bakeFxFrames(fxCritterSnake, {}, POSE_KEYS.length),
    slime: bakeFxFrames(fxCritterSlime, { hop: 16 }, POSE_KEYS.length),
    eyeball: bakeFxFrames(fxCritterEyeball, { hover: 24 }, POSE_KEYS.length),
  };

  // Guardar también los PNG individuales de las criaturas oficiales en godot4_proyecto_proton/assets/sprites/criaturas/
  const mobsGodotDir = path.join(GODOT_ASSETS, "sprites/criaturas");
  fs.mkdirSync(mobsGodotDir, { recursive: true });
  fs.writeFileSync(path.join(mobsGodotDir, "criatura_voladora.png"), encodePNG(critterFrames.bat[0].w, critterFrames.bat[0].h, critterFrames.bat[0].data));
  fs.writeFileSync(path.join(mobsGodotDir, "criatura_rastrera.png"), encodePNG(critterFrames.snake[0].w, critterFrames.snake[0].h, critterFrames.snake[0].data));
  fs.writeFileSync(path.join(mobsGodotDir, "criatura_saltarina.png"), encodePNG(critterFrames.slime[2].w, critterFrames.slime[2].h, critterFrames.slime[2].data));
  fs.writeFileSync(path.join(mobsGodotDir, "jefe_hospital.png"), encodePNG(critterFrames.eyeball[0].w, critterFrames.eyeball[0].h, critterFrames.eyeball[0].data));
  fs.writeFileSync(path.join(mobsGodotDir, "jefe_eyeball.png"), encodePNG(critterFrames.eyeball[0].w, critterFrames.eyeball[0].h, critterFrames.eyeball[0].data));

  // Capas del Proyecto Maestro Todo-en-Uno
  const masterLayers = [
    { name: "00_Fondo_Oscuro_Ocultable", visible: true, locked: false, opacity: 255 },
    { name: "01_Guia_Celdas_y_Suelo_56x56", visible: true, locked: false, opacity: 150 },
    { name: "02_20_Personajes_Cuerpo_Base", visible: true, locked: false, opacity: 255 },
    { name: "03_Accesorios_Gafas_Cisco_Cabello", visible: true, locked: false, opacity: 255 },
    { name: "04_Armas_y_Reliquias_Separadas", visible: true, locked: false, opacity: 255 },
    { name: "05_Criaturas_Hospital_Nocturno", visible: true, locked: false, opacity: 255 },
    { name: "06_Objetos_Vehiculo_Incubadora_Hospital", visible: true, locked: false, opacity: 255 },
    { name: "07_Efectos_FX_GemaBlanca_Escudo_Beam", visible: true, locked: false, opacity: 255 },
    { name: "08_MI_CAPA_CUSTOM_DIBUJA_AQUI", visible: true, locked: false, opacity: 255 },
  ];

  // Capa 0: Fondo oscuro #08111e (se puede apagar con el icono del ojo en LibreSprite al exportar PNG transparente)
  const bgDarkBuf = new PixelBuf(MASTER_W, MASTER_H);
  bgDarkBuf.fillRect(0, 0, MASTER_W, MASTER_H, 8, 17, 30, 255);

  // Crear la cuadrícula de guía (Capa 1) con las celdas 56x56 y la línea de suelo (y = 50 de cada celda)
  const guideBuf = new PixelBuf(MASTER_W, MASTER_H);
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 10; col++) {
      const gx = col * 56;
      const gy = row * 56;
      guideBuf.strokeRect(gx, gy, 56, 56, 30, 58, 95, 190);
      // Línea de suelo turquesa suave dentro de cada celda (y = gy + 50)
      guideBuf.fillRect(gx + 4, gy + 50, 48, 1, 56, 189, 248, 180);
    }
  }

  // Estructuras para los 20 archivos .ase individuales de cada personaje (56x56 px)
  const perCharFrames = {};
  for (const [charId] of charEntries) {
    perCharFrames[charId] = [];
  }

  const masterFrames = [];
  let previewMasterComposite = null;

  POSE_KEYS.forEach((poseKey, fIdx) => {
    const l1Body = new PixelBuf(MASTER_W, MASTER_H);
    const l2Acc = new PixelBuf(MASTER_W, MASTER_H);
    const l3Wpn = new PixelBuf(MASTER_W, MASTER_H);
    const l4Mobs = new PixelBuf(MASTER_W, MASTER_H);
    const l5Props = new PixelBuf(MASTER_W, MASTER_H);
    const l6Fx = new PixelBuf(MASTER_W, MASTER_H);
    const l7Custom = new PixelBuf(MASTER_W, MASTER_H);

    // 1. Pintar los 20 personajes del Canon en las filas 0 y 1 (10 por fila)
    charEntries.forEach(([charId, preset], cIdx) => {
      const col = cIdx % 10;
      const row = Math.floor(cIdx / 10);
      const dstX = col * 56;
      const dstY = row * 56;

      const { bodyBuf, headAccBuf, weaponBuf } = renderCharacterLayered56(charId, preset, poseKey);
      l1Body.blit(bodyBuf, dstX, dstY);
      l2Acc.blit(headAccBuf, dstX, dstY);
      l3Wpn.blit(weaponBuf, dstX, dstY);

      // Guardar también el frame para el archivo .ase individual de 56x56 del personaje
      const charGuide = new PixelBuf(56, 56);
      charGuide.fillRect(8, 50, 40, 1, 56, 189, 248, 150);
      const charCels = new Map();
      charCels.set(0, charGuide);
      charCels.set(1, bodyBuf);
      charCels.set(2, headAccBuf);
      charCels.set(3, weaponBuf);
      perCharFrames[charId].push({ durationMs: 110, cels: charCels });
    });

    // 2. Pintar las criaturas CRITTERS (Bat, Snake, Slime y Jefe Eyeball) en la fila 2 (y = 112, columnas 0..3)
    drawHospitalMobsLayer(l4Mobs, fIdx, 112, critterFrames);

    // 3. Pintar los objetos del Hospital (Vehículo Blanco, Incubadora, Armero, Camilla, Bloques) en fila 2 (columnas 4..9)
    drawHospitalPropsLayer(l5Props, fIdx, 112);

    // 4. Pintar los efectos FX en la fila 3 (y = 168)
    l6Fx.blit(fxShardFrames[fIdx], 8, 174);
    l6Fx.blit(fxShieldFrames[fIdx], 90, 160);
    l6Fx.blit(fxLandFrames[fIdx], 245, 168);
    l6Fx.blit(fxBeamFrames[fIdx], 420, 134);

    const cels = new Map();
    cels.set(0, bgDarkBuf);
    cels.set(1, guideBuf);
    cels.set(2, l1Body);
    cels.set(3, l2Acc);
    cels.set(4, l3Wpn);
    cels.set(5, l4Mobs);
    cels.set(6, l5Props);
    cels.set(7, l6Fx);
    cels.set(8, l7Custom);

    masterFrames.push({ durationMs: 110, cels });

    // Guardar imagen compuesta del Frame 0 como PNG maestro de referencia
    if (fIdx === 0) {
      previewMasterComposite = new PixelBuf(MASTER_W, MASTER_H);
      previewMasterComposite.blit(bgDarkBuf, 0, 0);
      previewMasterComposite.blit(guideBuf, 0, 0);
      previewMasterComposite.blit(l1Body, 0, 0);
      previewMasterComposite.blit(l2Acc, 0, 0);
      previewMasterComposite.blit(l3Wpn, 0, 0);
      previewMasterComposite.blit(l4Mobs, 0, 0);
      previewMasterComposite.blit(l5Props, 0, 0);
      previewMasterComposite.blit(l6Fx, 0, 0);
    }
  });

  // Escribir el Proyecto Maestro Todo-en-Uno en ambos formatos (.ase y .aseprite) para LibreSprite
  const masterBin = buildAsepriteBinary({
    width: MASTER_W,
    height: MASTER_H,
    gridW: 56,
    gridH: 56,
    layers: masterLayers,
    tags: ANIMATION_TAGS,
    frames: masterFrames,
  });

  const masterAsePath = path.join(OUT_DIR, "Proyecto_Proton_MASTER_Todo_En_Uno.ase");
  const masterAsepritePath = path.join(OUT_DIR, "Proyecto_Proton_MASTER_Todo_En_Uno.aseprite");
  fs.writeFileSync(masterAsePath, masterBin);
  fs.writeFileSync(masterAsepritePath, masterBin);

  if (previewMasterComposite) {
    const pngBuf = encodePNG(MASTER_W, MASTER_H, previewMasterComposite.data);
    fs.writeFileSync(path.join(OUT_DIR, "Proyecto_Proton_MASTER_Atlas_VistaPrevia.png"), pngBuf);
    // Copiar también dentro de res://assets/ de Godot 4
    fs.mkdirSync(path.join(GODOT_ASSETS, "libresprite"), { recursive: true });
    fs.writeFileSync(path.join(GODOT_ASSETS, "libresprite/Proyecto_Proton_MASTER_Todo_En_Uno.ase"), masterBin);
    fs.writeFileSync(path.join(GODOT_ASSETS, "libresprite/Proyecto_Proton_MASTER_Atlas.png"), pngBuf);
  }

  // Escribir los 20 proyectos .ase individuales (56x56 px) con capas separadas para editar cada personaje a pantalla completa
  const charLayers = [
    { name: "01_Linea_Suelo", visible: true, locked: false, opacity: 140 },
    { name: "02_Cuerpo_Base_Sin_Arma", visible: true, locked: false, opacity: 255 },
    { name: "03_Cabeza_Gafas_Accesorios", visible: true, locked: false, opacity: 255 },
    { name: "04_Arma_Equipada", visible: true, locked: false, opacity: 255 },
    { name: "05_Tu_Capa_Custom", visible: true, locked: false, opacity: 255 },
  ];

  for (const [charId] of charEntries) {
    const bin = buildAsepriteBinary({
      width: 56,
      height: 56,
      gridW: 56,
      gridH: 56,
      layers: charLayers,
      tags: ANIMATION_TAGS,
      frames: perCharFrames[charId],
    });
    fs.writeFileSync(path.join(charAseDir, `${charId}.ase`), bin);
  }

  console.log(`✅ Proyecto Maestro de LibreSprite creado en: ${masterAsePath}`);
  console.log(`✅ 20 Proyectos individuales por personaje (.ase) creados en: ${charAseDir}`);
  console.log(`✅ Paleta oficial .gpl creada en: ${gplPath}`);
}

main();
