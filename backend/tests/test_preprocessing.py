import numpy as np
import pytest
from PIL import Image

pydicom = pytest.importorskip("pydicom")
pytest.importorskip("SimpleITK")
from pydicom.dataset import FileDataset, FileMetaDataset
from pydicom.uid import ExplicitVRLittleEndian, generate_uid, CTImageStorage
from app.core.preprocessing import preprocess_dicom, resize_image, representative_indices, normalise_image
from app.core.examination import InputError, prepare_examination


def dicom(path, modality="CT", uid=None, study=None, z=0, inverted=False, patient="synthetic"):
    meta = FileMetaDataset()
    meta.TransferSyntaxUID = ExplicitVRLittleEndian
    meta.MediaStorageSOPClassUID = CTImageStorage
    meta.MediaStorageSOPInstanceUID = generate_uid()
    ds = FileDataset(str(path), {}, file_meta=meta, preamble=b"\x00" * 128)
    ds.SOPClassUID = meta.MediaStorageSOPClassUID
    ds.SOPInstanceUID = meta.MediaStorageSOPInstanceUID
    ds.SeriesInstanceUID = uid or generate_uid()
    ds.StudyInstanceUID = study or generate_uid()
    ds.PatientID = patient
    ds.Modality = modality
    ds.Rows = ds.Columns = 64
    ds.SamplesPerPixel = 1
    ds.PhotometricInterpretation = "MONOCHROME1" if inverted else "MONOCHROME2"
    ds.BitsAllocated = 16
    ds.BitsStored = 16
    ds.HighBit = 15
    ds.PixelRepresentation = 1
    ds.ImageOrientationPatient = [1, 0, 0, 0, 1, 0]
    ds.ImagePositionPatient = [0, 0, z]
    ds.InstanceNumber = z + 1
    ds.PixelSpacing = [1, 1]
    ds.SliceThickness = 1
    ds.RescaleIntercept = 0
    ds.RescaleSlope = 1
    ds.PixelData = np.linspace(-900, 1000, 4096).reshape(64, 64).astype("<i2").tobytes()
    ds.save_as(path, enforce_file_format=True)
    return ds


def test_representative_sampling():
    assert representative_indices(100, 5).tolist() == [15, 32, 50, 67, 84]
    assert len(representative_indices(100, 10)) == 10


def test_ct_windows_and_padding(tmp_path):
    ds = dicom(tmp_path / "scan.dcm")
    arr = preprocess_dicom(ds)
    assert arr.shape == (64, 64, 3)
    assert not np.allclose(arr[..., 0], arr[..., 1])
    assert resize_image(arr).size == (224, 224)


def test_inversion(tmp_path):
    ds = dicom(tmp_path / "scan.dcm", modality="MR")
    a = preprocess_dicom(ds)
    ds.PhotometricInterpretation = "MONOCHROME1"
    b = preprocess_dicom(ds)
    assert np.allclose(a + b, 1)


def test_wrong_modality_rejected(tmp_path):
    p = tmp_path / "scan.dcm"
    dicom(p)
    with pytest.raises(InputError, match="conflicts"):
        prepare_examination([p], "mri")


def test_mixed_series_rejected(tmp_path):
    paths = [tmp_path / f"{i}.dcm" for i in range(3)]
    for i, p in enumerate(paths):
        dicom(p, z=i)
    with pytest.raises(InputError, match="Mixed"):
        prepare_examination(paths, "ct")


def test_valid_series(tmp_path):
    uid, study = generate_uid(), generate_uid()
    paths = [tmp_path / f"{i}.dcm" for i in range(5)]
    for i, p in enumerate(paths):
        dicom(p, uid=uid, study=study, z=i)
    result = prepare_examination(list(reversed(paths)), "ct")
    assert result.modality_verified
    assert len(result.images) == 5


def test_blank_png_rejected(tmp_path):
    p = tmp_path / "blank.png"
    Image.new("L", (224, 224), 0).save(p)
    with pytest.raises(InputError):
        prepare_examination([p], "xray")


def test_png_only_xray(tmp_path):
    p = tmp_path / "synthetic.png"
    Image.fromarray(np.tile(np.arange(224, dtype=np.uint8), (224, 1))).save(p)
    assert prepare_examination([p], "xray").input_format == "png"
    with pytest.raises(InputError):
        prepare_examination([p], "ct")


def test_external_mha_rejected(tmp_path):
    p = tmp_path / "bad.mha"
    p.write_text("NDims = 3\nDimSize = 4 4 4\nElementDataFile = external.raw\n")
    with pytest.raises(InputError, match="LOCAL"):
        prepare_examination([p], "mri")
