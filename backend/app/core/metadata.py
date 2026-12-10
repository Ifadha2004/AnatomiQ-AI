"""Metadata transformations from Notebook 07, cell 14."""
import numpy as np
import pandas as pd

numeric_columns = ["rows", "columns", "pixel_spacing_x", "pixel_spacing_y", "slice_thickness"]
text_columns = ["body_part_examined", "series_description"]

# Notebook cell 14
def prepare_metadata(frame):

    frame = frame.copy()

    for column in numeric_columns:

        if column not in frame.columns:
            frame[column] = np.nan

        frame[column] = pd.to_numeric(
            frame[column],
            errors="coerce"
        )

    for column in text_columns:

        if column not in frame.columns:
            frame[column] = ""

        frame[column] = (
            frame[column]
            .fillna("")
            .astype(str)
            .str.strip()
            .str.lower()
            .replace(["nan", "none", "null"], "")
        )

    frame["metadata_text"] = (
        frame["body_part_examined"]
        + " "
        + frame["series_description"]
    ).str.strip()

    frame["metadata_text"] = (
        frame["metadata_text"]
        .replace("", "missingmetadata")
    )

    return frame
