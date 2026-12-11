import { Suspense } from "react";
import ResultHandoff from "@/components/examination/ResultHandoff";
export default function ExaminationResultPage() {
  return <Suspense fallback={<p role="status" className="text-sm text-muted-foreground">Loading examination…</p>}><ResultHandoff /></Suspense>;
}
