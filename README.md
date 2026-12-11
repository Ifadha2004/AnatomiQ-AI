
# AnatomiQ-AI

### Intelligent Anatomical Recognition & Verification

An AI-powered medical imaging research prototype developed for
the Middlesex University Dubai and Shealth.AI HealthHack 2026.

**Problem 01 — Body Part Recognition from Medical Images**

AnatomiQ-AI identifies anatomical regions directly from medical
images across X-ray, CT and MRI, while comparing image-based
predictions with available metadata to identify inconsistencies
and support uncertainty-aware anatomical verification.

## 1. Quick Start — Docker Deployment

### Prerequisites

- Docker Desktop or Docker Engine with Docker Compose
- Internet connection
- Available ports: 3000 and 8000
- ARM64-compatible environment for the published images

### Run the Application

Extract the submitted source code ZIP and open a terminal
inside the project directory.

Run:

```bash
docker compose pull
docker compose up -d --no-build
```

Alternatively, rebuild from the submitted source code:

```bash
docker compose up -d --build
```

The submitted code archive includes the trained model artifacts
under `models/final/`. No model retraining or training dataset
download is required for application inference.

### Access the Application

| Service | URL |
|---|---|
| Web Application | http://localhost:3000 |
| Backend API | http://localhost:8000 |
| API Documentation | http://localhost:8000/docs |
| Health Endpoint | http://localhost:8000/health |
| Model Information | http://localhost:8000/api/v1/model-info |

### Verify Deployment

```bash
docker compose ps
curl http://localhost:8000/health
```

Expected backend health response:

```json
{
  "status": "ready",
  "model_loaded": true,
  "device": "cpu"
}
```

Both frontend and backend containers should report healthy status.

### Stop the Application

```bash
docker compose down
```

### Troubleshooting

If port 3000 or 8000 is already occupied, stop the existing
development server before launching Docker Compose.

Inspect container logs using:

```bash
docker compose logs --tail=100
```

The published images target Linux ARM64. AMD64 compatibility
has not yet been independently verified. On an AMD64 machine,
building from the submitted source is an alternative to attempt,
subject to dependency compatibility.

## 2. Docker Hub Images

| Component | Image |
|---|---|
| Backend | `ifadhaimran/anatomiq-ai-backend:1.0.0` |
| Frontend | `ifadhaimran/anatomiq-ai-frontend:1.0.0` |

- Backend: https://hub.docker.com/r/ifadhaimran/anatomiq-ai-backend
- Frontend: https://hub.docker.com/r/ifadhaimran/anatomiq-ai-frontend

Both images have been published to Docker Hub and their remote
manifests verified.

Local ARM64 Docker Compose deployment, CPU inference and
container health checks were successfully tested.

## 3. Supported Anatomical Classes

| Modality | Anatomical regions |
|---|---|
| X-ray | Chest, Knee, Wrist |
| CT | Abdomen, Abdomen-Pelvis, Brain, Thorax |
| MRI | Brain, Lumbar Spine, Pelvis |

The system supports ten modality-specific anatomical classes.

## 4. Key Features

- AI-powered anatomical recognition across three modalities.
- DICOM, PNG and supported MHA image processing.
- Series-level classification for CT and MRI.
- Image-based and metadata-based classification.
- Calibrated confidence and probability distributions.
- Anatomical inconsistency detection.
- Uncertainty-aware manual review flags.
- Interactive medical image viewer.
- Session examination history and summary export.
- Model performance and evaluation dashboard.
- Input validation and research-use safety warnings.
- Containerised frontend and backend deployment.

## 5. Dataset

The dataset was assembled from publicly available medical
imaging collections.

### Final Validated Dataset

| Metric | Value |
|---|---:|
| Initially processed images | 7,052 |
| Final validated images | 6,780 |
| Patient/case grouping keys | 1,949 |
| Linked partition groups | 1,901 |
| Manifest processing units | 2,954 |
| Imaging modalities | 3 |
| Anatomical classes | 10 |
| Excluded images | 272 |

### Dataset Partitioning

| Split | Images | Manifest units | Patient/case keys |
|---|---:|---:|---:|
| Training | 4,764 | 2,077 | 1,367 |
| Validation | 998 | 439 | 291 |
| Testing | 1,018 | 438 | 291 |

Patient-aware partitioning, exact duplicate detection and
perceptual near-duplicate auditing were performed.

Some datasets use examination or case identifiers as
patient-grouping proxies.

### Dataset Sources

- NLM Shenzhen Chest X-ray Collection
- Knee Osteoarthritis / Osteoarthritis Initiative
- GRAZPEDWRI-DX
- CPAISD
- LIDC-IDRI
- Pancreas-CT
- CT Colonography
- ReMIND
- SPIDER
- PROSTATEx

Datasets were selected based on anatomical coverage, public
availability, supported imaging formats and grouping identifiers.

## 6. Image Preprocessing

The preprocessing pipeline includes:

- DICOM modality and VOI transformations.
- MONOCHROME1 intensity inversion.
- Modality-specific intensity normalisation.
- Multi-window CT intensity representations.
- MRI orientation handling for supported volumes.
- Representative CT and MRI slice selection.
- Aspect-ratio-preserving resizing to 224 x 224 pixels.
- Image quality and input validation.

## 7. Machine Learning Architecture

AnatomiQ-AI uses two complementary prediction pathways.

### Image-Based Classification

An ImageNet-pretrained ResNet-18 is used as a frozen
512-dimensional image feature extractor.

For CT and MRI, representative slice features are aggregated
using mean pooling to generate series-level representations.

Three modality-specific Logistic Regression classifiers
generate anatomical predictions.

### Metadata-Based Classification

Three separate Logistic Regression classifiers use available
metadata features, including:

- Series descriptions
- Image dimensions
- Pixel spacing
- Slice thickness
- Acquisition-related attributes

Text features are represented using TF-IDF, with numeric
imputation and scaling applied where appropriate.

### Confidence Calibration and Verification

Regularised temperature scaling was fitted on validation data.

The frozen review policy includes:

- Minimum image confidence: 90%
- Minimum probability margin: 20 percentage points
- Minimum volumetric slices: 3
- Metadata disagreement detection
- Human confirmation required for every prediction

## 8. Model Evaluation

### Internal Held-Out Test Results

| Modality | Prediction units | Image Macro F1 | Metadata Macro F1 |
|---|---:|---:|---:|
| X-ray | 359 | 1.0000 | 0.9931 |
| CT | 28 | 1.0000 | 1.0000 |
| MRI | 54 | 1.0000 | 1.0000 |
| Total | 441 | 1.0000 | 0.9979 |

The final evaluation contains 441 prediction units, using
image-level X-ray and series/volume-level CT and MRI evaluation.

All 441 internal image predictions were correct. Metadata
classifiers correctly predicted 439 of the 441 units.

These results describe the internal test cohort only and
must not be interpreted as clinical accuracy.

### Confidence Calibration

Expected Calibration Error decreased after temperature scaling
for both prediction pathways across all three modalities.

### External Exploratory Testing

Exploratory testing produced 6 correct predictions across
9 completed examinations against their intended labels.

External testing exposed domain-shift limitations, including
a knee X-ray incorrectly classified as Wrist with high confidence.

External source independence and anatomical coverage have
not been fully confirmed. These results are preliminary and
do not constitute formal independent clinical validation.

## 9. Saved Model Artifacts

The submitted code ZIP includes the complete inference bundle:

```text
models/final/
├── image_xray.joblib
├── image_ct.joblib
├── image_mri.joblib
├── metadata_xray.joblib
├── metadata_ct.joblib
├── metadata_mri.joblib
├── resnet18_backbone.pth
├── model_configuration.json
├── calibration_configuration.json
├── review_policy.json
└── artifact_manifest.csv
```

All ten model and configuration artifact hashes were verified
during the backend Docker image build.

The published backend image packages the required inference
artifacts. Model retraining is not required to use it.

## 10. Project Structure

```text
AnatomiQ-AI/
├── backend/
│   ├── app/
│   ├── tests/
│   ├── Dockerfile
│   ├── requirements.txt
│   └── requirements-docker.txt
├── frontend/
│   ├── src/
│   ├── public/
│   ├── Dockerfile
│   └── package.json
├── notebooks/
│   ├── 01_dataset_discovery.ipynb
│   ├── 02_dataset_acquisition.ipynb
│   ├── 03_data_preprocessing.ipynb
│   ├── 04_dataset_expansion.ipynb
│   ├── 05_data_validation_and_eda.ipynb
│   ├── 06_model_development.ipynb
│   └── 07_model_evaluation.ipynb
├── models/
│   └── final/
├── reports/
├── docs/
├── docker-compose.yml
├── .dockerignore
└── README.md
```

Saved model files are included in the submitted code ZIP and
backend container image rather than the GitHub repository.

## 11. Technology Stack

### Artificial Intelligence and Data Processing

- Python
- PyTorch and Torchvision
- Scikit-learn
- NumPy and Pandas
- pydicom
- SimpleITK
- Pillow
- Joblib

### Application Development

- Next.js
- React
- TypeScript
- Tailwind CSS
- FastAPI
- Uvicorn

### Deployment

- Docker
- Docker Compose
- Docker Hub
- Git and GitHub

## 12. Testing and Verification

Completed engineering checks include:

- 16/16 backend unit tests passed.
- 11/11 selected preprocessing parity checks passed.
- Frontend lint and TypeScript checks passed.
- Frontend production build completed.
- Model artifact integrity verified.
- Backend Docker CPU inference tested.
- Invalid medical image rejection tested.
- Both Docker containers successfully launched and healthy.
- Frontend HTTP availability verified.
- Both Docker Hub image manifests verified.

Independent clean-environment deployment and AMD64 compatibility
remain outstanding verification tasks.

## 13. Known Limitations

- Dataset-source confounding: nine of ten anatomical classes
  are primarily represented by a single source.
- Limited minority-class test cohorts, particularly CT.
- Patient identifiers are proxies in some datasets.
- Anatomical boundaries and scan coverage may overlap.
- Classification is restricted to the ten supported classes.
- High confidence does not guarantee prediction correctness.
- Dedicated out-of-distribution detection requires further work.
- Formal independent clinical validation has not been completed.

## 14. Responsible Use

AnatomiQ-AI is a research and engineering prototype.

It is not a medical diagnostic device and is not intended
to replace professional medical judgement.

Every prediction requires human confirmation.

Only authorised and appropriately de-identified medical
images should be uploaded.

Original medical datasets and patient-level manifests are
not distributed through the GitHub repository. Dataset users
must comply with applicable licensing, attribution and
redistribution requirements.

## 15. References and Acknowledgements

- He, K. et al. (2016). Deep Residual Learning for Image
  Recognition. CVPR.
- Guo, C. et al. (2017). On Calibration of Modern Neural
  Networks. ICML.
- NCI Imaging Data Commons:
  https://imaging.datacommons.cancer.gov/
- The Cancer Imaging Archive:
  https://www.cancerimagingarchive.net/
- DICOM Standard: https://www.dicomstandard.org/
- PyTorch: https://pytorch.org/
- Scikit-learn: https://scikit-learn.org/
- FastAPI: https://fastapi.tiangolo.com/
- Next.js: https://nextjs.org/
- Docker: https://www.docker.com/

ChatGPT was used to support development, debugging and
documentation. The project team is responsible for reviewing
and verifying the submitted implementation and results.

## 16. Repository

GitHub:
https://github.com/Ifadha2004/AnatomiQ-AI

Final deployment branch:
https://github.com/Ifadha2004/AnatomiQ-AI/tree/feature/docker-deployment

---

Developed for Shealth.AI HealthHack 2026.

Middlesex University Dubai | December 2026

AnatomiQ-AI — Research Use Only
