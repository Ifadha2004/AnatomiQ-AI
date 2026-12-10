"""Frozen review rules from Notebook 07, cell 16. Not clinical clearance."""
import numpy as np

# Notebook cell 16
def explicit_anatomy(value, modality):

    value = str(value).lower().strip()
    value = value.replace("_", " ").replace("-", " ")

    aliases = {
        "xray": {
            "chest": "chest",
            "thorax": "chest",
            "wrist": "wrist",
            "knee": "knee"
        },
        "ct": {
            "head": "brain",
            "brain": "brain",
            "chest": "thorax",
            "thorax": "thorax",
            "abdomen": "abdomen",
            "abdomen pelvis": "abdomen_pelvis",
            "abdomen and pelvis": "abdomen_pelvis"
        },
        "mri": {
            "head": "brain",
            "brain": "brain",
            "pelvis": "pelvis",
            "prostate": "pelvis",
            "lumbar spine": "lumbar_spine"
        }
    }

    return aliases.get(
        modality, {}
    ).get(value)

# Notebook cell 16
def verification_decision(
    image_probabilities,
    classes,
    metadata_prediction,
    body_part,
    series_description,
    modality,
    image_count,
    policy
):

    probabilities = np.asarray(
        image_probabilities,
        dtype=float
    )

    order = np.argsort(
        probabilities
    )[::-1]

    prediction = str(classes[order[0]])

    confidence = float(
        probabilities[order[0]]
    )

    margin = float(
        probabilities[order[0]]
        - probabilities[order[1]]
    )

    reasons = []

    body_part = str(body_part).strip().lower()

    series_description = (
        str(series_description).strip().lower()
    )

    missing_tokens = {
        "", "nan", "none", "null"
    }

    metadata_available = (
        body_part not in missing_tokens
        or series_description not in missing_tokens
    )

    reported_anatomy = explicit_anatomy(
        body_part,
        modality
    )

    if confidence < policy[
        "minimum_image_confidence"
    ]:

        reasons.append("Low image confidence")

    if margin < policy[
        "minimum_probability_margin"
    ]:

        reasons.append("Ambiguous anatomical prediction")

    if (
        modality in ["ct", "mri"]
        and image_count < policy[
            "minimum_volumetric_slices"
        ]
    ):

        reasons.append("Insufficient series coverage")

    if (
        reported_anatomy is not None
        and reported_anatomy != prediction
    ):

        reasons.append("Explicit anatomical metadata conflict")

    if (
        metadata_available
        and metadata_prediction != prediction
        and policy[
            "metadata_disagreement_review"
        ]
    ):

        reasons.append("Image and metadata model disagreement")

    if reasons:

        status = "manual_review"

    elif not metadata_available:

        status = "image_only"

    else:

        status = "no_detected_conflict"

    return {
        "prediction": prediction,
        "confidence": confidence,
        "probability_margin": margin,
        "reported_anatomy": reported_anatomy,
        "metadata_available": metadata_available,
        "review_status": status,
        "review_reasons": reasons
    }
