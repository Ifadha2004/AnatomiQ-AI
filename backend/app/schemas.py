from typing import Literal
from pydantic import BaseModel


class AnalysisResult(BaseModel):
    prediction: str
    confidence: float
    probability_margin: float
    reported_anatomy: str | None
    metadata_available: bool
    review_status: Literal["manual_review", "image_only", "no_detected_conflict"]
    review_reasons: list[str]
    warnings: list[str]
    modality: Literal["xray", "ct", "mri"]
    input_format: Literal["dicom", "png", "mha"]
    modality_verified: bool
    requires_human_confirmation: bool
    metadata_prediction: str
    metadata_confidence: float
    image_probabilities: dict[str, float]
    metadata_probabilities: dict[str, float]
    body_part_examined: str | None
    user_reported_anatomy: str | None
    image_count: int
    original_instances: int
    previews: list[str]
    research_use_only: bool
    external_validation_completed: bool
