from __future__ import annotations

import base64
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from backend.engine import load_midas, process_rgb_image

ROOT = Path(__file__).resolve().parents[1]


@asynccontextmanager
async def lifespan(_app: FastAPI):
    # Load once at startup so the first user request does not pay model-load time.
    load_midas()
    yield


app = FastAPI(
    title="DepthVision API",
    description="API for hybrid edge-aware depth upsampling research demos.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://depth-vision-alpha.vercel.app",
        "https://depth-vision-i98sx30am-moulya10.vercel.app",
    ],
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health():
    return {"status": "ok", "service": "DepthVision API"}


@app.post("/api/process")
async def process_image(file: UploadFile = File(...), mode: str = Form("Balanced")):
    if mode not in {"Fast", "Balanced", "Quality"}:
        raise HTTPException(status_code=422, detail="Choose Fast, Balanced or Quality processing.")
    if file.content_type not in {"image/jpeg", "image/png", "image/webp", "image/bmp"}:
        raise HTTPException(status_code=415, detail="Upload a JPG, PNG, WEBP or BMP image.")
    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="The uploaded file is empty.")
    if len(content) > 12 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Please upload an image smaller than 12 MB.")
    try:
        return process_rgb_image(content, mode)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Processing failed: {exc}") from exc


@app.get("/api/validation")
def validation_plot():
    plot_path = ROOT / "trust_validation_plot.png"
    if not plot_path.exists():
        raise HTTPException(status_code=404, detail="Validation plot was not found in the project directory.")
    return {"image": base64.b64encode(plot_path.read_bytes()).decode("ascii")}
