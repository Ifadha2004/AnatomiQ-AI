import raw from "@/data/evaluation/model-evaluation.json";
import { evaluationSchema } from "@/lib/schemas/evaluation";

export function loadEvaluation() {
  return evaluationSchema.safeParse(raw);
}
