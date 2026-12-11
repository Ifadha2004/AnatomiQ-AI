import { Suspense } from "react";
import ExaminationWorkspace from "@/components/examination/ExaminationWorkspace";

export default function ExaminationPage() {
  return <Suspense fallback={<div className="min-h-96 animate-pulse rounded-xl border border-border bg-card motion-reduce:animate-none" aria-label="Loading examination workspace" aria-busy="true" />}><ExaminationWorkspace /></Suspense>;
}
