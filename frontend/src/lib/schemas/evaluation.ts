import { z } from "zod";

const fraction = z.number().min(0).max(1);
const count = z.number().int().nonnegative();
export const metricsSchema = z.object({
  accuracy: fraction.nullable(), macro_f1: fraction.nullable(),
  macro_precision: fraction.nullable(), macro_recall: fraction.nullable(),
  balanced_accuracy: fraction.nullable(), support: count.nullable(),
});
const matrixSchema = z.object({ labels: z.array(z.string()).min(1), counts: z.array(z.array(count)) }).refine(({labels, counts}) => new Set(labels).size === labels.length && counts.length === labels.length && counts.every(row => row.length === labels.length), "Matrix must be square with unique labels");
const bin = z.object({ confidence: fraction, accuracy: fraction, support: count.positive() });
const calibration = z.object({ ece: fraction.nullable(), brier: z.number().nonnegative().nullable(), bins: z.array(bin), method: z.string().nullable() });
const classifier = z.object({
  cohort: z.string().min(1), source: z.string().min(1), metrics: metricsSchema,
  per_class: z.array(z.object({ label: z.string(), precision: fraction.nullable(), recall: fraction.nullable(), f1: fraction.nullable(), support: count })),
  confusion_matrix: matrixSchema.nullable(),
  calibration_before: calibration.nullable(), calibration_after: calibration.nullable(),
});
const scope = z.object({image: classifier.nullable(), metadata: classifier.nullable(), comparison_note: z.string().nullable()});
export const evaluationSchema = z.object({
  model_version: z.string().nullable(), evaluation_split: z.string().nullable(), source: z.string().nullable(),
  overall: scope, xray: scope, ct: scope, mri: scope,
  dataset: z.object({source: z.string().min(1), unit: z.string().min(1), grouping: z.string().nullable(), distribution: z.array(z.object({modality:z.enum(["xray","ct","mri"]), label:z.string(), count})), splits: z.object({train:count, validation:count, test:count}).nullable()}).nullable(),
  failure_analysis: z.array(z.object({title:z.string(), description:z.string(), source:z.string().min(1)})),
});
export type Evaluation = z.infer<typeof evaluationSchema>;
export type ClassifierEvaluation = z.infer<typeof classifier>;
export type ConfusionMatrixData = z.infer<typeof matrixSchema>;
export type CalibrationData = z.infer<typeof calibration>;
