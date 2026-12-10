"""Training-derived transforms from Notebook 03; no acquisition or export side effects.
SPIDER sampling count is explicitly passed rather than stored in notebook globals.
"""
import numpy as np
import pydicom
import SimpleITK as sitk
from PIL import Image, ImageOps
from pydicom.pixels import apply_modality_lut, apply_voi_lut

IMAGE_SIZE = 224

# Notebook cell 5
def normalise_image(image, valid_mask=None):

    image = np.asarray(image, dtype=np.float32)

    valid = np.isfinite(image)

    if valid_mask is not None:
        valid &= valid_mask

    if not valid.any():
        raise ValueError("No valid image pixels")

    values = image[valid]

    low, high = np.percentile(values, [1, 99])

    if high <= low:
        low, high = values.min(), values.max()

    if high <= low:
        raise ValueError("Constant intensity image")

    result = np.clip(
        (image - low) / (high - low),
        0, 1
    )

    result[~valid] = 0

    return result

# Notebook cell 6
def ct_window(image, centre, width):

    lower = centre - width / 2
    upper = centre + width / 2

    return np.clip(
        (image - lower) / (upper - lower),
        0, 1
    )

# Notebook cell 6
def preprocess_dicom(ds):

    raw = ds.pixel_array

    if raw.ndim != 2:
        raise ValueError("Unsupported DICOM dimensions")

    image = apply_modality_lut(
        raw, ds
    ).astype(np.float32)

    valid = np.isfinite(image)

    padding = ds.get("PixelPaddingValue")

    if padding is not None:

        limit = ds.get("PixelPaddingRangeLimit", padding)
        lower, upper = sorted([padding, limit])

        valid &= ~(
            (raw >= lower) & (raw <= upper)
        )

    if not valid.any():
        raise ValueError("No valid DICOM pixels")

    if np.ptp(image[valid]) <= 0:
        raise ValueError("Constant intensity DICOM")

    modality = str(ds.get("Modality", ""))

    if modality == "CT":

        channels = [
            ct_window(image, 40, 400),
            ct_window(image, -600, 1500),
            ct_window(image, 400, 1800)
        ]

        result = np.stack(channels, axis=-1)

    else:

        result = normalise_image(image, valid)

        # Apply VOI LUT only when the transformation
        # retains adequate image contrast.
        if modality in ["CR", "DX", "XR"]:

            try:

                transformed = apply_voi_lut(
                    apply_modality_lut(raw, ds),
                    ds
                ).astype(np.float32)

                values = transformed[valid]

                saturation = (
                    (values == values.min()).mean()
                    + (values == values.max()).mean()
                )

                if (
                    np.isfinite(values).all()
                    and np.ptp(values) > 0
                    and saturation < 0.50
                ):
                    result = normalise_image(
                        transformed, valid
                    )

            except Exception:
                pass

        result = np.repeat(
            result[..., None], 3, axis=-1
        )

    if ds.get("PhotometricInterpretation") == "MONOCHROME1":
        result = 1 - result

    result[~valid] = 0

    return result

# Notebook cell 7
def preprocess_png(path):

    with Image.open(path) as image:
        array = np.asarray(image)

    if array.ndim == 3:

        array = array[..., :3].astype(
            np.float32
        ).mean(axis=-1)

    if array.ndim != 2:
        raise ValueError("Unsupported PNG dimensions")

    array = normalise_image(array)

    return np.repeat(
        array[..., None], 3, axis=-1
    )

# Notebook cell 7
def resize_image(array):

    array = np.clip(array, 0, 1)

    image = Image.fromarray(
        np.round(array * 255).astype(np.uint8)
    ).convert("RGB")

    image = ImageOps.contain(
        image,
        (IMAGE_SIZE, IMAGE_SIZE),
        method=Image.Resampling.BILINEAR
    )

    canvas = Image.new(
        "RGB",
        (IMAGE_SIZE, IMAGE_SIZE),
        color=(0, 0, 0)
    )

    offset = (
        (IMAGE_SIZE - image.width) // 2,
        (IMAGE_SIZE - image.height) // 2
    )

    canvas.paste(image, offset)

    return canvas

# Notebook cell 8
def representative_indices(count, n=5):

    if count <= 0:
        raise ValueError("Empty image series")

    if count <= n:
        return np.arange(count)

    return np.unique(
        np.round(
            np.linspace(
                0.15 * (count - 1),
                0.85 * (count - 1),
                n
            )
        ).astype(int)
    )

# Notebook cell 8
def order_dicom_series(records):

    try:

        orientation = np.asarray(
            records[0][1].ImageOrientationPatient,
            dtype=float
        )

        normal = np.cross(
            orientation[:3],
            orientation[3:]
        )

        return sorted(
            records,
            key=lambda item: np.dot(
                np.asarray(
                    item[1].ImagePositionPatient,
                    dtype=float
                ),
                normal
            )
        )

    except (AttributeError, ValueError, TypeError):

        return sorted(
            records,
            key=lambda item: int(
                item[1].get("InstanceNumber", 0)
            )
        )

# Notebook cell 10
def extract_metadata(ds):

    spacing = ds.get("PixelSpacing", [])

    return {
        "dicom_modality": str(ds.get("Modality", "")),
        "body_part_examined": str(
            ds.get("BodyPartExamined", "")
        ),
        "series_description": str(
            ds.get("SeriesDescription", "")
        ),
        "rows": ds.get("Rows"),
        "columns": ds.get("Columns"),
        "pixel_spacing_x": (
            float(spacing[0]) if len(spacing) >= 2 else None
        ),
        "pixel_spacing_y": (
            float(spacing[1]) if len(spacing) >= 2 else None
        ),
        "slice_thickness": (
            float(ds.SliceThickness)
            if ds.get("SliceThickness") is not None
            else None
        ),
        "photometric_interpretation": str(
            ds.get("PhotometricInterpretation", "")
        ),
        "manufacturer": str(
            ds.get("Manufacturer", "")
        )
    }

# Notebook cell 20
def preprocess_spider_volume(path, n=10):

    volume = sitk.ReadImage(str(path))

    if volume.GetDimension() != 3:
        raise ValueError("Expected a 3D MRI volume")

    # Standardise physical orientation
    volume = sitk.DICOMOrient(volume, "LPS")

    array = sitk.GetArrayFromImage(volume)

    sx, sy, sz = volume.GetSpacing()

    # Sagittal slices are perpendicular to the L-R axis
    indices = representative_indices(
        array.shape[2],
        n
    )

    results = []

    for index in indices:

        image = array[:, :, index]

        rows, columns = image.shape

        image = normalise_image(image)

        # Preserve physical anatomical proportions
        physical_height = rows * sz
        physical_width = columns * sy

        scale = IMAGE_SIZE / max(
            physical_height,
            physical_width
        )

        new_height = max(
            1, round(physical_height * scale)
        )

        new_width = max(
            1, round(physical_width * scale)
        )

        resized = Image.fromarray(
            image.astype(np.float32)
        ).resize(
            (new_width, new_height),
            Image.Resampling.BILINEAR
        )

        image = np.asarray(
            resized,
            dtype=np.float32
        )

        image = np.repeat(
            image[..., None],
            3,
            axis=-1
        )

        metadata = {
            "rows": rows,
            "columns": columns,
            "pixel_spacing_x": sy,
            "pixel_spacing_y": sz,
            "slice_spacing": sx,
            "slice_thickness": None
        }

        results.append((
            image,
            metadata,
            f"{path}#sagittal={index}"
        ))

    return results
