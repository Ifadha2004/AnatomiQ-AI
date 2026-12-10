import numpy as np
import pandas as pd
from app.core.metadata import prepare_metadata
from app.core.verification import explicit_anatomy, verification_decision

POLICY = {"minimum_image_confidence": .90, "minimum_probability_margin": .20,
          "minimum_volumetric_slices": 3, "metadata_disagreement_review": True}


def decide(p=(.98, .01, .01), body="chest", meta="chest", text="", count=1):
    return verification_decision(p, ["chest", "knee", "wrist"], meta, body, text, "xray", count, POLICY)


def test_metadata_preparation():
    frame = prepare_metadata(pd.DataFrame([{"rows": "512", "columns": "bad", "body_part_examined": " CHEST ", "series_description": None}]))
    assert frame.loc[0, "rows"] == 512
    assert np.isnan(frame.loc[0, "columns"])
    assert frame.loc[0, "metadata_text"] == "chest"


def test_missing_metadata():
    assert prepare_metadata(pd.DataFrame([{}])).loc[0, "metadata_text"] == "missingmetadata"
    assert decide(body="", meta="knee")["review_status"] == "image_only"


def test_explicit_conflict_even_when_models_agree():
    result = decide(body="knee")
    assert result["review_status"] == "manual_review"
    assert "Explicit anatomical metadata conflict" in result["review_reasons"]


def test_low_confidence():
    assert decide(p=(.70, .20, .10))["review_status"] == "manual_review"


def test_metadata_disagreement():
    assert decide(meta="knee")["review_status"] == "manual_review"


def test_agreement_not_clinical_clearance():
    assert decide()["review_status"] == "no_detected_conflict"


def test_aliases():
    assert explicit_anatomy("abdomen-pelvis", "ct") == "abdomen_pelvis"
    assert explicit_anatomy("PANCREAS", "ct") is None
    assert explicit_anatomy("elbow", "xray") is None
