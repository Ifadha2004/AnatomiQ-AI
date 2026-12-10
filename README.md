# AnatomiQ-AI

**Intelligent anatomical recognition for heterogeneous medical imaging systems.**

AnatomiQ-AI is a medical imaging AI research prototype designed to identify anatomical body regions across X-ray, Computed Tomography (CT), and Magnetic Resonance Imaging (MRI).

The project investigates how image-based classification can complement unreliable or incomplete medical imaging metadata, supporting anatomical verification and uncertainty-aware decision-making.

Developed for the Shealth.AI HealthHack 2026 hackathon.

## Project Objectives

- Anatomical body-part recognition across three imaging modalities.
- Standardised preprocessing of DICOM, PNG and MHA medical images.
- Series-level anatomical classification for volumetric examinations.
- Comparison of image-based and metadata-based classification.
- Identification of contradictory or missing anatomical metadata.
- Patient-aware evaluation and calibrated confidence estimation.

## Dataset

The current expanded dataset contains:

| Metric | Value |
|---|---:|
| Processed images | 7,052 |
| Unique patient/case grouping keys | 1,991 |
| Processing units | 3,012 |
| Imaging modalities | 3 |
| Modality-specific anatomical classes | 10 |

### Anatomical Coverage

| Modality | Anatomical regions | Images |
|---|---|---:|
| X-ray | Chest, Wrist, Knee | 2,432 |
| CT | Brain, Thorax, Abdomen, Abdomen–Pelvis | 1,620 |
| MRI | Brain, Pelvis, Lumbar Spine | 3,000 |
| Total | 10 modality-specific classes | 7,052 |

The dataset was assembled from publicly accessible medical imaging collections, including Imaging Data Commons, CPAISD, SPIDER, GRAZPEDWRI-DX, Knee Osteoarthritis radiographs, and the Shenzhen chest X-ray collection.

Dataset V2 represents a 3.21-fold increase over the initial 2,195-image development dataset.

Final anatomical quality assessment, duplicate resolution, and patient-level partitioning remain in progress.

## Technical Approach

### Data Engineering

- Reproducible patient-aware sampling
- Selective archive extraction
- Verified DICOM acquisition
- Dataset versioning and integrity hashing
- Image quality auditing
- Exact and perceptual duplicate detection

### Image Preprocessing

- DICOM modality and VOI transformations
- Multi-window CT intensity representations
- MONOCHROME1 inversion
- Physical MRI orientation correction
- Representative volumetric slice selection
- Aspect-ratio-preserving image resizing

### Planned Machine Learning Pipeline

- Pretrained CNN feature extraction
- Modality-specific anatomical classification
- CT/MRI series-level feature aggregation
- Metadata-based classification baseline
- Confidence calibration and uncertainty analysis

## Project Structure

```text
AnatomiQ-AI/
├── notebooks/
│   ├── 01_dataset_discovery.ipynb
│   ├── 02_dataset_acquisition.ipynb
│   ├── 03_data_preprocessing.ipynb
│   └── 04_dataset_expansion.ipynb
├── src/
├── scripts/
├── models/
├── tests/
├── reports/
├── docs/
├── requirements-dev.txt
├── .gitignore
└── README.md
```

## Technology Stack

Python, PyTorch, NumPy, Pandas, Scikit-learn, pydicom, SimpleITK, Pillow, ImageHash, Matplotlib, Jupyter, and Imaging Data Commons.

## Development Status

- [x] Dataset discovery
- [x] Initial dataset acquisition
- [x] Medical image preprocessing
- [x] Dataset V1 preservation
- [x] Dataset V2 expansion
- [ ] Final quality assessment and duplicate resolution
- [ ] Patient-level partitioning
- [ ] Exploratory data analysis
- [ ] Image-based model development
- [ ] Metadata baseline
- [ ] Model evaluation and confidence calibration
- [ ] Application development
- [ ] Docker deployment

## Data Availability and Responsible Use

Medical images, patient-level manifests, and original dataset archives are not distributed through this repository.

Users must obtain the underlying datasets from their respective providers and comply with the applicable licensing, attribution and redistribution requirements.

Some released examination and case identifiers are used as patient-grouping proxies. These limitations will be considered during model evaluation.

AnatomiQ-AI is a research and engineering prototype. It is not a validated clinical diagnostic system and is not intended to replace professional medical judgement.