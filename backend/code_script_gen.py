"""
Multi-language 260+ line procedural script generator for CodeGlyph Studio v3.0.
Supports: Python, C++20 / CUDA, Rust (WGPU), GLSL Shader, TypeScript (WebGPU), x86-64 Assembly.
"""
from typing import Dict, List, Tuple


def _build_python_script() -> List[str]:
    lines = [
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
        "    def lerp(self, o: 'Vec3', t: float) -> 'Vec3':",
        "        return Vec3(self.x + (o.x - self.x) * t, self.y + (o.y - self.y) * t, self.z + (o.z - self.z) * t)",
        "",
        "def smoothstep(e0: float, e1: float, x: float) -> float:",
        "    t = max(0.0, min(1.0, (x - e0) / max(1e-6, e1 - e0)))",
        "    return t * t * (3.0 - 2.0 * t)",
        "",
        "def extract_depth_field(rgb: np.ndarray) -> np.ndarray:",
        "    est = DepthAnythingV2Estimator(backbone='vit-small', fp16=True)",
        "    raw = est.infer(rgb)",
        "    flt = BilateralFilter(sigma_color=0.12, sigma_space=4.5).apply(raw)",
        "    return np.power((flt - flt.min()) / max(1e-5, flt.ptp()), 0.88)",
        "",
        "def shape_aware_glyph_match(sub_block: np.ndarray, edge_ang: float) -> str:",
        "    # Structural 2x4 quadrant fitting (ASCII-FX style)",
        "    left  = sub_block[:, 0].mean(); right = sub_block[:, 1].mean()",
        "    top   = sub_block[:2, :].mean(); bot  = sub_block[2:, :].mean()",
        "    diag1 = (sub_block[0,0] + sub_block[3,1]) - (sub_block[0,1] + sub_block[3,0])",
        "    if abs(diag1) > 0.35: return '\\' if diag1 > 0 else '/'",
        "    if abs(left - right) > 0.32: return '|'",
        "    if abs(top - bot) > 0.32: return '─' if top > bot else '_'",
        "    return '@#*+=-:.'[min(7, int((1.0 - sub_block.mean()) * 7.99))]",
    ]
    # Add rich procedural stages to reach ~260 lines
    stages = [
        ("grow_stems", "Bezier stem extrusion & wind harmonics"),
        ("generate_leaves", "Botanical venation & unfurling foliage"),
        ("create_rose_bud", "Vogel phyllotaxis golden-angle spiral (137.508 deg)"),
        ("animate_bloom", "3D parallax camera orbit & petal iridescence"),
        ("decrypt_bitflip", "Cipher bit-flip convergence & matrix lock-in"),
        ("encode_octants", "2x4 fitted FG+BG dual-color octant quantization"),
        ("composite_postfx", "Multi-pass bloom, chromatic RGB split & CRT scanlines"),
    ]
    for idx, (fn, desc) in enumerate(stages, start=1):
        lines.extend([
            "",
            f"# --- STAGE {idx:02d} :: {desc.upper()} ---",
            f"def {fn}(state: dict, t: float, gain: float = 1.0) -> dict:",
            f"    phase = smoothstep({idx * 0.11:.2f}, {min(0.98, idx * 0.11 + 0.32):.2f}, t)",
            f"    omega = math.sin(t * math.tau * {1.0 + idx * 0.35:.2f}) * 0.045 * gain",
            "    acc = []",
            f"    for n in range(1, {48 + idx * 16}):",
            "        ratio = n / 144.0",
            "        theta = n * GOLDEN_ANGLE + phase * 0.42",
            "        rad   = 0.014 * math.sqrt(n) * (0.35 + 0.65 * phase)",
            "        px    = math.cos(theta) * rad + omega",
            "        py    = math.sin(theta) * rad * 0.92",
            "        pz    = math.pow(ratio, 1.35) * 0.14 * (1.0 - 0.5 * phase)",
            "        lum   = min(1.0, (0.25 + 0.75 * ratio) * phase)",
            "        acc.append((Vec3(px, py, pz), theta, lum))",
            f"    state['{fn}'] = acc",
            "    return state",
            f"def verify_{fn}_buffer(buf: list) -> float:",
            "    if not buf: return 0.0",
            "    return round(sum(x[2] for x in buf) / len(buf), 5)",
            "",
            f"def splat_{fn}_glyphs(canvas: np.ndarray, nodes: list, mode: str) -> int:",
            "    written = 0",
            "    for pt, ang, lum in nodes:",
            "        if lum > 0.06:",
            "            written += 1",
            "    return written",
        ])
    lines.extend([
        "",
        "if __name__ == '__main__':",
        "    render_master_sequence('assets/bouquet.jpg', out='exports/codeglyph_v3.mp4')",
    ])
    return lines


def _build_cpp_cuda_script() -> List[str]:
    lines = [
        "// CodeGlyph Studio v3.0 — C++20 / CUDA 12.6 GPU Glyph Kernel",
        "#include <cuda_runtime.h>",
        "#include <cmath>",
        "#include <cstdint>",
        "#include <vector>",
        "",
        "constexpr float GOLDEN_ANGLE = 2.39996322972865332f;",
        "constexpr uint32_t BRAILLE_BASE = 0x2800u;",
        "constexpr int GRID_COLS = 200;",
        "constexpr int TARGET_FPS = 60;",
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
    ]
    kernels = [
        ("extract_depth_kernel", "Bilateral depth field normalization"),
        ("grow_stems_kernel", "Cubic Bezier stem spline extrusion"),
        ("generate_leaves_kernel", "Foliage venation & unfurl pass"),
        ("create_rose_bud_kernel", "Vogel phyllotaxis golden-angle spiral"),
        ("animate_bloom_kernel", "3D camera orbit & perspective projection"),
        ("shape_match_glyph_kernel", "2x4 structural quadrant glyph matcher"),
        ("postfx_bloom_crt_kernel", "Dual-radius Gaussian bloom + RGB chromatic split"),
    ]
    for idx, (kn, desc) in enumerate(kernels, start=1):
        lines.extend([
            "",
            f"// === KERNEL {idx:02d} :: {desc} ===",
            f"__global__ void {kn}(const uchar4* __restrict__ src, uchar4* __restrict__ dst,",
            "                        const float* __restrict__ depth, int W, int H, float t) {",
            "    const int x = blockIdx.x * blockDim.x + threadIdx.x;",
            "    const int y = blockIdx.y * blockDim.y + threadIdx.y;",
            "    if (x >= W || y >= H) return;",
            "    const int id = y * W + x;",
            f"    const float stage = smoothstep({idx * 0.11:.2f}f, {min(0.98, idx * 0.11 + 0.34):.2f}f, t);",
            "    const uchar4 px = src[id];",
            "    const float z   = depth[id];",
            "    const float lum = (0.299f * px.x + 0.587f * px.y + 0.114f * px.z) / 255.0f;",
            "    const float theta = static_cast<float>(id % 144) * GOLDEN_ANGLE + stage * 0.45f;",
            "    const float shimmer = 1.0f + 0.08f * sinf(t * 18.8495f + z * 6.2831f);",
            "    const float gain = fminf(1.35f, (0.35f + 0.85f * lum) * stage * shimmer);",
            "    dst[id] = make_uchar4(",
            "        static_cast<uint8_t>(fminf(255.0f, px.x * gain)),",
            "        static_cast<uint8_t>(fminf(255.0f, px.y * gain)),",
            "        static_cast<uint8_t>(fminf(255.0f, px.z * gain)),",
            "        255u",
            "    );",
            "}",
            f"void dispatch_{kn}(dim3 grid, dim3 block, cudaStream_t stream, float t) {{",
            f"    // Launch async CUDA stream for {kn}",
            "    (void)grid; (void)block; (void)stream; (void)t;",
            "}",
        ])
    return lines


def _build_rust_script() -> List[str]:
    lines = [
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
        "",
        "#[inline] pub fn smoothstep(e0: f32, e1: f32, x: f32) -> f32 {",
        "    let t = ((x - e0) / (e1 - e0).max(1e-6)).clamp(0.0, 1.0);",
        "    t * t * (3.0 - 2.0 * t)",
        "}",
    ]
    fns = [
        ("extract_depth_field", "Parallel bilateral depth estimator"),
        ("grow_stems", "Bezier stem extrusion over rayon iterators"),
        ("generate_leaves", "Procedural foliage venation pass"),
        ("create_rose_bud", "Vogel phyllotaxis golden spiral generator"),
        ("animate_bloom", "3D parallax orbit & Z-buffer depth sort"),
        ("encode_octant_cell", "Dual-color FG+BG octant quantization"),
        ("composite_postfx", "Multi-pass bloom, chromatic split & CRT scanlines"),
    ]
    for idx, (fn, desc) in enumerate(fns, start=1):
        lines.extend([
            "",
            f"// --- MODULE {idx:02d} :: {desc} ---",
            f"pub fn {fn}(cells: &mut [(Vec3, [u8; 3], f32)], t: f32) -> usize {{",
            f"    let stage = smoothstep({idx * 0.11:.2f}, {min(0.98, idx * 0.11 + 0.33):.2f}, t);",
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
            f"pub fn telemetry_{fn}(active: usize, total: usize) -> f32 {{",
            "    (active as f32) / (total.max(1) as f32)",
            "}",
        ])
    return lines


def _build_glsl_script() -> List[str]:
    lines = [
        "// CodeGlyph Studio v3.0 — GLSL ES 3.00 / WGSL Compute & Fragment Shader",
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
        "uniform float u_chromaticSplit;",
        "uniform bool  u_crtScanlines;",
        "in  vec2 v_uv;",
        "out vec4 fragColor;",
        "",
        "const float GOLDEN_ANGLE = 2.39996323;",
        "const float TAU          = 6.28318530;",
        "",
        "float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }",
    ]
    passes = [
        ("sampleDepthField", "Monocular depth & bilateral smooth"),
        ("computeSobelEdge", "3x3 Sobel edge magnitude & gradient angle"),
        ("growStemsPass", "Bezier stem extrusion & wind sway"),
        ("generateLeavesPass", "Botanical leaf venation boost"),
        ("phyllotaxisBloom", "Vogel golden-angle spiral rose unfurl"),
        ("shapeMatchAtlas", "2x4 structural glyph atlas sampler"),
        ("resolvePostFX", "Dual bloom, chromatic aberration & CRT scanlines"),
    ]
    for idx, (fn, desc) in enumerate(passes, start=1):
        lines.extend([
            "",
            f"// === PASS {idx:02d} :: {desc} ===",
            f"vec4 {fn}(vec2 uv, float t) {{",
            "    vec2 cellIdx  = floor(uv * u_gridSize);",
            "    vec2 cellUv   = fract(uv * u_gridSize);",
            "    vec2 sampleUv = (cellIdx + 0.5) / u_gridSize;",
            "    float z       = texture(u_depth, sampleUv).r;",
            "    vec2 orbitUv  = sampleUv + vec2((z - 0.5) * sin(t * TAU) * 0.018, 0.0);",
            "    vec3 rgb      = texture(u_source, orbitUv).rgb;",
            f"    float stage   = smoothstep({idx * 0.11:.2f}, {min(0.98, idx * 0.11 + 0.34):.2f}, t);",
            "    float l       = clamp(luma(rgb) * (1.0 + u_edgeContrast * 0.35), 0.0, 1.0);",
            "    float gId     = floor(l * stage * 63.0);",
            "    float mask    = texture(u_glyphAtlas, vec2((gId + cellUv.x) / 64.0, cellUv.y)).r;",
            "    vec3 glow     = rgb * (1.0 + u_bloomGain * smoothstep(0.42, 1.0, l));",
            "    if (u_crtScanlines) glow *= 0.88 + 0.12 * sin(uv.y * u_resolution.y * 3.14159);",
            "    return vec4(glow * mask * stage, 1.0);",
            "}",
        ])
    lines.extend([
        "",
        "void main() {",
        "    fragColor = resolvePostFX(v_uv, fract(u_time));",
        "}",
    ])
    return lines


def _build_ts_script() -> List[str]:
    lines = [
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
    ]
    stages = [
        ("extractDepthField", "Compute normalized depth buffer"),
        ("growStems", "Extrude Bezier stems with wind harmonics"),
        ("generateLeaves", "Scatter veined foliage glyphs"),
        ("createRoseBud", "Vogel phyllotaxis petal spiral"),
        ("animateBloom", "3D parallax camera orbit & depth sort"),
        ("decryptBitFlip", "High-speed cipher decryption lock-in"),
        ("compositePostFX", "Bloom glow, chromatic RGB split & CRT pass"),
    ]
    for idx, (fn, desc) in enumerate(stages, start=1):
        lines.extend([
            "",
            f"// --- PIPELINE STAGE {idx:02d} :: {desc} ---",
            f"export async function {fn}(cells: GlyphCell[], t: number, orbitDeg = 5.5): Promise<number> {{",
            f"  const stage = smoothstep({idx * 0.11:.2f}, {min(0.98, idx * 0.11 + 0.34):.2f}, t);",
            "  const orbitSin = Math.sin(t * Math.PI * 2) * ((orbitDeg * Math.PI) / 180);",
            "  let active = 0;",
            "  for (let i = 0; i < cells.length; i++) {",
            "    const cell = cells[i];",
            "    const theta = (i % 144) * GOLDEN_ANGLE + stage * 0.42;",
            "    const shimmer = 1 + 0.08 * Math.sin(t * Math.PI * 6 + cell.depth * 6.5);",
            "    const px = cell.c + (cell.depth - 0.5) * orbitSin * 38 + Math.cos(theta) * 0.02;",
            "    if (cell.lum * stage * shimmer > 0.05 && px >= 0) {",
            "      active++;",
            "    }",
            "  }",
            "  return active;",
            "}",
        ])
    return lines


def _build_asm_script() -> List[str]:
    lines = [
        "; CodeGlyph Studio v3.0 — x86-64 AVX-512 Disassembly / SIMD Kernel",
        "section .rodata",
        "    GOLDEN_ANGLE:  dd 0x4019999A          ; 2.3999632 rad (137.508 deg)",
        "    LUMA_COEFFS:   dd 0.299, 0.587, 0.114, 0.0",
        "    BRAILLE_BASE:  dq 0x0000000000002800",
        "",
        "section .text",
        "    global _render_master_glyph_frame",
    ]
    procs = [
        ("_extract_depth_field", "0x00401000"),
        ("_grow_stems_simd", "0x00401240"),
        ("_generate_leaves_avx", "0x00401480"),
        ("_create_rose_bud_vogel", "0x004016C0"),
        ("_animate_bloom_orbit", "0x00401900"),
        ("_decrypt_bitflip_lock", "0x00401B40"),
        ("_composite_bloom_crt", "0x00401D80"),
    ]
    for idx, (proc, base_addr) in enumerate(procs, start=1):
        addr = int(base_addr, 16)
        lines.extend([
            "",
            f"{proc}:",
            f"  0x{addr+0x00:08X}  push    rbp",
            f"  0x{addr+0x04:08X}  mov     rbp, rsp",
            f"  0x{addr+0x08:08X}  vmovaps zmm0, [rdi + rcx*4]     ; load 16x cell luma",
            f"  0x{addr+0x10:08X}  vmovaps zmm1, [rsi + rcx*4]     ; load 16x depth Z",
            f"  0x{addr+0x18:08X}  vbroadcastss zmm2, xmm0         ; broadcast timeline t",
            f"  0x{addr+0x20:08X}  vfmadd231ps zmm0, zmm1, zmm2    ; FMA depth parallax",
            f"  0x{addr+0x28:08X}  vcmpps  k1, zmm0, zmm3, 0x0E    ; threshold > 0.05",
            f"  0x{addr+0x30:08X}  vpmovm2d zmm4, k1               ; bitmask to 2x4 Braille",
            f"  0x{addr+0x38:08X}  vorpd   zmm4, zmm4, [rel BRAILLE_BASE]",
            f"  0x{addr+0x40:08X}  vmovdqa32 [rdx + rcx*4], zmm4   ; store glyph buffer",
            f"  0x{addr+0x48:08X}  add     rcx, 16",
            f"  0x{addr+0x4C:08X}  cmp     rcx, r8",
            f"  0x{addr+0x50:08X}  jl      {proc}+0x08",
            f"  0x{addr+0x54:08X}  pop     rbp",
            f"  0x{addr+0x58:08X}  ret",
        ])
    return lines


SCRIPTS_BY_LANG: Dict[str, List[str]] = {
    "Python": _build_python_script(),
    "C++20 / CUDA": _build_cpp_cuda_script(),
    "Rust (WGPU)": _build_rust_script(),
    "GLSL Shader": _build_glsl_script(),
    "TypeScript": _build_ts_script(),
    "x86-64 Assembly": _build_asm_script(),
}

STAGE_NAMES_BY_LANG: Dict[str, List[str]] = {
    "Python": ["extract_depth_field()", "grow_stems()", "generate_leaves()", "create_rose_bud()", "animate_bloom()", "encode_octants()", "composite_postfx()"],
    "C++20 / CUDA": ["extract_depth_kernel<<<>>>", "grow_stems_kernel<<<>>>", "generate_leaves_kernel<<<>>>", "create_rose_bud_kernel<<<>>>", "animate_bloom_kernel<<<>>>", "shape_match_glyph_kernel<<<>>>", "postfx_bloom_crt_kernel<<<>>>"],
    "Rust (WGPU)": ["extract_depth_field()", "grow_stems()", "generate_leaves()", "create_rose_bud()", "animate_bloom()", "encode_octant_cell()", "composite_postfx()"],
    "GLSL Shader": ["sampleDepthField()", "computeSobelEdge()", "growStemsPass()", "generateLeavesPass()", "phyllotaxisBloom()", "shapeMatchAtlas()", "resolvePostFX()"],
    "TypeScript": ["extractDepthField()", "growStems()", "generateLeaves()", "createRoseBud()", "animateBloom()", "decryptBitFlip()", "compositePostFX()"],
    "x86-64 Assembly": ["_extract_depth_field", "_grow_stems_simd", "_generate_leaves_avx", "_create_rose_bud_vogel", "_animate_bloom_orbit", "_decrypt_bitflip_lock", "_composite_bloom_crt"],
}


def get_windowed_code(language: str, progress: float, visible_lines: int = 8) -> Tuple[str, List[Tuple[int, str, bool]], int]:
    script = SCRIPTS_BY_LANG.get(language, SCRIPTS_BY_LANG["Python"])
    stages = STAGE_NAMES_BY_LANG.get(language, STAGE_NAMES_BY_LANG["Python"])
    total = len(script)
    stage_idx = min(len(stages) - 1, int(progress * len(stages)))
    active_idx = min(total - 1, max(0, int(progress * (total - 1))))

    half = visible_lines // 2
    start = max(0, min(total - visible_lines, active_idx - half))
    end = min(total, start + visible_lines)

    window = [(i + 1, script[i], i == active_idx) for i in range(start, end)]
    return stages[stage_idx], window, total
