import { z } from "zod";
import { modalitySchema } from "@/lib/schemas/system";

export const analysisResultSchema = z.object({
  prediction: z.string(),
  confidence: z.number(),
  probability_margin: z.number(),
  reported_anatomy: z.string().nullable(),
  metadata_available: z.boolean(),
  review_status: z.enum(["manual_review", "image_only", "no_detected_conflict"]),
  review_reasons: z.array(z.string()),
  warnings: z.array(z.string()),
  modality: modalitySchema,
  input_format: z.enum(["dicom", "png", "mha"]),
  modality_verified: z.boolean(),
  requires_human_confirmation: z.boolean(),
  metadata_prediction: z.string(),
  metadata_confidence: z.number(),
  image_probabilities: z.record(z.string(), z.number()),
  metadata_probabilities: z.record(z.string(), z.number()),
  body_part_examined: z.string().nullable(),
  user_reported_anatomy: z.string().nullable(),
  image_count: z.number().int(),
  original_instances: z.number().int(),
  previews: z.array(z.string()),
  research_use_only: z.boolean(),
  external_validation_completed: z.boolean(),
});
export type AnalysisResult = z.infer<typeof analysisResultSchema>;
