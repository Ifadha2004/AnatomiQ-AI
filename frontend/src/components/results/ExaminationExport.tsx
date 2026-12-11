"use client";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { ExaminationRecord } from "@/stores/examination.store";
import { modalityLabel, reviewLabel } from "@/lib/presentation";
import { formatAnatomy, formatPercentage } from "@/lib/formatters";

const safe = (v: number) => Number.isFinite(v) && v >= 0 && v <= 1 ? formatPercentage(v) : "Unavailable";
const anatomy = (v: string | null) => v ? formatAnatomy(v) : "Not provided";

export default function ExaminationExport({ record }: { record: ExaminationRecord }) {
  function download() {
    if (!window.confirm("Export a research summary to your device? It excludes images, raw metadata, filenames and free-text warnings. Keep the downloaded file private.")) return;
    const r = record.result;
    const text = [
      "ANATOMIQ AI — RESEARCH EXAMINATION SUMMARY",
      "NOT FOR CLINICAL USE — human verification required",
      "Development fixtures, if used, are not model inference.",
      "", `Session ID: ${record.id}`, `Created (UTC): ${record.createdAt}`,
      `Modality: ${modalityLabel(r.modality)}`, `Input format: ${r.input_format.toUpperCase()}`,
      `Image prediction: ${anatomy(r.prediction)}`, `Model confidence: ${safe(r.confidence)}`,
      `Probability margin: ${safe(r.probability_margin)}`, `Review: ${reviewLabel(r.review_status)}`,
      `Backend human-confirmation flag: ${r.requires_human_confirmation ? "Required" : "Not triggered"}`,
      `Metadata available: ${r.metadata_available ? "Yes" : "No"}`,
      `Metadata prediction: ${r.metadata_available ? anatomy(r.metadata_prediction) : "Unavailable"}`,
      `Metadata confidence: ${r.metadata_available ? safe(r.metadata_confidence) : "Unavailable"}`,
      `Modality verified: ${r.modality_verified ? "Yes" : "No"}`,
      `Processed images: ${r.image_count}`, `Original instances: ${r.original_instances}`,
      `External validation: ${r.external_validation_completed ? "Completed" : "Not completed"}`,
      `Review reasons recorded: ${r.review_reasons.length}`, `Warnings recorded: ${r.warnings.length}`,
      "", "Image class probabilities:", ...Object.entries(r.image_probabilities).map(([k,v])=>`${formatAnatomy(k)}: ${safe(v)}`),
      "", "Review reasons, free-text warnings, raw metadata and previews are omitted. Consult the original session result before interpreting this summary.",
      "Confidence does not establish diagnostic accuracy or reliably detect unknown inputs."
    ].join("\n");
    try {
      const url = URL.createObjectURL(new Blob([text], {type:"text/plain;charset=utf-8"}));
      const a = document.createElement("a"); a.href=url; a.download=`anatomiq-research-${record.id}.txt`;
      document.body.appendChild(a); a.click(); a.remove();
      window.setTimeout(()=>URL.revokeObjectURL(url), 1000);
      toast.success("Research summary download requested.");
    } catch { toast.error("Unable to export the research summary."); }
  }
  return <Button variant="outline" onClick={download}><Download className="size-4"/>Export summary</Button>;
}
