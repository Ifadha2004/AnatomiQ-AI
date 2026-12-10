from pathlib import Path
import os

PROJECT_ROOT = Path(__file__).resolve().parents[2]
MODEL_DIR = Path(os.environ.get("ANATOMIQ_MODEL_DIR", str(PROJECT_ROOT / "models" / "final")))
DEVICE = os.environ.get("ANATOMIQ_DEVICE", "auto")
MAX_UPLOAD_BYTES = 512 * 1024 * 1024
MAX_FILE_BYTES = 256 * 1024 * 1024
MAX_FILES = 2048
ALLOWED_ORIGINS = [x.strip() for x in os.environ.get("ANATOMIQ_ALLOWED_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000").split(",") if x.strip()]
