"""Local integration smoke test with real model files and development examinations.
Run from backend/ with the original project data available. No retraining or test tuning.
"""
import hashlib
from pathlib import Path
import io
import numpy as np
import pandas as pd
from PIL import Image
from fastapi.testclient import TestClient
from app.main import app
from app.config import PROJECT_ROOT
from app.core.preprocessing import preprocess_dicom, preprocess_png, preprocess_spider_volume, resize_image
import pydicom

manifest = pd.read_csv(PROJECT_ROOT / "data/versions/v2_validated/final_training_manifest.csv", keep_default_na=False, dtype={"sha256": str})
val = manifest.loc[manifest["split"].eq("val")].copy()


def raw_path(source):
    return PROJECT_ROOT / source.split("#sagittal=")[0]


def verify_slice(row):
    source = row.source_image
    path = raw_path(source)
    if "#sagittal=" in source:
        n = 10 if "processed_v2/" in row.image_path else 5
        results = preprocess_spider_volume(path, n=n)
        array = next(a for a, _, name in results if name.split("#sagittal=")[-1] == source.split("#sagittal=")[-1])
    elif path.suffix.lower() == ".png":
        array = preprocess_png(path)
    else:
        array = preprocess_dicom(pydicom.dcmread(path))
    actual = hashlib.sha256(np.asarray(resize_image(array)).tobytes()).hexdigest()
    if actual != row.sha256:
        raise AssertionError(f"Preprocessing mismatch for {row.modality}/{row.label}; investigate local dependencies or source transforms.")

# Check one original image from each available source/class combination.
parity_rows = val.groupby(["modality", "label", "source"], sort=False).head(1)
for row in parity_rows.itertuples(index=False):
    verify_slice(row)
print(f"Pixel-level preprocessing parity: {len(parity_rows)}/{len(parity_rows)} selected validation images.")

with TestClient(app) as client:
    assert client.get("/health").status_code == 200
    print("All six models and backbone loaded; health endpoint ready.")
    for modality in ["xray", "ct", "mri"]:
        subset = val[val["modality"].eq(modality)]
        if modality == "xray":
            row = subset[subset["source_image"].str.lower().str.endswith(".png")].iloc[0]
            chosen = [row.source_image]
            expected = row.label
        else:
            subset = subset[subset["dicom_modality"].isin(["CT", "MR"])]
            group = next(g for _, g in subset.groupby("unit_id") if len(g) >= 5)
            group = group.sort_values("slice_index")
            chosen = group["source_image"].tolist()
            expected = group.iloc[0]["label"]
        files = [("files", (f"sample_{i}{raw_path(source).suffix.lower()}", raw_path(source).read_bytes(), "application/octet-stream")) for i, source in enumerate(chosen)]
        response = client.post("/api/v1/analyze", data={"modality": modality}, files=files)
        if response.status_code != 200:
            raise AssertionError(f"{modality} API smoke test failed: {response.status_code} {response.text[:300]}")
        result = response.json()
        assert result["prediction"] == expected, f"{modality} API prediction differs from expected development label."
        assert abs(sum(result["image_probabilities"].values()) - 1) < 1e-5
        assert result["research_use_only"] and result["requires_human_confirmation"]
        assert result["previews"]
        print(f"{modality.upper()} API: expected={expected}, predicted={result['prediction']}, confidence={result['confidence']:.4f}, status={result['review_status']}")
        if modality == "xray":
            wrong = next(c for c in ["chest", "knee", "wrist"] if c != expected)
            conflict = client.post("/api/v1/analyze", data={"modality": "xray", "reported_body_part": wrong}, files=files)
            assert conflict.status_code == 200
            assert conflict.json()["review_status"] == "manual_review"
            print("Explicit user-supplied label conflict: review triggered.")
        elif modality == "ct":
            wrong_route = client.post("/api/v1/analyze", data={"modality": "mri"}, files=files)
            assert wrong_route.status_code == 422
            print("Wrong DICOM modality: rejected.")
    # Deliberately invalid image, no clinical data involved.
    buf = io.BytesIO()
    Image.new("L", (224, 224), 0).save(buf, format="PNG")
    response = client.post("/api/v1/analyze", data={"modality": "xray"}, files={"files": ("blank.png", buf.getvalue(), "image/png")})
    assert response.status_code == 422
    print("Blank image: rejected.")
print("LOCAL INTEGRATION SMOKE TEST PASSED")
