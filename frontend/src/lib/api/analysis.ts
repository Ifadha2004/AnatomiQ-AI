import { apiRequest } from "@/lib/api/client";
import { analysisResultSchema } from "@/lib/schemas/analysis";
import type { Modality } from "@/lib/schemas/system";

export interface AnalysisInput {
  modality: Modality;
  files: File[];
  reportedBodyPart?: string;
  signal: AbortSignal;
}

export async function analyzeExamination(input: AnalysisInput) {
  const body = new FormData();
  body.append("modality", input.modality);
  for (const file of input.files) body.append("files", file);
  if (input.reportedBodyPart) body.append("reported_body_part", input.reportedBodyPart);
  const response = await apiRequest<unknown>("/api/v1/analyze", {
    method: "POST", body, signal: input.signal, timeout: 180_000,
  });
  return analysisResultSchema.parse(response);
}
