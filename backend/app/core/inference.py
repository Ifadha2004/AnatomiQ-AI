"""Restore trusted frozen artifacts and run calibrated, read-only inference."""
import base64
import csv
import hashlib
import io
import json
import threading
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
import sklearn
import torch
import torch.nn as nn
from scipy.special import softmax
from torchvision import models, transforms

from .examination import Examination
from .metadata import prepare_metadata
from .verification import explicit_anatomy, verification_decision


class InferenceEngine:
    def __init__(self, model_dir: Path, device: str = "auto"):
        self.model_dir = model_dir.resolve()
        self._verify_artifacts()
        self.config = self._json("model_configuration.json")
        self.calibration = self._json("calibration_configuration.json")
        self.policy = self._json("review_policy.json")
        if self.config["dataset_manifest_sha256"] != self.calibration["manifest_sha256"]:
            raise RuntimeError("Calibration and model dataset fingerprints differ.")
        if sklearn.__version__ != self.config["software_versions"]["scikit_learn"]:
            raise RuntimeError("scikit-learn version differs from the training environment; run the dependency setup script.")
        if device == "auto":
            device = "cuda" if torch.cuda.is_available() else "mps" if torch.backends.mps.is_available() else "cpu"
        self.device = torch.device(device)
        self.lock = threading.Lock()
        self.backbone = models.resnet18(weights=None)
        self.backbone.fc = nn.Identity()
        state = torch.load(self.model_dir / self.config["backbone_weights"], map_location="cpu", weights_only=True)
        self.backbone.load_state_dict(state, strict=True)
        self.backbone.requires_grad_(False).to(self.device).eval()
        self.transform = transforms.Compose([
            transforms.ToTensor(),
            transforms.Normalize(mean=self.config["normalisation_mean"], std=self.config["normalisation_std"]),
        ])
        self.image_models, self.metadata_models = {}, {}
        for modality in self.config["supported_modalities"]:
            cfg = self.config["models"][modality]
            image = joblib.load(self.model_dir / cfg["image_model"])
            metadata = joblib.load(self.model_dir / cfg["metadata_model"])
            if image["feature_dimension"] != 512 or image["aggregation"] != "mean":
                raise RuntimeError("Unexpected image model representation.")
            expected = cfg["classes"]
            for bundle in (image, metadata):
                if list(bundle["pipeline"].named_steps["classifier"].classes_) != expected:
                    raise RuntimeError("Class order mismatch in model bundle.")
            if self.calibration["models"][modality]["classes"] != expected:
                raise RuntimeError("Class order mismatch in calibration bundle.")
            self.image_models[modality] = image["pipeline"]
            self.metadata_models[modality] = metadata["pipeline"]

    def _json(self, name):
        return json.loads((self.model_dir / name).read_text())

    def _verify_artifacts(self):
        required = {"model_configuration.json", "calibration_configuration.json", "review_policy.json", "resnet18_backbone.pth"}
        required |= {f"{branch}_{modality}.joblib" for branch in ("image", "metadata") for modality in ("xray", "ct", "mri")}
        with (self.model_dir / "artifact_manifest.csv").open(newline="") as f:
            rows = list(csv.DictReader(f))
        if not required.issubset({r["file"] for r in rows}):
            raise RuntimeError("Artifact manifest is incomplete.")
        for row in rows:
            name = row["file"]
            if Path(name).name != name:
                raise RuntimeError("Unsafe model artifact path.")
            path = self.model_dir / name
            if hashlib.sha256(path.read_bytes()).hexdigest() != row["sha256"]:
                raise RuntimeError(f"Artifact hash mismatch: {name}")

    @staticmethod
    def _probabilities(pipeline, X, temperature):
        logits = np.asarray(pipeline.decision_function(X))
        if logits.ndim == 1:
            logits = np.column_stack([np.zeros_like(logits), logits])
        if not np.isfinite(logits).all() or not np.isfinite(temperature) or temperature <= 0:
            raise RuntimeError("Non-finite prediction or invalid temperature.")
        return softmax(logits / temperature, axis=1)[0]

    def embed(self, images):
        batch = torch.stack([self.transform(im) for im in images])
        with self.lock, torch.inference_mode():
            vectors = self.backbone(batch.to(self.device)).cpu().numpy()
        if not np.isfinite(vectors).all():
            raise RuntimeError("Non-finite CNN features.")
        return vectors.mean(axis=0, keepdims=True)

    @staticmethod
    def _preview(image):
        # First CT channel is the soft-tissue window. Other images are greyscale.
        buffer = io.BytesIO()
        image.getchannel(0).save(buffer, format="PNG")
        return "data:image/png;base64," + base64.b64encode(buffer.getvalue()).decode("ascii")

    def predict(self, examination: Examination, reported_body_part: str = "") -> dict:
        modality = examination.modality
        cfg = self.calibration["models"][modality]
        classes = cfg["classes"]
        image_pipeline = self.image_models[modality]
        metadata_pipeline = self.metadata_models[modality]
        vector = self.embed(examination.images)
        frame = prepare_metadata(pd.DataFrame([examination.metadata]))
        visual = self._probabilities(image_pipeline, vector, cfg["image_temperature"])
        meta = self._probabilities(metadata_pipeline, frame, cfg["metadata_temperature"])
        meta_prediction = classes[int(meta.argmax())]
        body_part = frame.iloc[0]["body_part_examined"]
        description = frame.iloc[0]["series_description"]
        decision = verification_decision(visual, classes, meta_prediction, body_part, description,
                                         modality, len(examination.images), self.policy)
        reasons = list(decision["review_reasons"])
        warnings = list(examination.warnings)
        # Additional deployment checks, separate from the frozen notebook policy.
        # Only exact aliases are interpreted; free text is never assumed to agree.
        if body_part and decision["reported_anatomy"] is None:
            warnings.append("BodyPartExamined could not be mapped to an exact supported anatomical class.")
            reasons.append("Unmapped anatomical metadata requires confirmation")
        if any(w.startswith(("Inconsistent", "Limited representative", "Physical slice")) for w in warnings):
            reasons.append("Series completeness or consistency requires review")
        if reported_body_part.strip():
            asserted = explicit_anatomy(reported_body_part, modality)
            if asserted is None:
                reasons.append("User-supplied anatomy is outside the recognised label mapping")
            elif asserted != decision["prediction"]:
                reasons.append("User-supplied anatomical label conflicts with image prediction")
        if not examination.modality_verified:
            warnings.append("Image modality is not independently verified. Human confirmation is required.")
        if not decision["metadata_available"]:
            warnings.append("No anatomical text available. Metadata model output uses acquisition attributes only.")
        warnings.append("Closed-set research prototype: unsupported anatomy may receive high confidence.")
        status = "manual_review" if reasons else decision["review_status"]
        return {
            **decision,
            "review_status": status,
            "review_reasons": reasons,
            "warnings": warnings,
            "modality": modality,
            "input_format": examination.input_format,
            "modality_verified": examination.modality_verified,
            "requires_human_confirmation": True,
            "metadata_prediction": meta_prediction,
            "metadata_confidence": float(meta.max()),
            "metadata_probabilities": dict(zip(classes, map(float, meta))),
            "image_probabilities": dict(zip(classes, map(float, visual))),
            "body_part_examined": body_part or None,
            "user_reported_anatomy": reported_body_part.strip() or None,
            "image_count": len(examination.images),
            "original_instances": examination.original_instances,
            "previews": [self._preview(im) for im in examination.images],
            "research_use_only": True,
            "external_validation_completed": False,
        }

    def info(self):
        return {
            "project": "AnatomiQ-AI",
            "version": self.config["version"],
            "device": str(self.device),
            "supported_classes": {m: cfg["classes"] for m, cfg in self.config["models"].items()},
            "review_policy": self.policy,
            "research_use_only": True,
            "external_validation_completed": False,
            "known_limitations": self.config["known_limitations"],
        }
