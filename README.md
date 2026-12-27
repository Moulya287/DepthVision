# DepthVision — Hybrid Edge-Aware Depth Upsampling

A research prototype for monocular depth estimation and edge-aware depth refinement. The new application separates a React/Vite interface from a Python FastAPI service while retaining the project's Guided Filter, Test-Time Optimization (TTO), and trust-based adaptive fusion implementation.

## Architecture

- **Frontend:** React + Vite, Lucide icons, Plotly 3D visualization.
- **Backend:** FastAPI + Uvicorn.
- **Depth estimation:** MiDaS Small via PyTorch Hub.
- **Refinement:** Guided Filter, per-image TTO residual optimization, and RGB-gradient trust-based adaptive fusion.
- **Validation:** The repository's supplied trust-map sparsification plot.

## Requirements

- Python 3.10–3.13
- Node.js 20 or later and npm
- Windows, macOS, or Linux

## 1. Backend setup (Windows PowerShell)

From the repository root:

```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install torch==2.6.0 torchvision==0.21.0 --index-url https://download.pytorch.org/whl/cpu
pip install -r requirements.txt
```

The PyTorch command installs the CPU wheels. If you use a supported CUDA setup, install the matching PyTorch build from the official PyTorch selector instead.

Start the backend:

```powershell
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
```

On first startup, PyTorch Hub may download the MiDaS model files. Keep this terminal open. The backend API is at `http://127.0.0.1:8000`; interactive API documentation is at `http://127.0.0.1:8000/docs`.

## 2. Frontend setup

Open a second terminal, go to the `frontend` folder, and run:

```powershell
cd frontend
npm install
npm run dev
```

Open the Vite address printed in the terminal (normally `http://127.0.0.1:5173`).

## Features

- RGB image upload (JPG, PNG, WEBP, BMP; maximum 12 MB)
- Fast (10), Balanced (30), and Quality (60) TTO iteration modes
- Colorized depth estimate, trust map, and edge-aligned kernel ellipse visualization
- Interactive 3D point cloud
- Processing time, mean trust score, high-trust pixel count, and iteration metrics
- Separate Validation & Research page

## Processing notes

The demo obtains an initial depth estimate from MiDaS, downsamples it, and applies a random 60% pixel-dropout mask to simulate sparse sensor input. The hybrid method then refines this simulated depth. Because this is an estimated and simulated pipeline, the output is not ground-truth depth or a substitute for a calibrated depth sensor.

The FastAPI backend loads MiDaS once per process. The processing implementation retains the existing `hybrid.py` and `tto.py` pipeline. The original `baseline.py`, `auto_data.py`, `data_prep.py`, `validation.py`, evaluation notes, architecture image, and sample images are retained as research/support files.

## Repository hygiene

Do not commit virtual environments, `.gradio` runtime files, model caches, `.env` files, or `node_modules`. These are excluded by `.gitignore`. Docker configuration is intentionally not included in this local-development version.

## Research results and limitations

See [`eval_P4_T09.md`](eval_P4_T09.md) for the recorded comparative evaluation and ablation notes. The reported results are retained as project-provided results and have not been independently reproduced as part of this UI conversion. The hybrid method's improvements are modest and metric-dependent; review the evaluation table rather than interpreting the interface as proof of universal superiority.

## Safety note

This is a research prototype. AI-estimated depth can be inaccurate, especially with texture ambiguity, extreme sparsity, thin structures, or RGB/depth misalignment. Do not use it as the sole input for safety-critical systems.
