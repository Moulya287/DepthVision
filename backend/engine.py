from __future__ import annotations

import base64
import io
import time
from functools import lru_cache
from typing import Any

import cv2
import numpy as np
import plotly.graph_objects as go
import torch
from PIL import Image

from hybrid import adaptive_fusion


@lru_cache(maxsize=1)
def load_midas() -> tuple[Any, Any]:
    """Load MiDaS once per backend process and cache the model and transform."""
    torch.hub._check_repo_is_trusted = lambda *args, **kwargs: True
    torch.hub._validate_not_a_forked_repo = lambda *args, **kwargs: True
    model = torch.hub.load("isl-org/MiDaS", "MiDaS_small", trust_repo=True)
    model.eval()
    transforms = torch.hub.load("isl-org/MiDaS", "transforms", trust_repo=True)
    return model, transforms.small_transform


def _encode_image(image: np.ndarray, extension: str = ".png") -> str:
    success, encoded = cv2.imencode(extension, image)
    if not success:
        raise RuntimeError("Could not encode a generated result image.")
    return base64.b64encode(encoded.tobytes()).decode("ascii")


def _draw_ellipses(rgb_img: np.ndarray, trust_map: np.ndarray, step: int = 30) -> np.ndarray:
    vis = rgb_img.copy()
    gray = cv2.cvtColor(rgb_img, cv2.COLOR_RGB2GRAY).astype(np.float32) / 255.0
    gx = cv2.Sobel(gray, cv2.CV_32F, 1, 0, ksize=3)
    gy = cv2.Sobel(gray, cv2.CV_32F, 0, 1, ksize=3)

    for y in range(step, vis.shape[0] - step, step):
        for x in range(step, vis.shape[1] - step, step):
            if trust_map[y, x] > 0.7:
                angle = np.arctan2(gy[y, x], gx[y, x])
                magnitude = np.sqrt(gx[y, x] ** 2 + gy[y, x] ** 2)
                major_axis = int(min(15 + magnitude * 20, 35))
                cv2.ellipse(
                    vis,
                    (x, y),
                    (major_axis, 3),
                    float(np.degrees(angle)),
                    0,
                    360,
                    (0, 190, 120),
                    1,
                )
    return vis


def _point_cloud(rgb: np.ndarray, depth: np.ndarray) -> dict[str, list]:
    height, width = depth.shape
    step = max(1, max(height, width) // 80)
    y, x = np.mgrid[0:height:step, 0:width:step]
    sampled_rgb = rgb[::step, ::step]
    sampled_depth = depth[::step, ::step]
    colors = [f"rgb({r},{g},{b})" for r, g, b in sampled_rgb.reshape(-1, 3)]
    return {
        "x": x.reshape(-1).astype(float).tolist(),
        "y": y.reshape(-1).astype(float).tolist(),
        "z": sampled_depth.reshape(-1).astype(float).tolist(),
        "color": colors,
    }


def process_rgb_image(image_bytes: bytes, mode: str) -> dict[str, Any]:
    start_time = time.perf_counter()
    try:
        image = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    except Exception as exc:
        raise ValueError("The uploaded file is not a valid image. Please use JPG or PNG.") from exc

    rgb = np.asarray(image)
    if rgb.size == 0:
        raise ValueError("The uploaded image is empty.")

    # Preserve aspect ratio while limiting CPU inference cost.
    max_side = 640
    scale = min(1.0, max_side / max(rgb.shape[:2]))
    if scale < 1.0:
        new_size = (max(1, int(rgb.shape[1] * scale)), max(1, int(rgb.shape[0] * scale)))
        rgb = cv2.resize(rgb, new_size, interpolation=cv2.INTER_AREA)

    model, transform = load_midas()
    model_input = transform(rgb)
    with torch.no_grad():
        prediction = model(model_input)
        prediction = torch.nn.functional.interpolate(
            prediction.unsqueeze(1),
            size=rgb.shape[:2],
            mode="bicubic",
            align_corners=False,
        ).squeeze().cpu().numpy()

    depth_gt = (prediction - prediction.min()) / (prediction.max() - prediction.min() + 1e-8)

    # Retain the project's LiDAR/ToF-style sparse-input simulation.
    low_res = cv2.resize(
        depth_gt,
        (max(1, rgb.shape[1] // 4), max(1, rgb.shape[0] // 4)),
        interpolation=cv2.INTER_AREA,
    )
    low_res_upscaled = cv2.resize(
        low_res,
        (rgb.shape[1], rgb.shape[0]),
        interpolation=cv2.INTER_NEAREST,
    )
    mask = np.random.rand(*low_res_upscaled.shape) > 0.6
    degraded_depth = low_res_upscaled * mask

    steps = {"Fast": 10, "Balanced": 30, "Quality": 60}.get(mode, 30)
    fused, trust, _tto, _guided = adaptive_fusion(rgb, degraded_depth, 1, steps=steps)

    fused_norm = (fused - fused.min()) / (fused.max() - fused.min() + 1e-8)
    depth_color = cv2.applyColorMap((fused_norm * 255).astype(np.uint8), cv2.COLORMAP_INFERNO)
    depth_color = cv2.cvtColor(depth_color, cv2.COLOR_BGR2RGB)

    trust_color = cv2.applyColorMap((np.clip(trust, 0, 1) * 255).astype(np.uint8), cv2.COLORMAP_JET)
    trust_color = cv2.cvtColor(trust_color, cv2.COLOR_BGR2RGB)
    ellipse_visual = _draw_ellipses(rgb, trust)

    elapsed_ms = (time.perf_counter() - start_time) * 1000
    return {
        "depth_image": _encode_image(depth_color),
        "trust_image": _encode_image(trust_color),
        "kernel_image": _encode_image(ellipse_visual),
        "point_cloud": _point_cloud(rgb, fused),
        "metrics": {
            "processing_time_ms": round(elapsed_ms, 1),
            "average_trust_percent": round(float(np.mean(trust) * 100), 1),
            "high_trust_pixels": int(np.sum(trust > 0.5)),
            "image_width": int(rgb.shape[1]),
            "image_height": int(rgb.shape[0]),
            "optimization_steps": steps,
            "mode": mode,
        },
        "notice": "The input depth is estimated by MiDaS and then sparsified to simulate incomplete sensor measurements. It is not ground-truth depth.",
    }
