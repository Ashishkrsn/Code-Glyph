import os
import platform
import shutil
import sys
import tempfile
import threading
import uuid
from typing import Dict

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse

from glyph_engine import (
    RenderConfig,
    analyze_image_layers,
    check_ai_depth_available,
    export_code_video,
)

app = FastAPI(title="CodeGlyph Studio v3 Backend", version="3.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

EXPORT_DIR = os.path.join(tempfile.gettempdir(), "codeglyph_v3_exports")
os.makedirs(EXPORT_DIR, exist_ok=True)
JOBS: Dict[str, Dict] = {}


@app.get("/api/health")
def health():
    return {
        "status": "active",
        "version": "3.0.0",
        "python_version": f"{sys.version_info.major}.{sys.version_info.minor}.{sys.version_info.micro}",
        "platform": platform.system(),
        "ffmpeg": bool(shutil.which("ffmpeg")),
        "ai_depth": check_ai_depth_available(),
    }


@app.post("/api/analyze")
async def analyze(file: UploadFile = File(...)):
    content = await file.read()
    try:
        info = analyze_image_layers(content)
        info["filename"] = file.filename or "image.png"
        return info
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@app.post("/api/export")
async def start_export(
    file: UploadFile = File(...),
    grid_density: int = Form(175),
    charset: str = Form("2x4 Sub-Pixel Braille (Ultra HD)"),
    color_mapping: str = Form("Full RGB Glow"),
    animation_method: str = Form("Phyllotaxis Bloom & Growth"),
    easing: str = Form("Smooth Step"),
    edge_contrast: float = Form(0.62),
    noise_filter: bool = Form(False),
    code_file: str = Form("episodes/bouquet.py"),
    code_language: str = Form("Python"),
    highlight_color: str = Form("#E11D48"),
    code_font_size: int = Form(11),
    sync_mode: str = Form("Auto-Scroll 260+ Lines"),
    resolution: str = Form("1920x1080"),
    fps: int = Form(30),
    duration_sec: float = Form(8.0),
    parallax_orbit: float = Form(5.5),
    bloom_intensity: float = Form(0.42),
    crt_scanlines: bool = Form(False),
    chromatic_split: bool = Form(False),
    enabled_layers: str = Form("1,1,1,1,1"),
):
    content = await file.read()
    job_id = str(uuid.uuid4())[:8]
    out_path = os.path.join(EXPORT_DIR, f"codeglyph_v3_{job_id}.mp4")

    layer_flags = tuple(x.strip() == "1" for x in enabled_layers.split(","))
    if len(layer_flags) != 5:
        layer_flags = (True, True, True, True, True)

    cfg = RenderConfig(
        grid_density=grid_density,
        charset=charset,
        color_mapping=color_mapping,
        animation_method=animation_method,
        easing=easing,
        edge_contrast=edge_contrast,
        noise_filter=noise_filter,
        code_file=code_file,
        code_language=code_language,
        highlight_color=highlight_color,
        code_font_size=code_font_size,
        sync_mode=sync_mode,
        resolution=resolution.split(" ")[0],
        fps=fps,
        duration_sec=duration_sec,
        parallax_orbit=parallax_orbit,
        bloom_intensity=bloom_intensity,
        crt_scanlines=crt_scanlines,
        chromatic_split=chromatic_split,
        enabled_layers=layer_flags,
    )

    JOBS[job_id] = {
        "job_id": job_id,
        "status": "rendering",
        "frame": 0,
        "total_frames": int(fps * duration_sec),
        "percent": 0,
        "output_path": out_path,
        "error": None,
    }

    def worker():
        try:
            def on_progress(cur: int, total: int):
                JOBS[job_id]["frame"] = cur
                JOBS[job_id]["total_frames"] = total
                JOBS[job_id]["percent"] = int(round((cur / max(1, total)) * 100))

            export_code_video(content, cfg, out_path, progress_cb=on_progress)
            JOBS[job_id]["status"] = "completed"
            JOBS[job_id]["percent"] = 100
        except Exception as exc:
            JOBS[job_id]["status"] = "failed"
            JOBS[job_id]["error"] = str(exc)

    threading.Thread(target=worker, daemon=True).start()
    return {"job_id": job_id, "status": "rendering"}


@app.get("/api/export/{job_id}/status")
def export_status(job_id: str):
    job = JOBS.get(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return {
        "job_id": job["job_id"],
        "status": job["status"],
        "frame": job["frame"],
        "total_frames": job["total_frames"],
        "percent": job["percent"],
        "error": job["error"],
    }


@app.get("/api/export/{job_id}/download")
def download_export(job_id: str):
    job = JOBS.get(job_id)
    if not job or job["status"] != "completed" or not os.path.exists(job["output_path"]):
        raise HTTPException(status_code=404, detail="Export not ready")
    return FileResponse(
        job["output_path"],
        media_type="video/mp4",
        filename=f"CodeGlyph_v3_{job_id}.mp4",
    )


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8765)
