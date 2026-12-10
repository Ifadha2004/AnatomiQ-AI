import { z } from "zod";

// Supported imaging modalities reported by the backend.
export const modalitySchema = z.enum([
  "xray",
  "ct",
  "mri",
]);

// Backend health response.
export const healthSchema = z.object({
  status: z.string(),
  model_loaded: z.boolean(),
  device: z.string(),
});

// Anatomical classes grouped by modality.
export const supportedClassesSchema = z.object({
  xray: z.array(z.string()),
  ct: z.array(z.string()),
  mri: z.array(z.string()),
});

// Backend-controlled review policy.
export const reviewPolicySchema = z.object({
  minimum_image_confidence: z.number().min(0).max(1),
  minimum_probability_margin: z.number().min(0).max(1),
  minimum_volumetric_slices: z.number().int().positive(),
  metadata_disagreement_review: z.boolean(),
  policy_frozen_before_test: z.boolean(),
});

// Complete model information response.
export const modelInfoSchema = z.object({
  project: z.string(),
  version: z.string(),
  device: z.string(),

  supported_classes: supportedClassesSchema,

  review_policy: reviewPolicySchema,

  research_use_only: z.boolean(),
  external_validation_completed: z.boolean(),

  known_limitations: z.array(z.string()),
});

// TypeScript types inferred from runtime schemas.
export type Modality = z.infer<typeof modalitySchema>;

export type HealthResponse = z.infer<typeof healthSchema>;

export type SupportedClasses = z.infer<
  typeof supportedClassesSchema
>;

export type ReviewPolicy = z.infer<
  typeof reviewPolicySchema
>;

export type ModelInfoResponse = z.infer<
  typeof modelInfoSchema
>;