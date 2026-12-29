"""
Native Desktop Launcher for CodeGlyph Studio v3.0 (Python + pywebview).
Checks port 8765 before starting FastAPI so it never crashes with port-in-use errors.
"""
import os
import socket
import threading
import time
import urllib.request
import uvicorn
import webview

from main import app as fastapi_app

FRONTEND_DIST = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "frontend", "dist"))


def is_port_open(host: str, port: int) -> bool:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.settimeout(0.4)
        return s.connect_ex((host, port)) == 0


def start_backend():
    uvicorn.run(fastapi_app, host="127.0.0.1", port=8765, log_level="warning")


def wait_for_server(url: str, timeout: float = 10.0):
    start = time.time()
    while time.time() - start < timeout:
        try:
            with urllib.request.urlopen(url, timeout=1):
                return True
        except Exception:
            time.sleep(0.2)
    return False


def main():
    if not is_port_open("127.0.0.1", 8765):
        t = threading.Thread(target=start_backend, daemon=True)
        t.start()
        wait_for_server("http://127.0.0.1:8765/api/health")

    dev_url = "http://localhost:5173"
    if is_port_open("127.0.0.1", 5173):
        target = dev_url
    else:
        index_html = os.path.join(FRONTEND_DIST, "index.html")
        target = f"file://{index_html}" if os.path.exists(index_html) else dev_url

    webview.create_window(
        "GlyphCode Studio v3.0 — CodeGlyph Ultimate",
        url=target,
        width=1480,
        height=900,
        min_size=(1200, 740),
        background_color="#090A0F",
    )
    webview.start()


if __name__ == "__main__":
    main()
