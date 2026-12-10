"""Capture exact installed versions after installing web dependencies in training venv."""
from importlib.metadata import version, PackageNotFoundError
from pathlib import Path
import json

backend = Path(__file__).resolve().parents[1]
model_config = json.loads((backend.parent / "models/final/model_configuration.json").read_text())
packages = ["torch", "torchvision", "numpy", "pandas", "scipy", "scikit-learn", "joblib", "Pillow", "pydicom", "SimpleITK", "fastapi", "starlette", "pydantic", "uvicorn", "python-multipart"]
optional = ["pylibjpeg", "pylibjpeg-libjpeg", "pylibjpeg-openjpeg", "pyjpegls"]
config_names = {"scikit-learn": "scikit_learn", "torch": "torch", "torchvision": "torchvision", "numpy": "numpy", "scipy": "scipy", "joblib": "joblib"}
lines = ["# Captured from the environment used for model development."]
for pkg in packages:
    installed = version(pkg)
    expected = model_config["software_versions"].get(config_names.get(pkg, ""))
    if expected is not None and installed != expected:
        raise SystemExit(f"Version mismatch: {pkg} installed {installed}, expected {expected}. Do not upgrade the training environment.")
    lines.append(f"{pkg}=={installed}")
for pkg in optional:
    try:
        lines.append(f"{pkg}=={version(pkg)}")
    except PackageNotFoundError:
        pass
(backend / "requirements.txt").write_text("\n".join(lines) + "\n")
print("Pinned backend/requirements.txt to your installed training environment.")
