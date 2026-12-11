# AnatomiQ AI | Phase 04 handover
**Owner:** ML/evaluation teammate · **Baseline:** feature/frontend · **Scope:** Phase 04B and 04C

## 1. Current status and responsibilities
Phase 01–03 frontend UI/build and Phase 04A analytics infrastructure have passed local lint, TypeScript and production build checks. Actual medical inference and scientific results integration are still pending. Phase 04A reads `frontend/src/data/evaluation/model-evaluation.json` through `frontend/src/lib/evaluation/loader.ts` and validates it using `frontend/src/lib/schemas/evaluation.ts`. Do not replace the dashboard or modify the backend merely to serve static metrics. The notebooks supplied to the frontend developer contain code but no saved execution results.

Own the evaluation JSON, importer, performance components (if necessary) and overview Macro-F1 integration. The frontend developer owns Phase 05 history, result exports, About & AI Safety and header refinements. Avoid concurrent edits to the same files. Coordinate any additional changes.

## 2. Obtain the shared baseline
From a clean local repository (commit or stash your own work first):
```bash
git fetch origin
git switch -c feature/evaluation-integration origin/feature/frontend
cd frontend
npm ci
cd ..
```
If the branch already exists, switch to it rather than recreating it. Record `git rev-parse HEAD`. Ensure `frontend/scripts/import_evaluation.py` exists; the frontend developer should commit the supplied script with the baseline. Do not commit credentials, medical files, patient-level outputs, datasets or model weights.

## 3. Collect aggregate evaluation exports
Use existing final exports from notebooks 05 and 07, ideally from the exact deployed model bundle. From `data/evaluation/` the importer requires:
- `final_evaluation_summary.json`
- `xray_image_confusion_matrix.csv`, `xray_metadata_confusion_matrix.csv`
- `ct_image_confusion_matrix.csv`, `ct_metadata_confusion_matrix.csv`
- `mri_image_confusion_matrix.csv`, `mri_metadata_confusion_matrix.csv`

For dataset charts, also provide `data/versions/v2_validated/validation_summary.json` and `partition_summary.csv`. Their manifest hash must match the evaluation summary. Optional: `presentation_metrics.csv`, `image_test_results.csv`, `metadata_test_results.csv`, `image_per_class_results.csv`, `image_validation_calibration.csv`, `metadata_validation_calibration.csv`, `selective_prediction_results.csv`, `verification_summary.csv`, and `data/features/source_only_diagnostic.csv` for independent cross-checks. Do not send prediction-level CSVs containing patient keys. Keep aggregate inputs local, outside `public/`.

Verify that the evaluated weights/configuration correspond to the deployed model bundle; API version 1.0.0 alone is not proof. Record the bundle identifier/hash and dataset manifest hash in the PR description. Never tune thresholds or model selection using held-out test data.

## 4. Optional reliability-bin export
Notebook 07 saves reliability plots but not numerical bins. If its evaluation session is still available, run this cell AFTER both probability dictionaries and `test_metadata` are defined. Use each branch's own label ordering. Verify prediction IDs align before comparing cohorts. No retraining is necessary merely to export existing arrays.
```python
import json
bins_export = {}
for modality in MODALITIES:
    bins_export[modality] = {}
    for branch, store, records in [
        ('image', image_test_probabilities, test_records),
        ('metadata', metadata_test_probabilities, test_metadata),
    ]:
        y = records.loc[records['modality'].eq(modality), 'label'].to_numpy()
        values = store[modality]
        bins_export[modality][branch] = {}
        for name, key in [('uncalibrated', 'original'), ('calibrated', 'calibrated')]:
            _, bins = expected_calibration_error(y, values[key], values['classes'])
            bins_export[modality][branch][name] = bins[['confidence','accuracy','count']].rename(columns={'count':'support'}).to_dict('records')
with open(EVALUATION / 'dashboard_calibration_bins.json', 'w') as f:
    json.dump(bins_export, f, indent=2)
```
If unavailable, leave reliability curves empty. ECE and Brier still come from the aggregate summary; do not estimate bins from a chart or substitute validation bins for test bins.

## 5. Run the importer from repository root
```bash
python3 frontend/scripts/import_evaluation.py --help
python3 frontend/scripts/import_evaluation.py \
  --evaluation data/evaluation \
  --validated data/versions/v2_validated \
  --output frontend/src/data/evaluation/model-evaluation.json
```
Adjust directory arguments to actual local locations. Omit `--validated` if those files are unavailable; dataset charts remain empty. Importer uses Python standard library. It checks matrix labels/counts, supports, accuracy, macro F1, image per-class metrics, optional calibration ECE and manifest consistency. It derives pooled known-modality metrics across ten modality-qualified classes. It does not establish model provenance or cohort identity from counts alone. If it fails, investigate discrepancies against the notebook and original exports; do not relax tolerances or fabricate numbers to make the import pass. The importer has not been tested against the actual final exports yet.

## 6. Connect the overview metric (only if not already implemented)
In `frontend/src/app/(workspace)/page.tsx` add:
```tsx
import { loadEvaluation } from "@/lib/evaluation/loader";
const evaluationResult = loadEvaluation(); // place after all imports, outside component
```
Inside `OverviewPage`, after `modelInfo` is defined:
```tsx
const evaluation = evaluationResult.success ? evaluationResult.data : null;
const macroF1 = evaluation?.model_version &&
  evaluation.model_version === modelInfo?.version
  ? evaluation.overall.image?.metrics.macro_f1 ?? null
  : null;
```
Replace the existing Macro F1 card (retain existing `formatPercentage` import):
```tsx
<MetricCard
  title="Macro F1-score"
  value={macroF1 !== null ? formatPercentage(macroF1) : "—"}
  description={macroF1 !== null
    ? "Internal test · Known modality"
    : "Awaiting matching evaluation data"}
  icon={ChartNoAxesCombined}
/>
```
Only enable after bundle provenance confirmed. The aggregate is derived from block-diagonal modality matrices, not automatic modality recognition; CT brain and MRI brain are distinct labels. Do not call this external clinical accuracy.

## 7. Verification checklist
Start backend from root: `source .venv/bin/activate`, `cd backend`, `python -m uvicorn app.main:app --host 127.0.0.1 --port 8000`. In another terminal run `cd frontend && npm run dev`. Visit `/performance` and `/`.
- [ ] Verify all four scopes and both classifiers against final exports.
- [ ] Compare raw confusion counts, row-normalised percentages, class order and per-class support.
- [ ] Check zero-support rows, missing metrics, and actual zero measurements are distinct.
- [ ] Verify calibration before/after ECE and Brier; bin support equals test cohort size.
- [ ] Verify dataset splits count stored images/slices, not independent patients or examinations.
- [ ] Confirm matched prediction IDs for classifier comparison; document differences if any.
- [ ] Check review-policy counts and failure analysis; no observed errors implies error detection sensitivity cannot be estimated.
- [ ] Explicitly retain dataset-source confounding, minority-class support, proxy identifiers, closed-set classification and absent external validation limitations.
- [ ] Verify overview score matches derived internal test aggregate and version mismatch hides it.
- [ ] Run `npm run lint`, `npm run build`, `npx tsc --noEmit` from frontend.
- [ ] Capture screenshots and record source files/hash, metrics, remaining gaps and test outputs in PR.

## 8. Commit and hand back
From repository root, inspect `git status --short`. Stage only reviewed evaluation-related frontend files (and overview if modified):
```bash
git add frontend/src/data/evaluation/model-evaluation.json frontend/scripts/import_evaluation.py
# Stage overview/performance files individually if changed.
git diff --cached --stat
git diff --cached --name-only
git commit -m "feat(evaluation): integrate verified held-out model metrics"
git push -u origin feature/evaluation-integration
```
Open a pull request with base `feature/frontend`, compare `feature/evaluation-integration`. Do not merge directly into main. Review together, rerun checks on combined branch, then use a final frontend-to-main PR. Do not mark real medical inference testing complete until authorised samples have been tested. If optional inputs are missing, report the gaps rather than claiming completion.
