import math
import os
import shutil
import subprocess
from dataclasses import dataclass
from io import BytesIO
from typing import Callable, Dict, Optional, Tuple

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

from code_script_gen import get_windowed_code

BRAILLE_BITS = (
    (0, 0, 0x01), (0, 1, 0x02), (0, 2, 0x04), (0, 3, 0x40),
    (1, 0, 0x08), (1, 1, 0x10), (1, 2, 0x20), (1, 3, 0x80),
)

KATAKANA_RAMP = " ･ｦｧｨｩｪｫｬｭｮｯｰｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ0123456789"
MATH_RAMP     = " ·−±≈≠÷×∑∫∂√∞πλΔΩ"
CLASSIC_RAMP  = " .:-=+*#%@░▒▓█"

SYNTAX_TOKENS_BY_LANG = {
    "Python": "def_return_import_np_vec3_smoothstep_0xFF_for_in_range_lambda_self_yield_async_await_",
    "C++20 / CUDA": "__global___void_float3_uint8_t_constexpr_cudaStream_t_inline_0x2800_blockIdx_threadIdx_",
    "Rust (WGPU)": "pub_fn_impl_Vec3_par_iter_mut_match_Some_None_Result_f32_usize_clamp_const_unsafe_",
    "GLSL Shader": "uniform_sampler2D_vec4_fragColor_smoothstep_dot_texture_layout_precision_highp_out_",
    "TypeScript": "export_async_function_interface_Float32Array_Promise_const_return_GPUDevice_await_",
    "x86-64 Assembly": "mov_vfmadd231ps_zmm0_rax_rcx_0x00401A80_push_rbp_vcmpps_vorpd_ret_jmp_cmp_lea_xmm1_",
}

_DEPTH_PIPELINE = None


def check_ai_depth_available() -> bool:
    try:
        import torch  # noqa: F401
        import transformers  # noqa: F401
        return True
    except Exception:
        return False


def estimate_depth_map(rgb_arr: np.ndarray, use_ai: bool = True) -> Tuple[np.ndarray, str]:
    global _DEPTH_PIPELINE
    h, w = rgb_arr.shape[:2]

    if use_ai and check_ai_depth_available():
        try:
            if _DEPTH_PIPELINE is None:
                from transformers import pipeline
                import torch
                device = 0 if torch.cuda.is_available() else -1
                _DEPTH_PIPELINE = pipeline(
                    task="depth-estimation",
                    model="depth-anything/Depth-Anything-V2-Small-hf",
                    device=device,
                )
            pred = _DEPTH_PIPELINE(Image.fromarray(rgb_arr))["depth"]
            d = np.array(pred.resize((w, h), Image.Resampling.BILINEAR), dtype=np.float32)
            d = (d - d.min()) / max(1e-5, float(d.max() - d.min()))
            return d, "Depth Anything V2"
        except Exception:
            pass

    gray = cv2.cvtColor(rgb_arr, cv2.COLOR_RGB2GRAY).astype(np.float32) / 255.0
    lap = np.abs(cv2.Laplacian(gray, cv2.CV_32F, ksize=3))
    focus = cv2.GaussianBlur(lap, (21, 21), 0)
    if focus.max() > 0:
        focus /= focus.max()

    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    rx = (xx - w * 0.5) / max(1.0, w * 0.5)
    ry = (yy - h * 0.48) / max(1.0, h * 0.5)
    radial = np.clip(1.0 - np.hypot(rx, ry) * 0.72, 0.0, 1.0)
    depth = cv2.GaussianBlur(np.clip(0.45 * gray + 0.35 * focus + 0.20 * radial, 0.0, 1.0), (9, 9), 0)
    return depth, "Fast Multi-Cue Depth"


@dataclass
class RenderConfig:
    grid_density: int = 175
    charset: str = "2x4 Sub-Pixel Braille (Ultra HD)"
    color_mapping: str = "Full RGB Glow"
    animation_method: str = "Phyllotaxis Bloom & Growth"
    easing: str = "Smooth Step"
    edge_contrast: float = 0.62
    noise_filter: bool = False
    code_file: str = "episodes/bouquet.py"
    code_language: str = "Python"
    highlight_color: str = "#E11D48"
    code_font_size: int = 11
    sync_mode: str = "Auto-Scroll 260+ Lines"
    resolution: str = "1920x1080"
    fps: int = 30
    duration_sec: float = 8.0
    parallax_orbit: float = 5.5
    bloom_intensity: float = 0.42
    crt_scanlines: bool = False
    chromatic_split: bool = False
    enabled_layers: Tuple[bool, bool, bool, bool, bool] = (True, True, True, True, True)


def apply_easing(t: float, mode: str) -> float:
    t = max(0.0, min(1.0, t))
    if mode == "Smooth Step":
        return t * t * (3.0 - 2.0 * t)
    if mode == "Ease Out Expo":
        return 1.0 if t >= 1.0 else 1.0 - math.pow(2.0, -10.0 * t)
    if mode == "Ease In Out":
        return 2.0 * t * t if t < 0.5 else 1.0 - math.pow(-2.0 * t + 2.0, 2) / 2.0
    return t


def load_mono_font(size: int) -> ImageFont.FreeTypeFont:
    candidates = [
        "JetBrainsMono-Regular.ttf",
        "C:/Windows/Fonts/seguisym.ttf",
        "C:/Windows/Fonts/consola.ttf",
        "C:/Windows/Fonts/msgothic.ttc",
        "/System/Library/Fonts/Menlo.ttc",
        "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationMono-Regular.ttf",
    ]
    for path in candidates:
        if os.path.exists(path):
            try:
                return ImageFont.truetype(path, size=size)
            except Exception:
                continue
    return ImageFont.load_default()


def analyze_image_layers(image_bytes: bytes) -> Dict:
    arr = np.frombuffer(image_bytes, np.uint8)
    bgr = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    if bgr is None:
        raise ValueError("Unable to decode image.")
    h, w = bgr.shape[:2]
    rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
    hsv = cv2.cvtColor(bgr, cv2.COLOR_BGR2HSV)
    gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)
    _, depth_engine = estimate_depth_map(rgb, use_ai=False)

    hue, sat, val = hsv[:, :, 0], hsv[:, :, 1], hsv[:, :, 2]
    edge_mag = np.abs(cv2.Sobel(gray, cv2.CV_32F, 1, 1, ksize=3))
    total = float(h * w)

    def score(mask):
        cov = float(np.count_nonzero(mask)) / total
        return int(min(99, max(76, round(78 + min(cov * 115, 21)))))

    return {
        "width": int(w),
        "height": int(h),
        "depth_engine": depth_engine,
        "layers": [
            {"id": "stems", "name": "Stems", "detection": score((val > 18) & (val <= 95)), "enabled": True},
            {"id": "leaves", "name": "Leaves", "detection": score((hue >= 30) & (hue <= 95) & (sat > 35)), "enabled": True},
            {"id": "rosebuds", "name": "Rosebuds", "detection": score(((hue < 25) | (hue > 140)) & (sat > 40) & (val <= 185)), "enabled": True},
            {"id": "blooms", "name": "Blooms", "detection": score(val > 175), "enabled": True},
            {"id": "ribbon", "name": "Ribbon", "detection": score(edge_mag > np.percentile(edge_mag, 84)), "enabled": True},
        ],
    }


def _hex_to_rgb(hex_color: str) -> Tuple[int, int, int]:
    h = hex_color.lstrip("#")
    if len(h) != 6:
        return (225, 29, 72)
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def _prepare_hd_data(image: Image.Image, cfg: RenderConfig):
    rgb_img = image.convert("RGB")
    cols = max(60, min(240, int(cfg.grid_density)))
    src_w, src_h = rgb_img.size
    aspect = src_w / max(1, src_h)
    rows = max(30, int(round((cols / aspect) * 0.52)))
    max_rows = int(cols * 9 / 16 * 0.52)
    if rows > max_rows:
        rows = max(30, max_rows)
        cols = max(40, int(round((rows / 0.52) * aspect)))

    sub_img = rgb_img.resize((cols * 2, rows * 4), Image.Resampling.LANCZOS)
    sub_arr = np.array(sub_img, dtype=np.float32)
    if cfg.noise_filter:
        sub_arr = cv2.GaussianBlur(sub_arr, (3, 3), 0)
    sub_gray = (0.299 * sub_arr[:, :, 0] + 0.587 * sub_arr[:, :, 1] + 0.114 * sub_arr[:, :, 2]) / 255.0

    cell_img = rgb_img.resize((cols, rows), Image.Resampling.LANCZOS)
    cell_arr = np.array(cell_img, dtype=np.uint8)
    depth_map, _ = estimate_depth_map(cell_arr, use_ai=True)

    gray = cv2.cvtColor(cell_arr, cv2.COLOR_RGB2GRAY).astype(np.float32) / 255.0
    gx = cv2.Sobel(gray, cv2.CV_32F, 1, 0, ksize=3)
    gy = cv2.Sobel(gray, cv2.CV_32F, 0, 1, ksize=3)
    edge = np.clip(np.hypot(gx, gy) * (0.6 + cfg.edge_contrast * 1.8), 0.0, 1.0)
    edge_ang = np.arctan2(gy, gx)
    lum = np.clip(gray * (1.0 - 0.18 * cfg.edge_contrast) + edge * (0.38 * cfg.edge_contrast), 0.0, 1.0)

    hsv = cv2.cvtColor(cell_arr, cv2.COLOR_RGB2HSV)
    h, s, v = hsv[:, :, 0], hsv[:, :, 1], hsv[:, :, 2]
    layer_map = np.zeros((rows, cols), dtype=np.int32)
    layer_map[(h >= 30) & (h <= 95) & (s > 30)] = 1
    layer_map[((h < 25) | (h > 140)) & (s > 35)] = 2
    layer_map[v > 175] = 3
    layer_map[(edge > 0.55) & (v <= 175)] = 4

    return cell_arr, sub_gray, lum, edge, edge_ang, depth_map, layer_map, cols, rows


def _pick_circuit_glyph(ang: float, edge_mag: float, lum: float) -> str:
    if edge_mag > 0.45:
        deg = (math.degrees(ang) + 180.0) % 180.0
        if deg < 22.5 or deg >= 157.5:
            return "│"
        if deg < 67.5:
            return "╱"
        if deg < 112.5:
            return "─"
        return "╲"
    if lum > 0.72:
        return "┼"
    if lum > 0.48:
        return "┬"
    if lum > 0.25:
        return "┌"
    return "·"


def _pick_shape_aware_glyph(sub_block: np.ndarray, edge_mag: float, edge_ang: float, lum: float) -> str:
    if edge_mag > 0.42:
        deg = (math.degrees(edge_ang) + 180.0) % 180.0
        if deg < 22.5 or deg >= 157.5:
            return "|"
        if deg < 67.5:
            return "/"
        if deg < 112.5:
            return "─"
        return "\\"
    top = float(sub_block[:2, :].mean())
    bot = float(sub_block[2:, :].mean())
    if top - bot > 0.28:
        return "^"
    if bot - top > 0.28:
        return "_"
    ramp = " .:-=+*#%@"
    return ramp[max(1, min(len(ramp) - 1, int(lum * (len(ramp) - 1))))]


def render_hd_frame(
    cell_arr: np.ndarray,
    sub_gray: np.ndarray,
    lum: np.ndarray,
    edge: np.ndarray,
    edge_ang: np.ndarray,
    depth_map: np.ndarray,
    layer_map: np.ndarray,
    cols: int,
    rows: int,
    frame_idx: int,
    total_frames: int,
    cfg: RenderConfig,
    glyph_font: ImageFont.FreeTypeFont,
    hud_font: ImageFont.FreeTypeFont,
    hud_font_sm: ImageFont.FreeTypeFont,
) -> Image.Image:
    width, height = map(int, cfg.resolution.split("x"))
    canvas = Image.new("RGB", (width, height), (4, 5, 8))
    draw = ImageDraw.Draw(canvas)

    progress = frame_idx / max(1, total_frames - 1)
    eased = apply_easing(progress, cfg.easing)
    accent_rgb = _hex_to_rgb(cfg.highlight_color)
    syntax_stream = SYNTAX_TOKENS_BY_LANG.get(cfg.code_language, SYNTAX_TOKENS_BY_LANG["Python"])

    hud_h = int(height * 0.24)
    art_area_h = height - hud_h - 16
    art_area_w = width - 64

    cell_scale = min(art_area_w / max(1, cols), (art_area_h / max(1, rows)) * 0.55)
    step_x = cell_scale
    step_y = cell_scale / 0.55
    offset_x = (width - step_x * cols) / 2.0
    offset_y = max(12.0, (art_area_h - step_y * rows) / 2.0)

    orbit_rad = math.radians(math.sin(progress * math.tau) * cfg.parallax_orbit)
    sway_px = math.sin(progress * math.tau * 1.5) * 4.0
    cx, cy = cols / 2.0, rows / 2.0

    total_cells_linear = rows * cols
    typewriter_head = int(eased * total_cells_linear)
    active_glyphs = 0
    total_visible = int(np.count_nonzero(lum > 0.05))

    for r in range(rows):
        row_norm_y = 1.0 - (r / max(1, rows - 1))
        for c in range(cols):
            l_val = float(lum[r, c])
            if l_val < 0.05:
                continue

            layer_id = int(layer_map[r, c])
            if not cfg.enabled_layers[layer_id]:
                continue

            z = float(depth_map[r, c])
            e_mag = float(edge[r, c])
            e_ang = float(edge_ang[r, c])
            seed = (r * 37 + c * 17) % 113
            linear_idx = r * cols + c

            dx_extra, dy_extra = 0.0, 0.0
            scramble = False
            is_lead_head = False

            if cfg.animation_method == "Phyllotaxis Bloom & Growth":
                stage_p = (eased - layer_id * 0.14) / 0.36
                if stage_p <= 0.0:
                    continue
                reveal = min(1.0, stage_p)
                if layer_id in (2, 3):
                    ang = math.atan2(r - cy, c - cx) + (1.0 - reveal) * 1.4
                    rad = (1.0 - reveal) * 18.0
                    dx_extra, dy_extra = math.cos(ang) * rad, math.sin(ang) * rad
                else:
                    dx_extra = sway_px * row_norm_y
            elif cfg.animation_method == "Decryption / Bit-Flip Lock-In":
                lock_t = (1.0 - z) * 0.65 + (seed / 113.0) * 0.25
                if eased < lock_t - 0.18:
                    continue
                if eased < lock_t:
                    reveal = 0.72
                    scramble = True
                else:
                    reveal = 1.0
            elif cfg.animation_method == "Compiler Typewriter Scan":
                if linear_idx > typewriter_head:
                    continue
                reveal = 1.0
                if typewriter_head - linear_idx < 3:
                    is_lead_head = True
            elif cfg.animation_method == "Matrix Rain Condensation":
                col_speed = 0.85 + ((c * 19) % 13) * 0.05
                rain_y = (progress * 1.45 * col_speed) * rows
                if r > rain_y:
                    continue
                reveal = min(1.0, (rain_y - r) * 0.25)
                if rain_y - r < 2.2:
                    is_lead_head = True
            elif cfg.animation_method == "3D Particle Swirl Assembly":
                arrive = apply_easing(min(1.0, eased * 1.18 - seed / 440.0), "Ease Out Expo")
                if arrive <= 0.02:
                    continue
                reveal = arrive
                ang = seed * 0.618 * math.tau + (1.0 - arrive) * 4.0
                rad = (1.0 - arrive) * (width * 0.16)
                dx_extra, dy_extra = math.cos(ang) * rad, math.sin(ang) * rad * 0.65
            elif cfg.animation_method == "Depth-Wave Z-Sculpt":
                if z > eased * 1.12:
                    continue
                reveal = min(1.0, (eased * 1.12 - z) * 5.0)
            else:  # Directional Edge-First Draw
                thresh = 1.0 - max(l_val, e_mag * 1.15)
                if thresh > eased:
                    continue
                reveal = min(1.0, (eased - thresh) * 4.2)

            px = offset_x + c * step_x + (z - 0.5) * math.sin(orbit_rad) * 40.0 + dx_extra
            py = offset_y + r * step_y + dy_extra

            red, grn, blu = int(cell_arr[r, c, 0]), int(cell_arr[r, c, 1]), int(cell_arr[r, c, 2])
            shimmer = 1.0 + 0.08 * math.sin(progress * math.tau * 3.0 + z * 6.0)

            if is_lead_head:
                color = (255, 255, 255)
            elif cfg.color_mapping == "Crimson Monochrome":
                sc_val = min(1.0, (0.28 + 0.72 * l_val) * reveal * shimmer)
                color = (int(accent_rgb[0] * sc_val), int(accent_rgb[1] * sc_val), int(accent_rgb[2] * sc_val))
            elif cfg.color_mapping == "Terminal Green":
                gv = min(255, int(255 * l_val * reveal * shimmer))
                color = (int(gv * 0.18), gv, int(gv * 0.42))
            elif cfg.color_mapping == "Pure White":
                wv = min(255, int(255 * l_val * reveal * shimmer))
                color = (wv, wv, wv)
            else:
                boost = (1.22 if cfg.color_mapping == "Full RGB Glow" else 1.0) * shimmer
                color = (
                    min(255, int(red * boost * reveal)),
                    min(255, int(grn * boost * reveal)),
                    min(255, int(blu * boost * reveal)),
                )

            sr, sc = r * 4, c * 2
            sub_block = sub_gray[sr:sr + 4, sc:sc + 2]

            # Special visual modes drawn with crisp geometry
            if cfg.charset == "Unicode Octant / Sextant Blocks (FG+BG)":
                bg_col = (int(color[0] * 0.22), int(color[1] * 0.22), int(color[2] * 0.22))
                draw.rectangle([px, py, px + step_x, py + step_y], fill=bg_col)
                sw, sh = step_x / 2.0, step_y / 4.0
                thresh = max(0.08, 0.26 - 0.14 * reveal)
                for dy in range(4):
                    for dx in range(2):
                        if sub_block[dy, dx] * reveal >= thresh:
                            draw.rectangle(
                                [px + dx * sw, py + dy * sh, px + (dx + 1) * sw, py + (dy + 1) * sh],
                                fill=color,
                            )
                active_glyphs += 1
                continue

            if cfg.charset == "Halftone Dot Matrix & Engraving":
                rad_dot = max(1.0, (min(step_x, step_y) * 0.52) * l_val * reveal)
                cx_d, cy_d = px + step_x * 0.5, py + step_y * 0.5
                draw.ellipse([cx_d - rad_dot, cy_d - rad_dot, cx_d + rad_dot, cy_d + rad_dot], fill=color)
                active_glyphs += 1
                continue

            # Glyph selection
            if is_lead_head and cfg.animation_method == "Compiler Typewriter Scan":
                ch = "█"
            elif scramble:
                ch = "0123456789ABCDEFｱｲｳｴｵｶｷｸ"[(frame_idx * 7 + seed) % 24]
            elif cfg.charset == "2x4 Sub-Pixel Braille (Ultra HD)":
                bits = 0
                thresh = max(0.08, 0.24 - 0.14 * reveal)
                for dx, dy, mask in BRAILLE_BITS:
                    if sub_block[dy, dx] * reveal >= thresh:
                        bits |= mask
                if bits == 0:
                    continue
                ch = chr(0x2800 | bits)
            elif cfg.charset == "Shape-Aware ASCII (Structural Match)":
                ch = _pick_shape_aware_glyph(sub_block, e_mag, e_ang, l_val * reveal)
            elif cfg.charset == "Syntax-Token Mosaic (Live Code Art)":
                ch = syntax_stream[(linear_idx + frame_idx // 3) % len(syntax_stream)]
            elif cfg.charset == "Katakana / Matrix Digital Rain":
                ch = KATAKANA_RAMP[max(1, (int(l_val * reveal * 58) + (frame_idx + seed) % 7) % len(KATAKANA_RAMP))]
            elif cfg.charset == "True Hex Memory Dump (00-FF)":
                byte_val = min(255, max(0, int(l_val * reveal * 255)))
                ch = f"{byte_val:02X}"[c % 2]
            elif cfg.charset == "Binary Bitstream (0 / 1)":
                ch = "1" if (l_val * reveal + ((seed + frame_idx) % 7) * 0.04) > 0.38 else "0"
            elif cfg.charset == "Circuit / Box-Drawing Schematics":
                ch = _pick_circuit_glyph(e_ang, e_mag, l_val * reveal)
            elif cfg.charset == "Math & Physics Notation":
                ch = MATH_RAMP[max(1, min(len(MATH_RAMP) - 1, int(l_val * reveal * (len(MATH_RAMP) - 1))))]
            else:
                ch = CLASSIC_RAMP[max(1, min(len(CLASSIC_RAMP) - 1, int(l_val * reveal * (len(CLASSIC_RAMP) - 1))))]

            draw.text((px, py), ch, fill=color, font=glyph_font)
            active_glyphs += 1

    # Post-FX 1: Multi-Pass Bloom
    arr_canvas = np.array(canvas, dtype=np.float32)
    if cfg.color_mapping == "Full RGB Glow" and cfg.bloom_intensity > 0:
        blur_tight = np.array(canvas.filter(ImageFilter.GaussianBlur(radius=1.8)), dtype=np.float32)
        blur_wide = np.array(canvas.filter(ImageFilter.GaussianBlur(radius=4.8)), dtype=np.float32)
        arr_canvas = np.clip(
            arr_canvas + blur_tight * (0.45 * cfg.bloom_intensity) + blur_wide * (0.28 * cfg.bloom_intensity),
            0, 255
        )

    # Post-FX 2: Chromatic RGB Split
    if cfg.chromatic_split:
        shift = max(2, width // 640)
        arr_canvas[:, shift:, 0] = np.maximum(arr_canvas[:, shift:, 0], arr_canvas[:, :-shift, 0] * 0.85)
        arr_canvas[:, :-shift, 2] = np.maximum(arr_canvas[:, :-shift, 2], arr_canvas[:, shift:, 2] * 0.85)

    # Post-FX 3: CRT Scanlines
    if cfg.crt_scanlines:
        arr_canvas[::3, :, :] *= 0.72

    canvas = Image.fromarray(arr_canvas.astype(np.uint8))
    draw = ImageDraw.Draw(canvas)

    # Bottom Multi-Language Scrolling Code Panel
    panel_w = int(width * 0.68)
    panel_h = int(height * 0.23)
    px = (width - panel_w) // 2
    py = height - panel_h - 16

    draw.rounded_rectangle(
        [px, py, px + panel_w, py + panel_h],
        radius=12,
        fill=(13, 16, 23),
        outline=(44, 51, 68),
        width=2,
    )

    fn_name, code_window, total_lines = get_windowed_code(cfg.code_language, progress, visible_lines=7)
    orbit_deg = math.sin(progress * math.tau) * cfg.parallax_orbit
    scaled_glyphs = active_glyphs * 8
    scaled_total = max(scaled_glyphs, total_visible * 8)

    header_txt = f"{cfg.code_file}  >  {fn_name}   [{cfg.code_language} · {total_lines} lines]"
    draw.text((px + 18, py + 10), header_txt, fill=(214, 222, 235), font=hud_font_sm)
    draw.line([(px + 1, py + 34), (px + panel_w - 1, py + 34)], fill=(34, 40, 54), width=1)

    line_y = py + 42
    line_step = max(19, int((panel_h - 76) / max(1, len(code_window))))
    for line_no, text, is_active in code_window:
        if is_active:
            hl_bg = (int(accent_rgb[0] * 0.24), int(accent_rgb[1] * 0.24), int(accent_rgb[2] * 0.24))
            draw.rectangle([px + 2, line_y - 2, px + panel_w - 2, line_y + line_step - 3], fill=hl_bg)
            draw.rectangle([px + 2, line_y - 2, px + 6, line_y + line_step - 3], fill=accent_rgb)
            telemetry = f"  // t={progress:.3f} | orbit={orbit_deg:+.1f}deg | glyphs={scaled_glyphs:,}"
            draw.text((px + 16, line_y), f"{line_no:03d}  {text[:60]}{telemetry}", fill=(255, 228, 234), font=hud_font)
        else:
            stripped = text.strip()
            col = (110, 126, 150) if (stripped.startswith("#") or stripped.startswith("//") or stripped.startswith(";")) else (156, 172, 194)
            draw.text((px + 16, line_y), f"{line_no:03d}  {text[:96]}", fill=col, font=hud_font)
        line_y += line_step

    draw.line([(px + 1, py + panel_h - 28), (px + panel_w - 1, py + panel_h - 28)], fill=(34, 40, 54), width=1)
    draw.text((px + 18, py + panel_h - 22), f"frame {frame_idx + 1}/{total_frames}  |  mode: {cfg.charset[:28]}", fill=(148, 163, 184), font=hud_font_sm)
    draw.text((px + panel_w - 255, py + panel_h - 22), f"{scaled_glyphs:,} / {scaled_total:,} sub-glyphs", fill=(148, 163, 184), font=hud_font_sm)

    return canvas


def export_code_video(
    image_bytes: bytes,
    cfg: RenderConfig,
    output_path: str,
    progress_cb: Optional[Callable[[int, int], None]] = None,
) -> str:
    img = Image.open(BytesIO(image_bytes))
    cell_arr, sub_gray, lum, edge, edge_ang, depth_map, layer_map, cols, rows = _prepare_hd_data(img, cfg)

    width, height = map(int, cfg.resolution.split("x"))
    total_frames = max(15, int(cfg.fps * cfg.duration_sec))
    glyph_font_size = max(7, int((width / max(50, cols)) * 0.94))
    glyph_font = load_mono_font(glyph_font_size)
    hud_font = load_mono_font(max(11, int(cfg.code_font_size * (width / 1280.0))))
    hud_font_sm = load_mono_font(max(10, int((cfg.code_font_size - 1) * (width / 1280.0))))

    ffmpeg_bin = shutil.which("ffmpeg")
    if ffmpeg_bin:
        cmd = [
            ffmpeg_bin, "-y",
            "-f", "rawvideo", "-vcodec", "rawvideo",
            "-s", f"{width}x{height}", "-pix_fmt", "rgb24",
            "-r", str(cfg.fps), "-i", "-",
            "-c:v", "libx264", "-pix_fmt", "yuv420p",
            "-crf", "16", "-preset", "fast",
            output_path,
        ]
        proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stderr=subprocess.DEVNULL)
        try:
            for idx in range(total_frames):
                frame = render_hd_frame(
                    cell_arr, sub_gray, lum, edge, edge_ang, depth_map, layer_map,
                    cols, rows, idx, total_frames, cfg, glyph_font, hud_font, hud_font_sm
                )
                proc.stdin.write(frame.tobytes())
                if progress_cb:
                    progress_cb(idx + 1, total_frames)
        finally:
            if proc.stdin:
                proc.stdin.close()
            proc.wait()
    else:
        fourcc = cv2.VideoWriter_fourcc(*"mp4v")
        writer = cv2.VideoWriter(output_path, fourcc, cfg.fps, (width, height))
        try:
            for idx in range(total_frames):
                frame = render_hd_frame(
                    cell_arr, sub_gray, lum, edge, edge_ang, depth_map, layer_map,
                    cols, rows, idx, total_frames, cfg, glyph_font, hud_font, hud_font_sm
                )
                writer.write(cv2.cvtColor(np.array(frame), cv2.COLOR_RGB2BGR))
                if progress_cb:
                    progress_cb(idx + 1, total_frames)
        finally:
            writer.release()

    return output_path
