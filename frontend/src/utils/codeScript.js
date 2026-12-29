export const LANGUAGE_META = {
  Python: {
    defaultFile: "episodes/bouquet.py",
    commentPrefix: "#",
    syntaxTokens: "def return import np vec3 smoothstep 0xFF for in range lambda self yield async await float ",
    keywords: new Set([
      "import", "from", "def", "class", "return", "for", "in", "if", "else",
      "and", "or", "not", "float", "int", "str", "list", "dict", "tuple", "None", "True", "False", "as",
    ]),
  },
  "C++20 / CUDA": {
    defaultFile: "kernels/bouquet.cu",
    commentPrefix: "//",
    syntaxTokens: "__global__ void float3 uint8_t constexpr cudaStream_t inline 0x2800 blockIdx threadIdx return ",
    keywords: new Set([
      "__global__", "__device__", "__host__", "__restrict__", "void", "const", "constexpr",
      "float", "int", "uint8_t", "uint32_t", "uchar4", "struct", "return", "if", "inline", "static_cast", "dim3",
    ]),
  },
  "Rust (WGPU)": {
    defaultFile: "src/bouquet.rs",
    commentPrefix: "//",
    syntaxTokens: "pub fn impl Vec3 par_iter mut match Some None Result f32 usize clamp const unsafe self ",
    keywords: new Set([
      "use", "pub", "const", "struct", "impl", "fn", "let", "mut", "self", "Self",
      "f32", "u8", "u32", "usize", "return", "if", "else", "match", "for", "in",
    ]),
  },
  "GLSL Shader": {
    defaultFile: "shaders/bouquet.glsl",
    commentPrefix: "//",
    syntaxTokens: "uniform sampler2D vec4 vec3 vec2 fragColor smoothstep dot texture layout precision highp out ",
    keywords: new Set([
      "precision", "highp", "uniform", "sampler2D", "vec2", "vec3", "vec4", "float",
      "bool", "const", "in", "out", "void", "return", "if", "else", "for",
    ]),
  },
  TypeScript: {
    defaultFile: "src/bouquet.ts",
    commentPrefix: "//",
    syntaxTokens: "export async function interface Float32Array Promise const return GPUDevice await number ",
    keywords: new Set([
      "export", "import", "interface", "async", "function", "const", "let", "return",
      "for", "if", "else", "number", "string", "boolean", "Promise", "Float32Array", "await",
    ]),
  },
  "x86-64 Assembly": {
    defaultFile: "disasm/bouquet.asm",
    commentPrefix: ";",
    syntaxTokens: "mov vfmadd231ps zmm0 rax rcx 0x00401A80 push rbp vcmpps vorpd ret jmp cmp lea xmm1 ",
    keywords: new Set([
      "section", "global", "push", "pop", "mov", "add", "cmp", "jl", "ret", "call",
      "vmovaps", "vbroadcastss", "vfmadd231ps", "vcmpps", "vpmovm2d", "vorpd", "vmovdqa32",
      "rax", "rcx", "rdx", "rdi", "rsi", "rbp", "rsp", "r8", "xmm0", "zmm0", "zmm1", "zmm2", "zmm3", "zmm4", "k1",
    ]),
  },
};

function buildPythonScript() {
  const lines = [
    "# CodeGlyph Studio v3.0 — Python / NumPy / PyTorch Pipeline",
    "import math",
    "import numpy as np",
    "from dataclasses import dataclass",
    "from engine.atlas import Braille2x4Atlas, OctantDualColorEncoder",
    "from engine.depth import DepthAnythingV2Estimator, BilateralFilter",
    "from engine.optics import MultiPassBloom, ChromaticAberration, CRTScanlines",
    "",
    "GOLDEN_ANGLE = math.radians(137.50776405003785)",
    "BRAILLE_BASE = 0x2800",
    "GRID_COLS    = 200",
    "TARGET_FPS   = 60",
    "TOTAL_FRAMES = 450",
    "",
    "@dataclass",
    "class Vec3:",
    "    x: float; y: float; z: float",
    "    def rotate_y(self, rad: float) -> 'Vec3':",
    "        c, s = math.cos(rad), math.sin(rad)",
    "        return Vec3(self.x * c + self.z * s, self.y, -self.x * s + self.z * c)",
    "",
    "def smoothstep(e0: float, e1: float, x: float) -> float:",
    "    t = max(0.0, min(1.0, (x - e0) / max(1e-6, e1 - e0)))",
    "    return t * t * (3.0 - 2.0 * t)",
    "",
    "def shape_aware_glyph_match(sub_block: np.ndarray, edge_ang: float) -> str:",
    "    # Structural 2x4 quadrant fitting (ASCII-FX inspired)",
    "    left = sub_block[:, 0].mean(); right = sub_block[:, 1].mean()",
    "    top  = sub_block[:2, :].mean(); bot  = sub_block[2:, :].mean()",
    "    if abs(left - right) > 0.32: return '|'",
    "    if abs(top - bot) > 0.32: return '─' if top > bot else '_'",
    "    return '@#*+=-:.'[min(7, int((1.0 - sub_block.mean()) * 7.99))]",
  ];
  const stages = [
    ["grow_stems", "Bezier stem extrusion & wind harmonics"],
    ["generate_leaves", "Botanical venation & unfurling foliage"],
    ["create_rose_bud", "Vogel phyllotaxis golden-angle spiral (137.508 deg)"],
    ["animate_bloom", "3D parallax camera orbit & petal iridescence"],
    ["decrypt_bitflip", "Cipher bit-flip convergence & matrix lock-in"],
    ["encode_octants", "2x4 fitted FG+BG dual-color octant quantization"],
    ["composite_postfx", "Multi-pass bloom, chromatic RGB split & CRT scanlines"],
  ];
  stages.forEach(([fn, desc], i) => {
    const idx = i + 1;
    lines.push(
      "",
      `# --- STAGE 0${idx} :: ${desc.toUpperCase()} ---`,
      `def ${fn}(state: dict, t: float, gain: float = 1.0) -> dict:`,
      `    phase = smoothstep(${(idx * 0.11).toFixed(2)}, ${Math.min(0.98, idx * 0.11 + 0.32).toFixed(2)}, t)`,
      `    omega = math.sin(t * math.tau * ${(1 + idx * 0.35).toFixed(2)}) * 0.045 * gain`,
      "    acc = []",
      `    for n in range(1, ${48 + idx * 16}):`,
      "        ratio = n / 144.0",
      "        theta = n * GOLDEN_ANGLE + phase * 0.42",
      "        rad   = 0.014 * math.sqrt(n) * (0.35 + 0.65 * phase)",
      "        px    = math.cos(theta) * rad + omega",
      "        py    = math.sin(theta) * rad * 0.92",
      "        pz    = math.pow(ratio, 1.35) * 0.14 * (1.0 - 0.5 * phase)",
      "        lum   = min(1.0, (0.25 + 0.75 * ratio) * phase)",
      "        acc.append((Vec3(px, py, pz), theta, lum))",
      `    state['${fn}'] = acc`,
      "    return state",
      `def verify_${fn}_buffer(buf: list) -> float:`,
      "    if not buf: return 0.0",
      "    return round(sum(x[2] for x in buf) / len(buf), 5)",
      `def splat_${fn}_glyphs(canvas: np.ndarray, nodes: list, mode: str) -> int:`,
      "    return sum(1 for _, _, lum in nodes if lum > 0.06)"
    );
  });
  lines.push("", "if __name__ == '__main__':", "    render_master_sequence('assets/bouquet.jpg', out='exports/codeglyph_v3.mp4')");
  return lines;
}

function buildCppCudaScript() {
  const lines = [
    "// CodeGlyph Studio v3.0 — C++20 / CUDA 12.6 GPU Glyph Kernel",
    "#include <cuda_runtime.h>",
    "#include <cmath>",
    "#include <cstdint>",
    "#include <vector>",
    "",
    "constexpr float GOLDEN_ANGLE = 2.39996322972865332f;",
    "constexpr uint32_t BRAILLE_BASE = 0x2800u;",
    "constexpr int GRID_COLS = 200;",
    "",
    "struct __align__(16) Vec3f {",
    "    float x, y, z;",
    "    __device__ __host__ inline Vec3f rotateY(float rad) const {",
    "        float c = cosf(rad), s = sinf(rad);",
    "        return { x * c + z * s, y, -x * s + z * c };",
    "    }",
    "};",
    "",
    "__device__ inline float smoothstep(float e0, float e1, float x) {",
    "    float t = fminf(1.0f, fmaxf(0.0f, (x - e0) / fmaxf(1e-6f, e1 - e0)));",
    "    return t * t * (3.0f - 2.0f * t);",
    "}",
  ];
  const kernels = [
    ["extract_depth_kernel", "Bilateral depth field normalization"],
    ["grow_stems_kernel", "Cubic Bezier stem spline extrusion"],
    ["generate_leaves_kernel", "Foliage venation & unfurl pass"],
    ["create_rose_bud_kernel", "Vogel phyllotaxis golden-angle spiral"],
    ["animate_bloom_kernel", "3D camera orbit & perspective projection"],
    ["shape_match_glyph_kernel", "2x4 structural quadrant glyph matcher"],
    ["postfx_bloom_crt_kernel", "Dual-radius Gaussian bloom + RGB chromatic split"],
  ];
  kernels.forEach(([kn, desc], i) => {
    const idx = i + 1;
    lines.push(
      "",
      `// === KERNEL 0${idx} :: ${desc} ===`,
      `__global__ void ${kn}(const uchar4* __restrict__ src, uchar4* __restrict__ dst,`,
      "                        const float* __restrict__ depth, int W, int H, float t) {",
      "    const int x = blockIdx.x * blockDim.x + threadIdx.x;",
      "    const int y = blockIdx.y * blockDim.y + threadIdx.y;",
      "    if (x >= W || y >= H) return;",
      "    const int id = y * W + x;",
      `    const float stage = smoothstep(${(idx * 0.11).toFixed(2)}f, ${Math.min(0.98, idx * 0.11 + 0.34).toFixed(2)}f, t);`,
      "    const uchar4 px = src[id];",
      "    const float z   = depth[id];",
      "    const float lum = (0.299f * px.x + 0.587f * px.y + 0.114f * px.z) / 255.0f;",
      "    const float shimmer = 1.0f + 0.08f * sinf(t * 18.8495f + z * 6.2831f);",
      "    const float gain = fminf(1.35f, (0.35f + 0.85f * lum) * stage * shimmer);",
      "    dst[id] = make_uchar4(",
      "        static_cast<uint8_t>(fminf(255.0f, px.x * gain)),",
      "        static_cast<uint8_t>(fminf(255.0f, px.y * gain)),",
      "        static_cast<uint8_t>(fminf(255.0f, px.z * gain)), 255u",
      "    );",
      "}",
      `void dispatch_${kn}(dim3 grid, dim3 block, cudaStream_t stream, float t) {`,
      `    // Launch async CUDA stream for ${kn}`,
      "    (void)grid; (void)block; (void)stream; (void)t;",
      "}"
    );
  });
  return lines;
}

function buildRustScript() {
  const lines = [
    "// CodeGlyph Studio v3.0 — Rust + WGPU + Rayon Zero-Copy Engine",
    "use rayon::prelude::*;",
    "use std::f32::consts::{PI, TAU};",
    "",
    "pub const GOLDEN_ANGLE: f32 = 2.3999632;",
    "pub const BRAILLE_BASE: u32 = 0x2800;",
    "pub const GRID_COLS: usize = 200;",
    "",
    "#[derive(Clone, Copy, Debug)]",
    "pub struct Vec3 { pub x: f32, pub y: f32, pub z: f32 }",
    "",
    "impl Vec3 {",
    "    #[inline] pub fn rotate_y(self, rad: f32) -> Self {",
    "        let (s, c) = rad.sin_cos();",
    "        Self { x: self.x * c + self.z * s, y: self.y, z: -self.x * s + self.z * c }",
    "    }",
    "}",
  ];
  const fns = [
    ["extract_depth_field", "Parallel bilateral depth estimator"],
    ["grow_stems", "Bezier stem extrusion over rayon iterators"],
    ["generate_leaves", "Procedural foliage venation pass"],
    ["create_rose_bud", "Vogel phyllotaxis golden spiral generator"],
    ["animate_bloom", "3D parallax orbit & Z-buffer depth sort"],
    ["encode_octant_cell", "Dual-color FG+BG octant quantization"],
    ["composite_postfx", "Multi-pass bloom, chromatic split & CRT scanlines"],
  ];
  fns.forEach(([fn, desc], i) => {
    const idx = i + 1;
    lines.push(
      "",
      `// --- MODULE 0${idx} :: ${desc} ---`,
      `pub fn ${fn}(cells: &mut [(Vec3, [u8; 3], f32)], t: f32) -> usize {`,
      `    let stage = smoothstep(${(idx * 0.11).toFixed(2)}, ${Math.min(0.98, idx * 0.11 + 0.33).toFixed(2)}, t);`,
      "    let orbit = (t * TAU).sin() * 0.096;",
      "    cells.par_iter_mut().enumerate().map(|(i, (pos, rgb, lum))| {",
      "        let rot = pos.rotate_y(orbit);",
      "        let theta = (i as f32) * GOLDEN_ANGLE + stage * 0.42;",
      "        let shimmer = 1.0 + 0.08 * (t * TAU * 3.0 + rot.z * PI).sin();",
      "        let boost = (*lum * stage * shimmer).clamp(0.0, 1.3);",
      "        rgb[0] = ((rgb[0] as f32) * boost).min(255.0) as u8;",
      "        rgb[1] = ((rgb[1] as f32) * boost).min(255.0) as u8;",
      "        rgb[2] = ((rgb[2] as f32) * boost).min(255.0) as u8;",
      "        *pos = Vec3 { x: rot.x + theta.cos() * 0.002, y: rot.y, z: rot.z };",
      "        usize::from(*lum > 0.05 && stage > 0.01)",
      "    }).sum()",
      "}",
      `pub fn telemetry_${fn}(active: usize, total: usize) -> f32 {`,
      "    (active as f32) / (total.max(1) as f32)",
      "}"
    );
  });
  return lines;
}

function buildGlslScript() {
  const lines = [
    "// CodeGlyph Studio v3.0 — GLSL ES 3.00 / WGSL Fragment Shader",
    "#version 300 es",
    "precision highp float;",
    "",
    "uniform sampler2D u_source;",
    "uniform sampler2D u_depth;",
    "uniform sampler2D u_glyphAtlas;",
    "uniform vec2  u_resolution;",
    "uniform vec2  u_gridSize;",
    "uniform float u_time;",
    "uniform float u_edgeContrast;",
    "uniform float u_bloomGain;",
    "uniform bool  u_crtScanlines;",
    "in  vec2 v_uv;",
    "out vec4 fragColor;",
    "",
    "const float GOLDEN_ANGLE = 2.39996323;",
    "const float TAU          = 6.28318530;",
    "float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }",
  ];
  const passes = [
    ["sampleDepthField", "Monocular depth & bilateral smooth"],
    ["computeSobelEdge", "3x3 Sobel edge magnitude & gradient angle"],
    ["growStemsPass", "Bezier stem extrusion & wind sway"],
    ["generateLeavesPass", "Botanical leaf venation boost"],
    ["phyllotaxisBloom", "Vogel golden-angle spiral rose unfurl"],
    ["shapeMatchAtlas", "2x4 structural glyph atlas sampler"],
    ["resolvePostFX", "Dual bloom, chromatic aberration & CRT scanlines"],
  ];
  passes.forEach(([fn, desc], i) => {
    const idx = i + 1;
    lines.push(
      "",
      `// === PASS 0${idx} :: ${desc} ===`,
      `vec4 ${fn}(vec2 uv, float t) {`,
      "    vec2 cellIdx  = floor(uv * u_gridSize);",
      "    vec2 cellUv   = fract(uv * u_gridSize);",
      "    vec2 sampleUv = (cellIdx + 0.5) / u_gridSize;",
      "    float z       = texture(u_depth, sampleUv).r;",
      "    vec2 orbitUv  = sampleUv + vec2((z - 0.5) * sin(t * TAU) * 0.018, 0.0);",
      "    vec3 rgb      = texture(u_source, orbitUv).rgb;",
      `    float stage   = smoothstep(${(idx * 0.11).toFixed(2)}, ${Math.min(0.98, idx * 0.11 + 0.34).toFixed(2)}, t);`,
      "    float l       = clamp(luma(rgb) * (1.0 + u_edgeContrast * 0.35), 0.0, 1.0);",
      "    float gId     = floor(l * stage * 63.0);",
      "    float mask    = texture(u_glyphAtlas, vec2((gId + cellUv.x) / 64.0, cellUv.y)).r;",
      "    vec3 glow     = rgb * (1.0 + u_bloomGain * smoothstep(0.42, 1.0, l));",
      "    if (u_crtScanlines) glow *= 0.88 + 0.12 * sin(uv.y * u_resolution.y * 3.14159);",
      "    return vec4(glow * mask * stage, 1.0);",
      "}"
    );
  });
  lines.push("", "void main() {", "    fragColor = resolvePostFX(v_uv, fract(u_time));", "}");
  return lines;
}

function buildTsScript() {
  const lines = [
    "// CodeGlyph Studio v3.0 — TypeScript / WebGPU Compute Pipeline",
    "export interface GlyphCell {",
    "  r: number; c: number; lum: number; depth: number; edgeAng: number;",
    "  rgb: [number, number, number]; subBlock: Float32Array;",
    "}",
    "",
    "const GOLDEN_ANGLE = (137.507764 * Math.PI) / 180;",
    "const BRAILLE_BASE = 0x2800;",
    "",
    "export function smoothstep(e0: number, e1: number, x: number): number {",
    "  const t = Math.max(0, Math.min(1, (x - e0) / Math.max(1e-6, e1 - e0)));",
    "  return t * t * (3 - 2 * t);",
    "}",
  ];
  const stages = [
    ["extractDepthField", "Compute normalized depth buffer"],
    ["growStems", "Extrude Bezier stems with wind harmonics"],
    ["generateLeaves", "Scatter veined foliage glyphs"],
    ["createRoseBud", "Vogel phyllotaxis petal spiral"],
    ["animateBloom", "3D parallax camera orbit & depth sort"],
    ["decryptBitFlip", "High-speed cipher decryption lock-in"],
    ["compositePostFX", "Bloom glow, chromatic RGB split & CRT pass"],
  ];
  stages.forEach(([fn, desc], i) => {
    const idx = i + 1;
    lines.push(
      "",
      `// --- PIPELINE STAGE 0${idx} :: ${desc} ---`,
      `export async function ${fn}(cells: GlyphCell[], t: number, orbitDeg = 5.5): Promise<number> {`,
      `  const stage = smoothstep(${(idx * 0.11).toFixed(2)}, ${Math.min(0.98, idx * 0.11 + 0.34).toFixed(2)}, t);`,
      "  const orbitSin = Math.sin(t * Math.PI * 2) * ((orbitDeg * Math.PI) / 180);",
      "  let active = 0;",
      "  for (let i = 0; i < cells.length; i++) {",
      "    const cell = cells[i];",
      "    const theta = (i % 144) * GOLDEN_ANGLE + stage * 0.42;",
      "    const shimmer = 1 + 0.08 * Math.sin(t * Math.PI * 6 + cell.depth * 6.5);",
      "    const px = cell.c + (cell.depth - 0.5) * orbitSin * 38 + Math.cos(theta) * 0.02;",
      "    if (cell.lum * stage * shimmer > 0.05 && px >= 0) active++;",
      "  }",
      "  return active;",
      "}"
    );
  });
  return lines;
}

function buildAsmScript() {
  const lines = [
    "; CodeGlyph Studio v3.0 — x86-64 AVX-512 Disassembly / SIMD Kernel",
    "section .rodata",
    "    GOLDEN_ANGLE:  dd 0x4019999A          ; 2.3999632 rad (137.508 deg)",
    "    LUMA_COEFFS:   dd 0.299, 0.587, 0.114, 0.0",
    "    BRAILLE_BASE:  dq 0x0000000000002800",
    "",
    "section .text",
    "    global _render_master_glyph_frame",
  ];
  const procs = [
    ["_extract_depth_field", 0x00401000],
    ["_grow_stems_simd", 0x00401240],
    ["_generate_leaves_avx", 0x00401480],
    ["_create_rose_bud_vogel", 0x004016c0],
    ["_animate_bloom_orbit", 0x00401900],
    ["_decrypt_bitflip_lock", 0x00401b40],
    ["_composite_bloom_crt", 0x00401d80],
  ];
  procs.forEach(([proc, addr]) => {
    const hex = (off) => "0x" + (addr + off).toString(16).toUpperCase().padStart(8, "0");
    lines.push(
      "",
      `${proc}:`,
      `  ${hex(0x00)}  push    rbp`,
      `  ${hex(0x04)}  mov     rbp, rsp`,
      `  ${hex(0x08)}  vmovaps zmm0, [rdi + rcx*4]     ; load 16x cell luma`,
      `  ${hex(0x10)}  vmovaps zmm1, [rsi + rcx*4]     ; load 16x depth Z`,
      `  ${hex(0x18)}  vbroadcastss zmm2, xmm0         ; broadcast timeline t`,
      `  ${hex(0x20)}  vfmadd231ps zmm0, zmm1, zmm2    ; FMA depth parallax`,
      `  ${hex(0x28)}  vcmpps  k1, zmm0, zmm3, 0x0E    ; threshold > 0.05`,
      `  ${hex(0x30)}  vpmovm2d zmm4, k1               ; bitmask to 2x4 Braille`,
      `  ${hex(0x38)}  vorpd   zmm4, zmm4, [rel BRAILLE_BASE]`,
      `  ${hex(0x40)}  vmovdqa32 [rdx + rcx*4], zmm4   ; store glyph buffer`,
      `  ${hex(0x48)}  add     rcx, 16`,
      `  ${hex(0x4c)}  cmp     rcx, r8`,
      `  ${hex(0x50)}  jl      ${proc}+0x08`,
      `  ${hex(0x54)}  pop     rbp`,
      `  ${hex(0x58)}  ret`
    );
  });
  return lines;
}

export const SCRIPTS_BY_LANG = {
  Python: buildPythonScript(),
  "C++20 / CUDA": buildCppCudaScript(),
  "Rust (WGPU)": buildRustScript(),
  "GLSL Shader": buildGlslScript(),
  TypeScript: buildTsScript(),
  "x86-64 Assembly": buildAsmScript(),
};

export const STAGE_DEFS = [
  { id: 0, label: "1. Grow Stems", fnName: "grow_stems()", pillColor: "#10B981" },
  { id: 1, label: "2. Generate Leaves", fnName: "generate_leaves()", pillColor: "#38BDF8" },
  { id: 2, label: "3. Create Rosebuds", fnName: "create_rose_bud()", pillColor: "#F43F5E" },
  { id: 3, label: "4. Animate Bloom", fnName: "animate_bloom()", pillColor: "#EC4899" },
  { id: 4, label: "5. Assemble & PostFX", fnName: "composite_postfx()", pillColor: "#F59E0B" },
];

export const STAGE_FN_BY_LANG = {
  Python: ["grow_stems()", "generate_leaves()", "create_rose_bud()", "animate_bloom()", "composite_postfx()"],
  "C++20 / CUDA": ["grow_stems_kernel<<<>>>", "generate_leaves_kernel<<<>>>", "create_rose_bud_kernel<<<>>>", "animate_bloom_kernel<<<>>>", "postfx_bloom_crt_kernel<<<>>>"],
  "Rust (WGPU)": ["grow_stems()", "generate_leaves()", "create_rose_bud()", "animate_bloom()", "composite_postfx()"],
  "GLSL Shader": ["growStemsPass()", "generateLeavesPass()", "phyllotaxisBloom()", "shapeMatchAtlas()", "resolvePostFX()"],
  TypeScript: ["growStems()", "generateLeaves()", "createRoseBud()", "animateBloom()", "compositePostFX()"],
  "x86-64 Assembly": ["_grow_stems_simd", "_generate_leaves_avx", "_create_rose_bud_vogel", "_animate_bloom_orbit", "_composite_bloom_crt"],
};

export function getScrollingCodeWindow(language, progress, visibleLines = 8) {
  const script = SCRIPTS_BY_LANG[language] || SCRIPTS_BY_LANG.Python;
  const total = script.length;
  const activeIdx = Math.min(total - 1, Math.max(0, Math.floor(progress * (total - 1))));
  const half = Math.floor(visibleLines / 2);
  const start = Math.max(0, Math.min(total - visibleLines, activeIdx - half));
  const end = Math.min(total, start + visibleLines);

  const lines = [];
  for (let i = start; i < end; i++) {
    lines.push({ num: i + 1, code: script[i], isActive: i === activeIdx });
  }
  return { lines, activeLineNum: activeIdx + 1, totalLines: total };
}

export function tokenizeCodeLine(line, language = "Python") {
  if (!line) return [{ text: " ", type: "plain" }];
  const meta = LANGUAGE_META[language] || LANGUAGE_META.Python;
  const trimmed = line.trim();
  if (trimmed.startsWith("#") || trimmed.startsWith("//") || trimmed.startsWith(";")) {
    return [{ text: line, type: "comment" }];
  }
  const tokens = [];
  const regex = /('[^']*'|"[^"]*"|\b0x[0-9a-fA-F]+[uU]?\b|\b\d+(?:\.\d+)?[fFuU]?\b|\b[A-Za-z_][A-Za-z0-9_]*\b)/g;
  let lastIndex = 0;
  let match;
  while ((match = regex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ text: line.slice(lastIndex, match.index), type: "plain" });
    }
    const val = match[0];
    if (val.startsWith("'") || val.startsWith('"')) {
      tokens.push({ text: val, type: "string" });
    } else if (/^(\d|0x)/.test(val)) {
      tokens.push({ text: val, type: "number" });
    } else if (meta.keywords.has(val)) {
      tokens.push({ text: val, type: "keyword" });
    } else if (line[regex.lastIndex] === "(") {
      tokens.push({ text: val, type: "func" });
    } else {
      tokens.push({ text: val, type: "ident" });
    }
    lastIndex = regex.lastIndex;
  }
  if (lastIndex < line.length) {
    tokens.push({ text: line.slice(lastIndex), type: "plain" });
  }
  return tokens;
}
