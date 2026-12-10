"""Validate one examination, then apply the training-derived transforms."""
from dataclasses import dataclass, field
from pathlib import Path

import numpy as np
import pydicom
import SimpleITK as sitk
from PIL import Image

from .preprocessing import (
    extract_metadata, order_dicom_series, preprocess_dicom, preprocess_png,
    preprocess_spider_volume, representative_indices, resize_image,
)

MODALITIES = {"CR": "xray", "DX": "xray", "XR": "xray", "CT": "ct", "MR": "mri"}
MAX_PIXELS = 16_777_216
MAX_VOXELS = 80_000_000
MIN_STD = 10.0
SCOUT_TERMS = ("scout", "localizer", "localiser", "topogram")


class InputError(ValueError):
    """Safe, user-facing input rejection."""


@dataclass
class Examination:
    modality: str
    images: list[Image.Image]
    metadata: dict
    input_format: str
    modality_verified: bool
    warnings: list[str] = field(default_factory=list)
    original_instances: int = 1


def quality_passes(image: Image.Image) -> bool:
    pixels = np.asarray(image, dtype=np.float32)
    return bool(pixels.shape == (224, 224, 3)
                and np.isfinite(pixels).all()
                and pixels.std(axis=(0, 1)).max() >= MIN_STD
                and (pixels <= 2).mean() <= .95
                and (pixels >= 253).mean() <= .95)


def _checked_image(array):
    image = resize_image(array)
    if not quality_passes(image):
        raise InputError("Image failed basic intensity/quality checks.")
    return image


def _validate_header(ds):
    tag = str(ds.get("Modality", "")).upper()
    if tag not in MODALITIES:
        raise InputError("Unsupported or missing DICOM modality.")
    if int(ds.get("NumberOfFrames", 1)) != 1:
        raise InputError("Enhanced or multi-frame DICOM is not supported.")
    if int(ds.get("SamplesPerPixel", 1)) != 1:
        raise InputError("Only monochrome DICOM images are supported.")
    if str(ds.get("PhotometricInterpretation", "")) not in {"MONOCHROME1", "MONOCHROME2"}:
        raise InputError("Unsupported DICOM photometric interpretation.")
    rows, cols = int(ds.get("Rows", 0)), int(ds.get("Columns", 0))
    if rows < 1 or cols < 1 or rows * cols > MAX_PIXELS:
        raise InputError("Invalid or oversized DICOM dimensions.")
    if not all(str(ds.get(k, "")).strip() for k in ("SeriesInstanceUID", "StudyInstanceUID", "SOPInstanceUID")):
        raise InputError("DICOM study, series and instance identifiers are required.")
    if MODALITIES[tag] in {"ct", "mri"}:
        description = str(ds.get("SeriesDescription", "")).lower()
        image_type = str(ds.get("ImageType", "")).lower()
        if any(term in description or term in image_type for term in SCOUT_TERMS):
            raise InputError("Scout/localizer images are not supported.")
    return MODALITIES[tag]


def _check_series(records):
    # Reject mixed patient, study, series, modality, geometry or image size.
    # Missing PatientID is allowed only because study/series identity is checked.
    for key in ("PatientID", "StudyInstanceUID", "SeriesInstanceUID", "Modality", "Rows", "Columns"):
        values = {str(ds.get(key, "")) for _, ds in records}
        if len(values) != 1:
            raise InputError("Mixed DICOM examinations or inconsistent geometry.")
    for key in ("ImageOrientationPatient", "PixelSpacing"):
        values = [ds.get(key) for _, ds in records]
        present = [np.asarray(v, dtype=float) for v in values if v is not None]
        if present and (len(present) != len(values) or any(
                a.shape != present[0].shape or not np.allclose(a, present[0], atol=1e-4, rtol=1e-4)
                for a in present)):
            raise InputError("Inconsistent DICOM orientation or pixel spacing.")
    positions = [ds.get("ImagePositionPatient") for _, ds in records]
    orientation = records[0][1].get("ImageOrientationPatient")
    if orientation is not None and all(p is not None for p in positions):
        axes = np.asarray(orientation, dtype=float)
        normal = np.cross(axes[:3], axes[3:])
        if np.linalg.norm(normal) < .9:
            raise InputError("Invalid DICOM orientation.")
        projected = sorted(float(np.dot(np.asarray(p, dtype=float), normal)) for p in positions)
        if len(projected) > 1 and np.min(np.diff(projected)) < 1e-4:
            raise InputError("Repeated slice positions; select one acquisition/series.")


def prepare_dicom(paths: list[Path], requested: str, target: int = 10) -> Examination:
    records = []
    seen = set()
    try:
        for path in paths:
            ds = pydicom.dcmread(path, stop_before_pixels=True)
            actual = _validate_header(ds)
            if actual != requested:
                raise InputError("Selected modality conflicts with the DICOM Modality tag.")
            sop = str(ds.SOPInstanceUID)
            if sop in seen:
                # Do not silently accept an ambiguous duplicate instance.
                raise InputError("Repeated DICOM instance UID; remove duplicate files.")
            seen.add(sop)
            records.append((path, ds))
        if not records:
            raise InputError("No DICOM instances were supplied.")
        _check_series(records)
    except InputError:
        raise
    except Exception as exc:
        raise InputError("Unable to read or validate DICOM headers.") from exc

    if requested == "xray" and len(records) != 1:
        raise InputError("Upload exactly one X-ray per prediction.")
    if requested != "xray" and len(records) < 3:
        raise InputError("At least three unique CT/MRI slices are required.")

    warnings = []
    if requested != "xray" and (records[0][1].get("ImageOrientationPatient") is None or
                                  any(ds.get("ImagePositionPatient") is None for _, ds in records)):
        warnings.append("Physical slice ordering unavailable; using InstanceNumber fallback.")
        numbers = [ds.get("InstanceNumber") for _, ds in records]
        if any(v is None for v in numbers) or len(set(map(str, numbers))) != len(numbers):
            raise InputError("Cannot reliably order volumetric slices.")
        records = sorted(records, key=lambda item: int(item[1].InstanceNumber))
    else:
        records = order_dicom_series(records) if requested != "xray" else records

    # Notebook 04 cell 18: select central 15–85% slices, nearest valid fallback.
    targets = representative_indices(len(records), target) if requested != "xray" else [0]
    used, rejected, selected = set(), set(), []
    for t in targets:
        candidates = sorted(range(len(records)), key=lambda i: (abs(i - t), i))
        for i in candidates:
            if i in used or i in rejected:
                continue
            try:
                ds = pydicom.dcmread(records[i][0])
                image = _checked_image(preprocess_dicom(ds))
                metadata = extract_metadata(ds)
                selected.append((i, image, metadata))
                used.add(i)
                break
            except Exception:
                rejected.add(i)
    minimum = 1 if requested == "xray" else 3
    if len(selected) < minimum:
        raise InputError("Insufficient readable, valid representative images; compressed DICOM may require an additional decoder.")
    if rejected:
        warnings.append(f"{len(rejected)} candidate slice(s) failed decoding or quality checks.")
    if requested != "xray" and len(selected) < min(5, target):
        warnings.append("Limited representative slice coverage compared with training data.")
    selected.sort(key=lambda row: row[0])
    # Metadata disagreements within a series should not be hidden by first-slice selection.
    for key in ("body_part_examined", "series_description"):
        if len({str(ds.get('BodyPartExamined' if key == 'body_part_examined' else 'SeriesDescription', ''))
                for _, ds in records}) > 1:
            warnings.append(f"Inconsistent {key} across submitted DICOM instances.")
    return Examination(requested, [item[1] for item in selected], selected[0][2],
                       "dicom", True, warnings, len(records))


def prepare_png(path: Path, requested: str) -> Examination:
    if requested != "xray":
        raise InputError("PNG uploads are supported for X-ray only. CT needs DICOM intensity windows; MRI needs a series or supported MHA volume.")
    try:
        with Image.open(path) as image:
            if image.format != "PNG" or image.width * image.height > MAX_PIXELS:
                raise InputError("Invalid or oversized PNG.")
            # Preserve the pixel representation used during training,
            # including palette-indexed Shenzhen X-rays.
            pixels = np.asarray(image)
            if pixels.dtype.kind not in {"b", "u", "i"}:
                raise InputError("Unsupported PNG pixel data type.")
            valid_dimensions = (
                pixels.ndim == 2
                or (pixels.ndim == 3 and pixels.shape[-1] in {3, 4})
            )
            if not valid_dimensions:
                raise InputError("Unsupported PNG pixel dimensions.")
        array = preprocess_png(path)
        result = _checked_image(array)
    except InputError:
        raise
    except Exception as exc:
        raise InputError("Unable to decode or normalise PNG.") from exc
    return Examination(requested, [result], {"rows": array.shape[0], "columns": array.shape[1]},
                       "png", False, ["Modality is user-declared; PNG has no verified DICOM modality."])


def _check_mha_header(path: Path):
    # Only embedded LOCAL data. No .mhd, LIST or external payload paths.
    fields = {}
    with path.open("rb") as f:
        for _ in range(128):
            line = f.readline(8193)
            if not line or len(line) > 8192:
                break
            try:
                line = line.decode("ascii").strip()
            except UnicodeDecodeError:
                break
            if "=" not in line:
                continue
            key, value = map(str.strip, line.split("=", 1))
            if key in fields:
                raise InputError("Repeated MHA header field.")
            fields[key] = value
            if key == "ElementDataFile":
                break
    if fields.get("ElementDataFile") != "LOCAL":
        raise InputError("Only self-contained MHA volumes with LOCAL data are accepted.")
    try:
        dims = [int(v) for v in fields.get("DimSize", "").split()]
        if (fields.get("NDims") != "3" or len(dims) != 3 or min(dims) < 1
                or np.prod(dims, dtype=object) > MAX_VOXELS
                or int(fields.get("ElementNumberOfChannels", "1")) != 1):
            raise ValueError
    except ValueError as exc:
        raise InputError("Invalid or oversized MHA volume.") from exc


def prepare_mha(path: Path, requested: str, target: int = 10) -> Examination:
    if requested != "mri":
        raise InputError("MHA input is supported only for SPIDER-like sagittal lumbar MRI volumes.")
    _check_mha_header(path)
    try:
        reader = sitk.ImageFileReader()
        reader.SetFileName(str(path))
        reader.ReadImageInformation()
        if reader.GetDimension() != 3 or np.prod(reader.GetSize(), dtype=object) > MAX_VOXELS:
            raise InputError("Invalid or oversized MRI volume.")
        results = preprocess_spider_volume(path, n=target)
        selected = [(resize_image(a), m) for a, m, _ in results]
        selected = [(im, m) for im, m in selected if quality_passes(im)]
        if len(selected) < 3:
            raise InputError("Insufficient valid sagittal MRI slices.")
    except InputError:
        raise
    except Exception as exc:
        raise InputError("Unable to process the MRI volume.") from exc
    return Examination(requested, [im for im, _ in selected], selected[0][1], "mha", False,
                       ["MHA preprocessing assumes SPIDER-like sagittal lumbar MRI; modality and anatomical scope require human confirmation."], 1)


def prepare_examination(paths: list[Path], modality: str, target: int = 10) -> Examination:
    if modality not in {"xray", "ct", "mri"}:
        raise InputError("Select xray, ct or mri.")
    if not paths:
        raise InputError("Upload at least one file.")
    suffixes = {p.suffix.lower() for p in paths}
    if suffixes == {".png"} and len(paths) == 1:
        return prepare_png(paths[0], modality)
    if suffixes == {".mha"} and len(paths) == 1:
        return prepare_mha(paths[0], modality, target)
    if suffixes <= {".dcm", ".dicom", ""}:
        return prepare_dicom(paths, modality, target)
    raise InputError("Upload one PNG, one self-contained MHA, or one DICOM series; mixed formats and archives are not supported.")
