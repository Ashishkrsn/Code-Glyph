import { LANGUAGE_META } from "./codeScript";

export const VISUAL_STYLES = [
  "2x4 Sub-Pixel Braille (Ultra HD)",
  "Unicode Octant / Sextant Blocks (FG+BG)",
  "Shape-Aware ASCII (Structural Match)",
  "Syntax-Token Mosaic (Live Code Art)",
  "Katakana / Matrix Digital Rain",
  "True Hex Memory Dump (00-FF)",
  "Binary Bitstream (0 / 1)",
  "Circuit / Box-Drawing Schematics",
  "Math & Physics Notation",
  "Halftone Dot Matrix & Engraving",
  "Classic ASCII + Blocks",
];

export const ANIMATION_ENGINES = [
  "Phyllotaxis Bloom & Growth",
  "Decryption / Bit-Flip Lock-In",
  "Compiler Typewriter Scan",
  "Matrix Rain Condensation",
  "3D Particle Swirl Assembly",
  "Depth-Wave Z-Sculpt",
  "Directional Edge-First Draw",
];

export const THEME_COLORS = {
  "Crimson Red": { hex: "#E11D48", bright: "#F43F5E", rgb: [225, 29, 72] },
  "Electric Blue": { hex: "#2563EB", bright: "#3B82F6", rgb: [37, 99, 235] },
  "Luminous Emerald": { hex: "#10B981", bright: "#34D399", rgb: [16, 185, 129] },
  "Amber Pulse": { hex: "#D97706", bright: "#F59E0B", rgb: [217, 119, 6] },
};

const BRAILLE_WEIGHTS = [
  [0, 0, 0x01], [0, 1, 0x02], [0, 2, 0x04], [0, 3, 0x40],
  [1, 0, 0x08], [1, 1, 0x10], [1, 2, 0x20], [1, 3, 0x80],
];

const KATAKANA_RAMP = " ･ｦｧｨｩｪｫｬｭｮｯｰｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ0123456789";
const MATH_RAMP = " ·−±≈≠÷×∑∫∂√∞πλΔΩ";
const CLASSIC_RAMP = " .:-=+*#%@░▒▓█";
const SCRAMBLE_POOL = "0123456789ABCDEFｱｲｳｴｵｶｷｸ∑∂Ω";

export function applyEasing(t, mode) {
  const clamped = Math.max(0, Math.min(1, t));
  if (mode === "Smooth Step") return clamped * clamped * (3 - 2 * clamped);
  if (mode === "Ease Out Expo") return clamped >= 1 ? 1 : 1 - Math.pow(2, -10 * clamped);
  if (mode === "Ease In Out") {
    return clamped < 0.5 ? 2 * clamped * clamped : 1 - Math.pow(-2 * clamped + 2, 2) / 2;
  }
  return clamped;
}

export function createDefaultBouquetDataUrl() {
  const c = document.createElement("canvas");
  c.width = 1280;
  c.height = 720;
  const ctx = c.getContext("2d");

  ctx.fillStyle = "#030407";
  ctx.fillRect(0, 0, c.width, c.height);

  const floorGrad = ctx.createRadialGradient(640, 620, 24, 640, 620, 480);
  floorGrad.addColorStop(0, "rgba(85, 115, 100, 0.30)");
  floorGrad.addColorStop(0.6, "rgba(45, 55, 65, 0.12)");
  floorGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = floorGrad;
  ctx.fillRect(100, 440, 1080, 280);

  ctx.lineCap = "round";
  [-0.28, -0.17, -0.07, 0.0, 0.09, 0.19, 0.28].forEach((a, idx) => {
    const g = ctx.createLinearGradient(640, 635, 640 + a * 420, 210);
    g.addColorStop(0, "#1C592C");
    g.addColorStop(0.55, idx % 2 === 0 ? "#2EA043" : "#3FB950");
    g.addColorStop(1, "#7EE787");
    ctx.strokeStyle = g;
    ctx.lineWidth = 8 - Math.abs(a) * 6;
    ctx.beginPath();
    ctx.moveTo(640 + a * 110, 635);
    ctx.bezierCurveTo(640 + a * 55, 480, 640 + a * 180, 360, 640 + a * 440, 200 + Math.abs(a) * 190);
    ctx.stroke();
  });

  const drawLeaf = (x, y, rot, len, wid) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    const g = ctx.createLinearGradient(-len, 0, len, 0);
    g.addColorStop(0, "#144D24");
    g.addColorStop(0.5, "#2EA043");
    g.addColorStop(1, "#86EFAC");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-len, 0);
    ctx.quadraticCurveTo(0, -wid, len, 0);
    ctx.quadraticCurveTo(0, wid, -len, 0);
    ctx.fill();
    ctx.strokeStyle = "rgba(187, 247, 208, 0.72)";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-len * 0.85, 0);
    ctx.lineTo(len * 0.85, 0);
    ctx.stroke();
    ctx.restore();
  };

  drawLeaf(525, 395, -0.72, 74, 32);
  drawLeaf(755, 400, 0.68, 76, 32);
  drawLeaf(470, 315, -0.98, 68, 28);
  drawLeaf(810, 320, 0.92, 70, 28);
  drawLeaf(565, 465, -0.45, 62, 26);
  drawLeaf(715, 465, 0.48, 62, 26);
  drawLeaf(600, 170, -0.35, 56, 22);
  drawLeaf(685, 165, 0.35, 56, 22);
  drawLeaf(525, 210, -1.2, 52, 20);
  drawLeaf(758, 215, 1.15, 52, 20);

  const ribGrad = ctx.createLinearGradient(602, 445, 678, 445);
  ribGrad.addColorStop(0, "#475569");
  ribGrad.addColorStop(0.35, "#E2E8F0");
  ribGrad.addColorStop(0.55, "#FFFFFF");
  ribGrad.addColorStop(1, "#334155");
  ctx.fillStyle = ribGrad;
  ctx.fillRect(606, 445, 68, 46);
  ctx.strokeStyle = "rgba(255,255,255,0.65)";
  ctx.lineWidth = 2;
  ctx.strokeRect(606, 445, 68, 46);

  const GOLDEN_ANGLE = (137.507764 * Math.PI) / 180;
  const drawRose = (cx, cy, maxR, cInner, cMid, cOuter) => {
    const petalCount = 72;
    for (let n = petalCount; n >= 1; n--) {
      const ratio = n / petalCount;
      const theta = n * GOLDEN_ANGLE;
      const r = maxR * Math.sqrt(ratio);
      const px = cx + Math.cos(theta) * r * 0.62;
      const py = cy + Math.sin(theta) * r * 0.56;
      const pSize = maxR * (0.18 + 0.24 * ratio);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(theta + Math.PI * 0.5);
      const g = ctx.createRadialGradient(0, -pSize * 0.2, 1, 0, 0, pSize);
      g.addColorStop(0, ratio < 0.35 ? cInner : cMid);
      g.addColorStop(0.7, cMid);
      g.addColorStop(1, cOuter);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(0, 0, pSize * 0.92, pSize * 0.68, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 241, 242, 0.38)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, pSize * 0.72, -Math.PI * 0.85, -Math.PI * 0.15);
      ctx.stroke();
      ctx.restore();
    }
  };

  drawRose(492, 275, 68, "#FFE4E6", "#F43F5E", "#881337");
  drawRose(604, 185, 60, "#FFF1F2", "#FB7185", "#9F1239");
  drawRose(722, 210, 64, "#FFE4E6", "#E11D48", "#881337");
  drawRose(790, 295, 60, "#FFFFFF", "#FBCFE8", "#9D174D");
  drawRose(640, 296, 82, "#FFFFFF", "#F9A8D4", "#BE185D");

  return c.toDataURL("image/png");
}

export function buildHighResGlyphGrid(img, gridDensity, edgeContrast, noiseFilter) {
  const cols = Math.max(64, Math.min(220, Math.round(gridDensity)));
  const srcAspect = img.naturalWidth / Math.max(1, img.naturalHeight);
  let rows = Math.max(32, Math.round((cols / srcAspect) * 0.52));
  const maxRows = Math.round(cols * (9 / 16) * 0.52);
  let finalCols = cols;
  if (rows > maxRows) {
    rows = maxRows;
    finalCols = Math.max(40, Math.round((rows / 0.52) * srcAspect));
  }

  const subW = finalCols * 2;
  const subH = rows * 4;
  const off = document.createElement("canvas");
  off.width = subW;
  off.height = subH;
  const octx = off.getContext("2d", { willReadFrequently: true });
  if (noiseFilter) octx.filter = "blur(0.6px)";
  octx.drawImage(img, 0, 0, subW, subH);
  const { data } = octx.getImageData(0, 0, subW, subH);

  const subLum = new Float32Array(subW * subH);
  for (let i = 0, p = 0; i < subLum.length; i++, p += 4) {
    subLum[i] = (0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2]) / 255;
  }

  const cells = [];
  const cx = finalCols * 0.5;
  const cy = rows * 0.48;
  const maxDist = Math.hypot(cx, cy) + 0.001;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < finalCols; c++) {
      let rSum = 0, gSum = 0, bSum = 0, lumSum = 0;
      const subBlock = new Float32Array(8);

      for (let k = 0; k < 8; k++) {
        const sx = c * 2 + BRAILLE_WEIGHTS[k][0];
        const sy = r * 4 + BRAILLE_WEIGHTS[k][1];
        const idx = sy * subW + sx;
        const p = idx * 4;
        rSum += data[p];
        gSum += data[p + 1];
        bSum += data[p + 2];
        const l = subLum[idx];
        lumSum += l;
        subBlock[k] = l;
      }

      const red = Math.round(rSum / 8);
      const grn = Math.round(gSum / 8);
      const blu = Math.round(bSum / 8);
      const lumBase = lumSum / 8;

      const gx = (subBlock[4] + subBlock[5] + subBlock[6] + subBlock[7]) - (subBlock[0] + subBlock[1] + subBlock[2] + subBlock[3]);
      const gy = (subBlock[2] + subBlock[3] + subBlock[6] + subBlock[7]) - (subBlock[0] + subBlock[1] + subBlock[4] + subBlock[5]);
      const edgeMag = Math.min(1, Math.hypot(gx, gy) * (0.7 + edgeContrast * 1.9));
      const edgeAng = Math.atan2(gy, gx);

      const lum = Math.min(1, lumBase * (1 - 0.16 * edgeContrast) + edgeMag * (0.34 * edgeContrast));
      if (lum < 0.045) continue;

      let layer = 0;
      if (grn > red * 1.12 && grn > blu * 1.05 && lum > 0.22) layer = 1;
      else if (red > grn * 1.16 && lum > 0.20 && lum <= 0.72) layer = 2;
      else if (lum > 0.72) layer = 3;
      else if (edgeMag > 0.48) layer = 4;

      const radial = Math.max(0, 1 - Math.hypot(c - cx, r - cy) / maxDist);
      const depth = Math.min(1, 0.48 * lum + 0.30 * radial + 0.22 * edgeMag);
      const seed = (r * 37 + c * 17) % 113;

      cells.push({ r, c, red, grn, blu, lum, edgeMag, edgeAng, layer, depth, seed, subBlock, linearIdx: r * finalCols + c });
    }
  }

  return { cols: finalCols, rows, cells };
}

function pickShapeAwareGlyph(cell, reveal) {
  if (cell.edgeMag > 0.44) {
    const deg = ((cell.edgeAng * 180) / Math.PI + 180) % 180;
    if (deg < 22.5 || deg >= 157.5) return "|";
    if (deg < 67.5) return "/";
    if (deg < 112.5) return "─";
    return "\\";
  }
  const top = (cell.subBlock[0] + cell.subBlock[1] + cell.subBlock[4] + cell.subBlock[5]) * 0.25;
  const bot = (cell.subBlock[2] + cell.subBlock[3] + cell.subBlock[6] + cell.subBlock[7]) * 0.25;
  if (top - bot > 0.24) return "^";
  if (bot - top > 0.24) return "_";
  const ramp = " .:-=+*#%@";
  return ramp[Math.max(1, Math.min(ramp.length - 1, Math.floor(cell.lum * reveal * (ramp.length - 1))))];
}

function pickCircuitGlyph(cell, reveal) {
  if (cell.edgeMag > 0.42) {
    const deg = ((cell.edgeAng * 180) / Math.PI + 180) % 180;
    if (deg < 22.5 || deg >= 157.5) return "│";
    if (deg < 67.5) return "╱";
    if (deg < 112.5) return "─";
    return "╲";
  }
  const v = cell.lum * reveal;
  if (v > 0.72) return "┼";
  if (v > 0.48) return "┬";
  if (v > 0.25) return "┌";
  return "·";
}

let bloomCanvas = null;
let fxCanvas = null;

export function drawHighResGlyphFrame(ctx, width, height, grid, progress, settings) {
  ctx.fillStyle = "#030407";
  ctx.fillRect(0, 0, width, height);

  if (!grid || grid.cells.length === 0) return { activeGlyphs: 0, totalGlyphs: 0, subPixelRes: "0x0" };

  const { cols, rows, cells } = grid;
  const eased = applyEasing(progress, settings.easing);
  const theme = THEME_COLORS[settings.highlightColor] || THEME_COLORS["Crimson Red"];
  const langMeta = LANGUAGE_META[settings.codeLanguage] || LANGUAGE_META.Python;
  const syntaxStream = langMeta.syntaxTokens;

  const padX = 24;
  const padY = 14;
  const cellScale = Math.min((width - padX * 2) / cols, ((height - padY * 2) / rows) * 0.55);
  const stepX = cellScale;
  const stepY = cellScale / 0.55;
  const offsetX = (width - stepX * cols) / 2;
  const offsetY = (height - stepY * rows) / 2;

  const fontSize = Math.max(6, Math.round(stepY * 0.96));
  ctx.font = `500 ${fontSize}px "${settings.font.replace(" NF", "")}", "JetBrains Mono", "Segoe UI Symbol", monospace`;
  ctx.textBaseline = "top";

  const cx = cols * 0.5;
  const cy = rows * 0.48;
  const orbitRad = ((Math.sin(progress * Math.PI * 2) * (settings.parallaxOrbit || 5.5)) * Math.PI) / 180;
  const orbitSin = Math.sin(orbitRad);
  const swayPx = Math.sin(progress * Math.PI * 3) * 3.5;
  const frameTick = Math.floor(progress * 450);
  const typewriterHead = Math.floor(eased * rows * cols);

  let activeGlyphs = 0;

  for (let i = 0; i < cells.length; i++) {
    const cell = cells[i];
    if (!settings.enabledLayers[cell.layer]) continue;

    let reveal = 0;
    let dxExtra = 0;
    let dyExtra = 0;
    let scramble = false;
    let isLeadHead = false;

    if (settings.animationMethod === "Phyllotaxis Bloom & Growth") {
      const p = (eased - cell.layer * 0.14) / 0.36;
      if (p <= 0) continue;
      reveal = Math.min(1, p);
      const normY = 1 - cell.r / Math.max(1, rows - 1);
      if (cell.layer === 2 || cell.layer === 3) {
        const ang = Math.atan2(cell.r - cy, cell.c - cx) + (1 - reveal) * 1.45;
        const rad = (1 - reveal) * 24;
        dxExtra = Math.cos(ang) * rad;
        dyExtra = Math.sin(ang) * rad;
      } else {
        dxExtra = swayPx * normY;
      }
    } else if (settings.animationMethod === "Decryption / Bit-Flip Lock-In") {
      const lockT = (1 - cell.depth) * 0.65 + (cell.seed / 113) * 0.25;
      if (eased < lockT - 0.18) continue;
      if (eased < lockT) {
        reveal = 0.72;
        scramble = true;
      } else {
        reveal = 1.0;
      }
    } else if (settings.animationMethod === "Compiler Typewriter Scan") {
      if (cell.linearIdx > typewriterHead) continue;
      reveal = 1.0;
      if (typewriterHead - cell.linearIdx < 4) isLeadHead = true;
    } else if (settings.animationMethod === "Matrix Rain Condensation") {
      const colSpeed = 0.85 + ((cell.c * 19) % 13) * 0.05;
      const rainY = progress * 1.45 * colSpeed * rows;
      if (cell.r > rainY) continue;
      reveal = Math.min(1, (rainY - cell.r) * 0.25);
      if (rainY - cell.r < 2.2) isLeadHead = true;
    } else if (settings.animationMethod === "3D Particle Swirl Assembly") {
      const arrive = applyEasing(Math.min(1, eased * 1.18 - cell.seed / 440), "Ease Out Expo");
      if (arrive <= 0.02) continue;
      reveal = arrive;
      const ang = cell.seed * 0.618 * Math.PI * 2 + (1 - arrive) * 4.2;
      const rad = (1 - arrive) * (width * 0.16);
      dxExtra = Math.cos(ang) * rad;
      dyExtra = Math.sin(ang) * rad * 0.65;
    } else if (settings.animationMethod === "Depth-Wave Z-Sculpt") {
      if (cell.depth > eased * 1.12) continue;
      reveal = Math.min(1, (eased * 1.12 - cell.depth) * 5.2);
    } else {
      const thresh = 1 - Math.max(cell.lum, cell.edgeMag * 1.15);
      if (thresh > eased) continue;
      reveal = Math.min(1, (eased - thresh) * 4.5);
    }

    const shimmer = 1.0 + 0.08 * Math.sin(progress * Math.PI * 6 + cell.depth * 6.5);
    let rCol, gCol, bCol;
    if (isLeadHead) {
      rCol = 255; gCol = 255; bCol = 255;
    } else if (settings.colorMapping === "Crimson Monochrome") {
      const s = Math.min(1, (0.28 + 0.72 * cell.lum) * reveal * shimmer);
      rCol = Math.round(theme.rgb[0] * s);
      gCol = Math.round(theme.rgb[1] * s);
      bCol = Math.round(theme.rgb[2] * s);
    } else if (settings.colorMapping === "Terminal Green") {
      const g = Math.min(255, Math.round(255 * cell.lum * reveal * shimmer));
      rCol = Math.round(g * 0.18); gCol = g; bCol = Math.round(g * 0.42);
    } else if (settings.colorMapping === "Pure White") {
      const w = Math.min(255, Math.round(255 * cell.lum * reveal * shimmer));
      rCol = w; gCol = w; bCol = w;
    } else {
      const boost = (settings.colorMapping === "Full RGB Glow" ? 1.24 : 1.0) * shimmer;
      rCol = Math.min(255, Math.round(cell.red * boost * reveal));
      gCol = Math.min(255, Math.round(cell.grn * boost * reveal));
      bCol = Math.min(255, Math.round(cell.blu * boost * reveal));
    }

    const drawX = offsetX + cell.c * stepX + (cell.depth - 0.5) * orbitSin * 38 + dxExtra;
    const drawY = offsetY + cell.r * stepY + dyExtra;

    // 1. Unicode Octant / Sextant Dual-Color FG+BG Blocks (ASCII-FX / Chafa style)
    if (settings.charset === "Unicode Octant / Sextant Blocks (FG+BG)") {
      ctx.fillStyle = `rgb(${Math.round(rCol * 0.22)}, ${Math.round(gCol * 0.22)}, ${Math.round(bCol * 0.22)})`;
      ctx.fillRect(drawX, drawY, stepX + 0.4, stepY + 0.4);
      ctx.fillStyle = `rgb(${rCol}, ${gCol}, ${bCol})`;
      const sw = stepX * 0.5;
      const sh = stepY * 0.25;
      const thresh = Math.max(0.08, 0.26 - 0.14 * reveal);
      for (let k = 0; k < 8; k++) {
        if (cell.subBlock[k] * reveal >= thresh) {
          ctx.fillRect(drawX + BRAILLE_WEIGHTS[k][0] * sw, drawY + BRAILLE_WEIGHTS[k][1] * sh, sw + 0.3, sh + 0.3);
        }
      }
      activeGlyphs++;
      continue;
    }

    // 2. Halftone Dot Matrix & Engraving
    if (settings.charset === "Halftone Dot Matrix & Engraving") {
      ctx.fillStyle = `rgb(${rCol}, ${gCol}, ${bCol})`;
      const rad = Math.max(0.8, Math.min(stepX, stepY) * 0.52 * cell.lum * reveal);
      ctx.beginPath();
      ctx.arc(drawX + stepX * 0.5, drawY + stepY * 0.5, rad, 0, Math.PI * 2);
      ctx.fill();
      activeGlyphs++;
      continue;
    }

    // 3. Text-based Visual Code Languages
    let ch = "";
    if (isLeadHead && settings.animationMethod === "Compiler Typewriter Scan") {
      ch = "█";
    } else if (scramble) {
      ch = SCRAMBLE_POOL[(frameTick * 7 + cell.seed) % SCRAMBLE_POOL.length];
    } else if (settings.charset === "2x4 Sub-Pixel Braille (Ultra HD)") {
      let bits = 0;
      const thresh = Math.max(0.07, 0.24 - 0.14 * reveal);
      for (let k = 0; k < 8; k++) {
        if (cell.subBlock[k] * reveal >= thresh) bits |= BRAILLE_WEIGHTS[k][2];
      }
      if (bits === 0) continue;
      ch = String.fromCharCode(0x2800 | bits);
    } else if (settings.charset === "Shape-Aware ASCII (Structural Match)") {
      ch = pickShapeAwareGlyph(cell, reveal);
    } else if (settings.charset === "Syntax-Token Mosaic (Live Code Art)") {
      ch = syntaxStream[(cell.linearIdx + Math.floor(frameTick / 3)) % syntaxStream.length];
    } else if (settings.charset === "Katakana / Matrix Digital Rain") {
      const kIdx = Math.max(1, (Math.floor(cell.lum * reveal * 58) + (frameTick + cell.seed) % 7) % KATAKANA_RAMP.length);
      ch = KATAKANA_RAMP[kIdx];
    } else if (settings.charset === "True Hex Memory Dump (00-FF)") {
      const byteHex = Math.min(255, Math.max(0, Math.floor(cell.lum * reveal * 255))).toString(16).toUpperCase().padStart(2, "0");
      ch = byteHex[cell.c % 2];
    } else if (settings.charset === "Binary Bitstream (0 / 1)") {
      ch = (cell.lum * reveal + ((cell.seed + frameTick) % 7) * 0.04) > 0.38 ? "1" : "0";
    } else if (settings.charset === "Circuit / Box-Drawing Schematics") {
      ch = pickCircuitGlyph(cell, reveal);
    } else if (settings.charset === "Math & Physics Notation") {
      ch = MATH_RAMP[Math.max(1, Math.min(MATH_RAMP.length - 1, Math.floor(cell.lum * reveal * (MATH_RAMP.length - 1))))];
    } else {
      ch = CLASSIC_RAMP[Math.max(1, Math.min(CLASSIC_RAMP.length - 1, Math.floor(cell.lum * reveal * (CLASSIC_RAMP.length - 1))))];
    }

    ctx.fillStyle = `rgb(${rCol}, ${gCol}, ${bCol})`;
    ctx.fillText(ch, drawX, drawY);
    activeGlyphs++;
  }

  // Post-FX 1: Luminous Multi-Pass Bloom
  if (settings.colorMapping === "Full RGB Glow" && (settings.bloomIntensity || 0) > 0.02) {
    if (!bloomCanvas || bloomCanvas.width !== Math.round(width / 2) || bloomCanvas.height !== Math.round(height / 2)) {
      bloomCanvas = document.createElement("canvas");
      bloomCanvas.width = Math.round(width / 2);
      bloomCanvas.height = Math.round(height / 2);
    }
    const bctx = bloomCanvas.getContext("2d");
    bctx.clearRect(0, 0, bloomCanvas.width, bloomCanvas.height);
    bctx.filter = "blur(4px)";
    bctx.drawImage(ctx.canvas, 0, 0, bloomCanvas.width, bloomCanvas.height);
    bctx.filter = "none";

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = Math.min(0.65, settings.bloomIntensity);
    ctx.drawImage(bloomCanvas, 0, 0, width, height);
    ctx.restore();
  }

  // Post-FX 2: Chromatic RGB Split (Red/Cyan Optical Fringe)
  if (settings.chromaticSplit) {
    if (!fxCanvas || fxCanvas.width !== width || fxCanvas.height !== height) {
      fxCanvas = document.createElement("canvas");
      fxCanvas.width = width;
      fxCanvas.height = height;
    }
    const fctx = fxCanvas.getContext("2d");
    fctx.clearRect(0, 0, width, height);
    fctx.drawImage(ctx.canvas, 0, 0);

    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.globalAlpha = 0.28;
    ctx.drawImage(fxCanvas, 2.5, 0);
    ctx.drawImage(fxCanvas, -2.5, 0);
    ctx.restore();
  }

  // Post-FX 3: CRT Scanlines & Subtle Vignette
  if (settings.crtScanlines) {
    ctx.save();
    ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
    for (let y = 0; y < height; y += 3) {
      ctx.fillRect(0, y, width, 1);
    }
    ctx.restore();
  }

  return {
    activeGlyphs,
    totalGlyphs: cells.length,
    subPixelRes: `${cols * 2}x${rows * 4}`,
  };
}
