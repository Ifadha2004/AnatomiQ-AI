
FROM python:3.12.13-slim

LABEL org.opencontainers.image.title="AnatomiQ-AI Backend"
LABEL org.opencontainers.image.description="Anatomical recognition and verification API"
LABEL org.opencontainers.image.version="1.0.0"
LABEL org.opencontainers.image.source="https://github.com/Ifadha2004/AnatomiQ-AI"

# Runtime configuration
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1 \
    ANATOMIQ_DEVICE=cpu \
    ANATOMIQ_MODEL_DIR=/app/models/final \
    OMP_NUM_THREADS=4 \
    MKL_NUM_THREADS=4

WORKDIR /app

# Linux runtime libraries
RUN apt-get update && \
    apt-get install -y --no-install-recommends \
        libgomp1 \
        ca-certificates && \
    rm -rf /var/lib/apt/lists/*

# Install CPU-specific PyTorch packages
RUN python -m pip install \
    --only-binary=:all: \
    torch==2.15.0 \
    torchvision==0.29.2 \
    --index-url https://download.pytorch.org/whl/cpu

# Install remaining inference dependencies
COPY backend/requirements-docker.txt /tmp/requirements-docker.txt

RUN python -m pip install \
    --only-binary=:all: \
    -r /tmp/requirements-docker.txt && \
    python -m pip check

# Create non-root runtime user
RUN groupadd --system anatomiq && \
    useradd --system \
        --gid anatomiq \
        --create-home anatomiq

# Package backend source and trained models
COPY --chown=anatomiq:anatomiq backend/app/ /app/backend/app/
COPY --chown=anatomiq:anatomiq models/final/ /app/models/final/

# Verify model artifact integrity
RUN python -c "import csv, hashlib, pathlib; root=pathlib.Path('/app/models/final'); rows=list(csv.DictReader((root/'artifact_manifest.csv').open())); assert len(rows)==10; assert all(hashlib.sha256((root/r['file']).read_bytes()).hexdigest()==r['sha256'] for r in rows), 'Model artifact integrity check failed'; print('All 10 model artifacts verified')"

USER anatomiq

WORKDIR /app/backend

EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=10s \
    --start-period=90s --retries=3 \
    CMD python -c "import json, urllib.request; d=json.load(urllib.request.urlopen('http://127.0.0.1:8000/health', timeout=5)); assert d.get('model_loaded') is True and d.get('status')=='ready'"

CMD ["python", "-m", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
