#!/usr/bin/env python3
"""Convert Notebook 07 aggregate exports into Phase 04A's JSON contract.
No model execution, patient identifiers or image data required.
"""
import argparse
import csv
import json
import math
from pathlib import Path
from collections import defaultdict

MODES = ('xray', 'ct', 'mri')
BRANCHES = ('image', 'metadata')

def require(condition, message):
    if not condition:
        raise ValueError(message)

def count(value):
    n = float(value)
    require(math.isfinite(n) and n >= 0 and n.is_integer(), f'Invalid count: {value}')
    return int(n)

def fraction(value):
    n = float(value)
    require(math.isfinite(n) and 0 <= n <= 1, f'Invalid fraction: {value}')
    return n

def read_matrix(path):
    with path.open(newline='', encoding='utf-8-sig') as f:
        rows = list(csv.reader(f))
    labels = rows[0][1:]
    require(bool(labels) and len(set(labels)) == len(labels), f'Invalid labels: {path}')
    require([r[0] for r in rows[1:]] == labels, f'Row/column label mismatch: {path}')
    counts = [[count(v) for v in r[1:]] for r in rows[1:]]
    require(len(counts) == len(labels) and all(len(r) == len(labels) for r in counts), f'Non-square matrix: {path}')
    return {'labels': labels, 'counts': counts}

def calculate(matrix):
    labels, rows = matrix['labels'], matrix['counts']
    total = sum(map(sum, rows))
    require(total > 0, 'Empty evaluation cohort')
    report = []
    for i, label in enumerate(labels):
        tp = rows[i][i]; support = sum(rows[i]); predicted = sum(r[i] for r in rows)
        p = tp / predicted if predicted else 0
        r = tp / support if support else 0
        report.append(dict(label=label, precision=p, recall=r, f1=2*p*r/(p+r) if p+r else 0, support=support))
    avg = lambda key: sum(r[key] for r in report) / len(report)
    present = [r['recall'] for r in report if r['support']]
    return dict(accuracy=sum(rows[i][i] for i in range(len(labels)))/total, macro_f1=avg('f1'), macro_precision=avg('precision'), macro_recall=avg('recall'), balanced_accuracy=sum(present)/len(present), support=total), report

def calibration(row, bins):
    brier = float(row['brier_score'])
    require(math.isfinite(brier) and 0 <= brier <= 2, 'Invalid multiclass Brier score')
    return dict(ece=fraction(row['ece']), brier=brier, bins=bins, method='Regularised temperature scaling fitted on validation data; metrics evaluated on held-out test')

def import_data(evaluation, validated):
    summary = json.loads((evaluation/'final_evaluation_summary.json').read_text())
    require(summary['test_used_for_model_selection'] is False and summary['test_used_for_calibration'] is False, 'Unexpected evaluation protocol')
    source = 'Notebook 07 aggregate exports'
    result = dict(model_version=str(summary['version']), evaluation_split='Held-out internal test', source=source, dataset=None, failure_analysis=[])
    bins_path = evaluation/'dashboard_calibration_bins.json'
    all_bins = json.loads(bins_path.read_text()) if bins_path.exists() else {}
    for mode in MODES:
        result[mode] = dict(comparison_note='Notebook 07 evaluates both classifiers on the same prediction units, including missing metadata.')
        for branch in BRANCHES:
            records = summary[f'{branch}_test_results']
            def get(config):
                matches = [r for r in records if r['modality']==mode and r['configuration']==config]
                require(len(matches)==1, f'Missing/duplicate {mode}/{branch}/{config}')
                return matches[0]
            before, after = get('uncalibrated'), get('calibrated')
            matrix_file = f'{mode}_{branch}_confusion_matrix.csv'
            matrix = read_matrix(evaluation/matrix_file)
            metrics, report = calculate(matrix)
            require(metrics['support']==count(after['test_units'])==count(before['test_units']), f'Support mismatch: {mode}/{branch}')
            for k in ('accuracy','macro_f1'):
                require(abs(metrics[k]-fraction(after[k]))<1e-7, f'Metric mismatch: {mode}/{branch}/{k}')
            if branch=='image':
                expected = {r['label']:r for r in summary['image_per_class_results'] if r['modality']==mode}
                require(set(expected)==set(matrix['labels']), f'Class mismatch: {mode}')
                for row in report:
                    original=expected[row['label']]
                    require(count(original['support'])==row['support'], 'Class support mismatch')
                    for key, original_key in [('precision','precision'),('recall','recall'),('f1','f1-score')]:
                        require(abs(row[key]-fraction(original[original_key]))<1e-7, f'Class metric mismatch: {mode}/{row["label"]}/{key}')
            def get_bins(config, row):
                bins = all_bins.get(mode,{}).get(branch,{}).get(config,[])
                if bins:
                    bins = [dict(confidence=fraction(b['confidence']),accuracy=fraction(b['accuracy']),support=count(b['support'])) for b in bins]
                    require(all(b['support']>0 for b in bins) and sum(b['support'] for b in bins)==metrics['support'], 'Calibration bin support mismatch')
                    ece = sum(b['support']*abs(b['accuracy']-b['confidence']) for b in bins)/metrics['support']
                    require(abs(ece-fraction(row['ece']))<1e-7,'Calibration ECE mismatch')
                return bins
            result[mode][branch] = dict(cohort=f'Held-out {mode.upper()} prediction units', source=f'final_evaluation_summary.json; {matrix_file}', metrics=metrics, per_class=report, confusion_matrix=matrix, calibration_before=calibration(before,get_bins('uncalibrated',before)), calibration_after=calibration(after,get_bins('calibrated',after)))
        require(result[mode]['image']['metrics']['support']==result[mode]['metadata']['metrics']['support'], f'Branch cohort support differs: {mode}')
    result['overall'] = dict(comparison_note='Derived pooled modality-qualified classification results; not a modality detection benchmark.')
    for branch in BRANCHES:
        matrices = [result[m][branch]['confusion_matrix'] for m in MODES]
        labels = [f'{m}_{label}' for m,mat in zip(MODES,matrices) for label in mat['labels']]
        n=len(labels); counts=[[0]*n for _ in range(n)]; offset=0
        for mat in matrices:
            for i,row in enumerate(mat['counts']):
                counts[offset+i][offset:offset+len(row)]=row
            offset+=len(mat['labels'])
        matrix=dict(labels=labels,counts=counts); metrics,report=calculate(matrix)
        require(metrics['support']==count(summary['dataset']['test_prediction_units']), 'Overall support mismatch')
        result['overall'][branch]=dict(cohort='Pooled held-out prediction units; modality-qualified classes (X-ray images, CT/MRI units)',source='Derived from six modality confusion matrices (block-diagonal by known modality)',metrics=metrics,per_class=report,confusion_matrix=matrix,calibration_before=None,calibration_after=None)
    if validated:
        validation=json.loads((validated/'validation_summary.json').read_text())
        require(validation['manifest_sha256']==summary['manifest_sha256'], 'Dataset manifest hash mismatch')
        distribution=defaultdict(int); splits=defaultdict(int)
        with (validated/'partition_summary.csv').open(newline='',encoding='utf-8-sig') as f:
            for row in csv.DictReader(f):
                require(row['modality'] in MODES and row['split'] in ('train','val','test'), 'Unexpected dataset scope')
                n=count(row['images']); distribution[row['modality'],row['label']]+=n; splits[row['split']]+=n
        require(sum(splits.values())==count(validation['validated_images'])==count(summary['dataset']['validated_images']), 'Dataset image total mismatch')
        require(splits['test']==count(summary['dataset']['test_images']), 'Test image count mismatch')
        result['dataset']=dict(source='partition_summary.csv; validation_summary.json (matching manifest SHA-256)',unit='Stored images/slices, not independent examinations',grouping='Patient-aware linked partition groups; grouping proxies and original partitions retained',distribution=[dict(modality=m,label=l,count=n) for (m,l),n in sorted(distribution.items())],splits=dict(train=splits['train'],validation=splits['val'],test=splits['test']))
    failure=summary['failure_analysis']
    for branch in BRANCHES:
        metrics=result['overall'][branch]['metrics']; mat=result['overall'][branch]['confusion_matrix']['counts']
        errors=metrics['support']-sum(row[i] for i,row in enumerate(mat))
        require(errors==count(failure[f'{branch}_errors']), f'{branch} error count mismatch')
    for key,title in [('image_errors','Image classification errors'),('metadata_errors','Metadata classification errors'),('manual_review_cases','Manual review cases')]:
        result['failure_analysis'].append(dict(title=title,description=f'{count(failure[key])} of {summary["dataset"]["test_prediction_units"]} held-out prediction units.',source='final_evaluation_summary.json'))
    if count(failure['image_errors'])==0:
        result['failure_analysis'].append(dict(title='Error detection sensitivity',description='No observed image errors; sensitivity cannot be estimated.',source='Notebook 07 verification analysis'))
    return result

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--evaluation',required=True,type=Path)
    parser.add_argument('--validated',type=Path)
    parser.add_argument('--output',required=True,type=Path)
    args=parser.parse_args()
    try:
        result=import_data(args.evaluation,args.validated)
        payload=json.dumps(result,indent=2,allow_nan=False)+'\n'
        args.output.parent.mkdir(parents=True,exist_ok=True)
        args.output.write_text(payload)
        print(f'Wrote {args.output}')
        for m in ('overall',*MODES):
            for b in BRANCHES:
                r=result[m][b]['metrics']; print(f'{m:8} {b:8} n={r["support"]} macro F1={r["macro_f1"]:.6f}')
    except (OSError,ValueError,KeyError,TypeError,IndexError) as exc:
        parser.exit(1,f'Import failed: {exc}\n')
if __name__=='__main__': main()
