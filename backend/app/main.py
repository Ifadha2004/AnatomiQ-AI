"""Local research API; no persistent uploads or patient identifiers in logs."""
from contextlib import asynccontextmanager
from pathlib import Path
from tempfile import TemporaryDirectory
import asyncio
import logging

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from starlette.concurrency import run_in_threadpool
from starlette.datastructures import UploadFile
from starlette.responses import JSONResponse

from .config import ALLOWED_ORIGINS, DEVICE, MAX_FILES, MAX_FILE_BYTES, MAX_UPLOAD_BYTES, MODEL_DIR
from .core.examination import InputError, prepare_examination
from .core.inference import InferenceEngine
from .schemas import AnalysisResult

logger = logging.getLogger(__name__)


class UploadLimitMiddleware:
    """Bound total multipart body size, including chunked requests."""
    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http" or scope.get("path") != "/api/v1/analyze":
            return await self.app(scope, receive, send)
        headers = dict(scope.get("headers", []))
        try:
            declared = int(headers.get(b"content-length", b"0"))
        except ValueError:
            declared = -1
        if declared < 0 or declared > MAX_UPLOAD_BYTES:
            return await JSONResponse({"detail": "Invalid or oversized upload."}, status_code=413)(scope, receive, send)
        total = 0
        exceeded = False

        async def limited_receive():
            nonlocal total, exceeded
            message = await receive()
            total += len(message.get("body", b""))
            if total > MAX_UPLOAD_BYTES:
                exceeded = True
                # Starlette's multipart parser handles this as a disconnect.
                return {"type": "http.disconnect"}
            return message

        async def limited_send(message):
            if exceeded:
                if message["type"] == "http.response.start":
                    await send({"type": "http.response.start", "status": 413, "headers": [(b"content-type", b"application/json")]})
                elif message["type"] == "http.response.body":
                    await send({"type": "http.response.body", "body": b'{"detail":"Upload exceeds size limit."}', "more_body": False})
                return
            await send(message)

        await self.app(scope, limited_receive, limited_send)


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.engine = await run_in_threadpool(InferenceEngine, MODEL_DIR, DEVICE)
    app.state.analysis_lock = asyncio.Semaphore(1)
    yield


app = FastAPI(title="AnatomiQ-AI", version="1.0.0", lifespan=lifespan,
              description="Anatomical verification research prototype; not for clinical use.")
app.add_middleware(UploadLimitMiddleware)
app.add_middleware(CORSMiddleware, allow_origins=ALLOWED_ORIGINS, allow_methods=["GET", "POST"], allow_headers=["Content-Type"])


@app.get("/health")
def health(request: Request):
    return {"status": "ready", "model_loaded": True, "device": str(request.app.state.engine.device)}


@app.get("/api/v1/model-info")
def model_info(request: Request):
    return request.app.state.engine.info()


@app.post("/api/v1/analyze", response_model=AnalysisResult,
          openapi_extra={"requestBody": {"required": True, "content": {"multipart/form-data": {"schema": {
              "type": "object", "required": ["modality", "files"], "properties": {
                  "modality": {"type": "string", "enum": ["xray", "ct", "mri"]},
                  "files": {"type": "array", "items": {"type": "string", "format": "binary"}},
                  "reported_body_part": {"type": "string"},
              }}}}}})
async def analyze(request: Request):
    # Process one examination at a time on the local prototype. Temporary files
    # use generated names and are removed even when processing fails.
    async with request.app.state.analysis_lock:
        try:
            async with request.form(max_files=MAX_FILES, max_fields=4, max_part_size=4096) as form:
                modality = str(form.get("modality", "")).strip().lower()
                if modality not in {"xray", "ct", "mri"}:
                    raise InputError("Select xray, ct or mri.")
                reported = str(form.get("reported_body_part", "")).strip()
                if len(reported) > 100:
                    raise InputError("Reported anatomy must not exceed 100 characters.")
                uploads = form.getlist("files")
                if not uploads or len(uploads) > MAX_FILES or not all(isinstance(u, UploadFile) for u in uploads):
                    raise InputError("Supply one or more files in the files field.")
                with TemporaryDirectory(prefix="anatomiq-") as directory:
                    paths = []
                    for i, upload in enumerate(uploads):
                        suffix = Path(upload.filename or "").suffix.lower()
                        if suffix not in {".dcm", ".dicom", ".png", ".mha", ""}:
                            raise InputError("Unsupported file type. No ZIP archives or external MHA payloads.")
                        destination = Path(directory) / f"instance_{i:05d}{suffix}"
                        count = 0
                        with destination.open("wb") as f:
                            while chunk := await upload.read(1024 * 1024):
                                count += len(chunk)
                                if count > MAX_FILE_BYTES:
                                    raise HTTPException(413, "Individual file exceeds 256 MiB.")
                                f.write(chunk)
                        if count == 0:
                            raise InputError("Empty file supplied.")
                        paths.append(destination)
                    engine = request.app.state.engine
                    target = int(engine.config["target_representative_slices"])
                    examination = await run_in_threadpool(prepare_examination, paths, modality, target)
                    result = await run_in_threadpool(engine.predict, examination, reported)
                    return result
        except InputError as exc:
            raise HTTPException(422, str(exc)) from None
        except HTTPException:
            raise
        except Exception as exc:
            # Do not log raw DICOM text, filenames, paths or exception contents.
            logger.error("Examination processing failed: %s", type(exc).__name__)
            raise HTTPException(422, "Unable to process the examination. Check the format, size and completeness.") from None
