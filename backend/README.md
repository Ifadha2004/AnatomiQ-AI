# AnatomiQ-AI — Backend integration (v1)

Local, research-only FastAPI inference service. This is not a clinically validated system. It does not diagnose disease, modify DICOM files, or autonomously route examinations. Human confirmation is always required.

## Installation

Extract this archive in the original AnatomiQ-AI project root. It adds only `backend/`; it does not contain datasets, model weights, or patient data. Keep `models/final/` in the original project. Activate the original training environment, then run:

```bash
cd ~/Projects/AnatomiQ-AI
source .venv/bin/activate
python -m pip install -r backend/requirements-web.txt
python backend/scripts/pin_requirements.py
cd backend
python -m pytest -q
python -m scripts.check_local_models
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

The pinning script records installed versions in `backend/requirements.txt` for the later Docker build. Do not upgrade the scientific stack to install the API. The actual Docker CPU build and version portability still need testing. The local integration test requires the original raw files and frozen manifest, but the API server itself requires only model artifacts and dependencies. Run the integration script from `backend/` as shown. It prints aggregate checks and predictions without patient identifiers.

## API

- `GET /health`: model readiness and device.
- `GET /api/v1/model-info`: supported classes, policy, limitations.
- `POST /api/v1/analyze`: multipart fields `modality` (`xray`, `ct`, `mri`), `files` (repeat for each instance), optional `reported_body_part` (explicit human-supplied assertion, not an edit to DICOM metadata).
- Swagger: `http://127.0.0.1:8000/docs`.

Example:

```bash
curl -X POST http://127.0.0.1:8000/api/v1/analyze \
  -F 'modality=xray' -F 'files=@/path/to/chest.png' \
  -F 'reported_body_part=knee'
```

Response contains anatomy, calibrated image/metadata probabilities, model disagreement, explicit conflicts, human-review reasons, input warnings and processed slice previews. No patient ID or UID is returned. Metadata model output with missing text is a numeric/acquisition baseline, not an independent anatomical label. Unknown anatomy is not treated as verified. User-supplied anatomy is checked separately from the original metadata model.

## Supported inputs and assumptions

- X-ray: exactly one PNG or single-frame monochrome DICOM (CR/DX/XR).
- CT/MRI: one homogeneous series of individual single-frame DICOM instances; at least three valid representative slices. Up to ten sampled from the central 15–85% of the geometrically ordered series; nearest-valid fallback as in Notebook 04. Mixed series, repeated SOPs, unsupported modalities, scout/localizer images and inconsistent geometry are rejected. Some compressed transfer syntaxes need optional decoder dependencies.
- MHA: one embedded `LOCAL` scalar 3D MRI volume; SPIDER-like sagittal lumbar MRI assumption only. No external `.mhd` payloads or archives. Non-DICOM modality is user-declared, not verified.
- PNG CT/MRI is intentionally rejected: CT Hounsfield-unit windows cannot be recreated from arbitrary raster images; single images cannot establish series coverage.
- No unsupported-anatomy detector is claimed. DICOM Modality validation checks tag consistency, not modality ground truth. Confidence thresholds do not establish clinical safety.

## Provenance

`app/core/preprocessing.py` contains the nine training transforms extracted from Notebook 03 cells 5–10 and 20. The SPIDER sampling count is an explicit function argument instead of a notebook global. The series-selection wrapper adapts Notebook 04 cell 18 with additional validation. It does not silently select one series from mixed uploads. Quality thresholds from Notebook 05 are applied before inference; legitimate low-contrast images may be rejected. The deployment uses ten slices by default (training used five or ten), so raw-series sampling parity is not universal. Pixel-level regression tests use known development slices and the original sampling count.

`app/core/metadata.py` and `app/core/verification.py` reproduce Notebook 07 cells 14 and 16, with the frozen policy passed explicitly. Extra deployment warnings and conflict checks are distinct from the notebook-evaluated policy. Model weights are loaded from `models/final/`, verified against `artifact_manifest.csv`, with original class order, normalization, mean pooling, and temperatures. The metadata text is not used by the image model.

## Safety and limitations

Local demo only; bind to loopback. No authentication, TLS, production rate limiting, malware isolation or clinical workflow integration is included. Do not expose this server to the internet or use identifiable patient records. Uploads are transiently spooled by the multipart parser and copied to a temporary directory for decoding, then deleted; this is not a secure-erasure guarantee. Use only authorised de-identified samples. Payload and decoded-size limits reduce, but do not eliminate, denial-of-service risks. Never load untrusted Joblib files; the manifest detects corruption relative to the local manifest, not malicious replacement of the entire bundle.

Dataset-source confounding, small CT cohorts, limited scope and out-of-distribution overconfidence remain. The internal test macro F1 of 1.0 is not a claim about unseen hospitals.

## Testing status at handoff

Python syntax compilation and seven metadata/verification unit tests passed in the authoring environment. The medical preprocessing test module was skipped because pydicom and SimpleITK were unavailable there. Actual model binaries and raw files are present on the original development machine, not in this archive. Run the full local tests and model smoke test above before frontend integration. The API contract and model bundle have not been independently end-to-end validated in the authoring environment.
