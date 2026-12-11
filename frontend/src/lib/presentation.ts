import type { AnalysisResult } from "@/lib/schemas/analysis";
export function modalityLabel(value: string) {
  return value === "xray" ? "X-ray" : value.toUpperCase();
}
export function reviewLabel(value: AnalysisResult["review_status"]) {
  return {manual_review: "Manual review required", image_only: "Image-only assessment", no_detected_conflict: "No detected conflict"}[value];
}
export function reviewTone(value: AnalysisResult["review_status"]) {
  return {manual_review: "text-amber-400", image_only: "text-blue-400", no_detected_conflict: "text-emerald-400"}[value];
}
