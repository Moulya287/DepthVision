# DepthVision — Hybrid Edge-Aware Depth Upsampling

A web-based research application for monocular depth estimation and hybrid edge-aware depth refinement. DepthVision combines MiDaS-based depth estimation with Guided Filtering, Test-Time Optimization (TTO), and trust-based adaptive fusion to produce refined depth visualizations.

The application uses a React frontend and a Python FastAPI backend, deployed independently for public access.

## Live Application

- **Frontend:** https://depth-vision-alpha.vercel.app/
- **Backend API:** https://depthvision-x5qm.onrender.com
- **API Documentation:** https://depthvision-x5qm.onrender.com/docs

## Architecture

- **Frontend:** React 18, Vite, Lucide React, and Plotly 3D visualization.
- **Backend:** Python, FastAPI, and Uvicorn.
- **Depth Estimation:** MiDaS Small using PyTorch Hub.
- **Depth Refinement:** Guided Filter, per-image Test-Time Optimization (TTO), and RGB-gradient-based trust-aware adaptive fusion.
- **Visualization:** Colorized depth maps, trust maps, edge-aligned kernel visualization, and interactive 3D point clouds.
- **Validation:** Trust-map sparsification visualization and research evaluation results.

## Features

- RGB image upload supporting JPG, PNG, WEBP, and BMP formats (maximum 12 MB).
- Three processing modes:
  - **Fast:** 10 TTO iterations.
  - **Balanced:** 30 TTO iterations.
  - **Quality:** 60 TTO iterations.
- MiDaS-based monocular depth estimation.
- Hybrid edge-aware depth refinement.
- Colorized depth estimation and trust-map visualization.
- Edge-aligned kernel ellipse visualization.
- Interactive 3D point cloud visualization.
- Processing time and refinement metrics.
- Mean trust score and high-trust pixel statistics.
- Separate Validation & Research page.

## Technology Stack

| Component | Technologies |
|---|---|
| Frontend | React, Vite, JavaScript |
| UI and Icons | CSS, Lucide React |
| Visualization | Plotly |
| Backend | Python, FastAPI, Uvicorn |
| Deep Learning | PyTorch, MiDaS Small, timm |
| Image Processing | OpenCV, NumPy, Pillow |
| Optimization | Guided Filtering, Test-Time Optimization |
| Deployment | Vercel, Render |
| Version Control | Git, GitHub |

## Repository Structure

```text
DepthVision/
├── backend/
│   ├── __init__.py
│   ├── engine.py
│   └── main.py
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── package-lock.json
│   └── src/
│       ├── main.jsx
│       └── styles.css
├── archive/
│   └── gradio_app_legacy.py
├── app.py
├── auto_data.py
├── baseline.py
├── data_prep.py
├── hybrid.py
├── tto.py
├── utils.py
├── validation.py
├── trust_validation_plot.png
├── eval_P4_T09.md
├── requirements.txt
├── .python-version
├── .gitignore
└── README.md
```

## Local Installation and Setup

### Prerequisites

- Python 3.11.11 (deployment runtime).
- Python 3.10–3.13 may be suitable for local development depending on PyTorch wheel availability.
- Node.js 20 or later.
- npm.
- Windows, macOS, or Linux.

### 1. Clone the Repository

```bash
git clone https://github.com/Moulya287/DepthVision.git
cd DepthVision
```

### 2. Backend Setup

From the repository root, create and activate a virtual environment.

**Windows PowerShell:**

```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install torch==2.6.0 torchvision==0.21.0 --index-url https://download.pytorch.org/whl/cpu
pip install -r requirements.txt
```

**Start the backend:**

```powershell
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
```

The backend API runs at:

```text
http://127.0.0.1:8000
```

Interactive API documentation:

```text
http://127.0.0.1:8000/docs
```

On first startup, PyTorch Hub may download the MiDaS model and its required dependencies.

### 3. Frontend Setup

Open a second terminal and navigate to the frontend directory:

```powershell
cd frontend
npm install
npm run dev
```

Open the local Vite development URL:

```text
http://127.0.0.1:5173
```

The frontend uses the following API configuration:

```javascript
const API = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';
```

For local development, the default backend URL is used. For production, configure the environment variable to point to the deployed backend.

## Deployment

DepthVision uses separate hosting services for its frontend and backend.

### Frontend — Vercel

- **Repository:** Moulya287/DepthVision
- **Root Directory:** `frontend`
- **Framework:** Vite
- **Build Command:** `npm run build`
- **Output Directory:** `dist`

Configure the following environment variable in Vercel:

| Variable | Value |
|---|---|
| `VITE_API_URL` | `https://depthvision-x5qm.onrender.com` |

### Backend — Render

- **Repository:** Moulya287/DepthVision
- **Runtime:** Python 3.11.11
- **Root Directory:** Repository root
- **Build Command:**

```bash
pip install --index-url https://download.pytorch.org/whl/cpu torch==2.6.0 torchvision==0.21.0 && pip install -r requirements.txt
```

- **Start Command:**

```bash
uvicorn backend.main:app --host 0.0.0.0 --port $PORT
```

The backend exposes the following API endpoints:

| Endpoint | Method | Purpose |
|---|---|---|
| `/api/health` | GET | Backend health check |
| `/api/validation` | GET | Validation visualization data |
| `/api/process` | POST | RGB image processing |

The FastAPI service uses CORS configuration to permit requests from the deployed Vercel frontend.

## Processing Methodology

The application obtains an initial monocular depth estimate using MiDaS Small. It then simulates sparse depth input using a random 60% pixel-dropout mask and applies the hybrid refinement pipeline.

The refinement combines:

1. **Guided Filtering:** Preserves image structures and improves local depth consistency.
2. **Test-Time Optimization:** Optimizes residual depth corrections for each input image.
3. **Trust-Based Adaptive Fusion:** Uses RGB image gradients and trust information to guide depth refinement.

The resulting depth maps, trust visualizations, and 3D point clouds provide an interactive representation of the processing pipeline.

## Research Evaluation

The project includes comparative evaluation and ablation notes documenting the behavior of the proposed hybrid approach.

Refer to [`eval_P4_T09.md`](eval_P4_T09.md) for the recorded evaluation results.

The reported results are project-provided experimental observations and have not been independently reproduced through the web deployment. Improvements are metric-dependent and should be interpreted using the evaluation results rather than as evidence of universal superiority.

## Research Files

The repository retains supporting research and implementation files:

- `baseline.py`
- `auto_data.py`
- `data_prep.py`
- `validation.py`
- `hybrid.py`
- `tto.py`
- `utils.py`
- `eval_P4_T09.md`
- `trust_validation_plot.png`

## Limitations and Safety

- MiDaS produces relative monocular depth estimates, not calibrated ground-truth measurements.
- Sparse depth input is simulated through random pixel dropout rather than obtained from a physical depth sensor.
- Results can be affected by texture ambiguity, thin structures, extreme sparsity, and RGB/depth misalignment.
- Processing time depends on the backend's available compute resources.
- The Render Free instance may spin down after inactivity, resulting in a delay when the backend receives its next request.

DepthVision is a research and demonstration application. Its outputs should not be used as the sole input for safety-critical systems.

## Repository Hygiene

The `.gitignore` file excludes virtual environments, `node_modules`, model caches, `.env` files, and temporary runtime artifacts.

The project uses GitHub for version control, Vercel for frontend hosting, and Render for backend hosting.


GitHub: https://github.com/Moulya287

LinkedIn: https://www.linkedin.com/in/moulya-n-4b2332338/
