"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useExaminationStore } from "@/stores/examination.store";
import { formatAnatomy, formatPercentage } from "@/lib/formatters";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function ResultHandoff() {
  const { id } = useParams<{ id: string }>();
  const record = useExaminationStore((state) => state.records.find((item) => item.id === id));
  return <div className="space-y-6"><h1 className="text-[32px] font-semibold tracking-tight">Examination Results</h1><section className="space-y-4 rounded-xl border border-border bg-card p-6">{record ? <><p className="text-sm text-primary">Inference response received</p><h2 className="text-2xl font-semibold">{formatAnatomy(record.result.prediction)}</h2><p className="text-sm text-muted-foreground">Confidence: {formatPercentage(record.result.confidence)}</p><p className="text-sm">Backend review status: {record.result.review_status.replaceAll("_", " ")}</p><p className="text-sm">Human confirmation required (backend flag): {record.result.requires_human_confirmation ? "Yes" : "No"}</p>{record.result.review_reasons.map((reason, i) => <p key={i} className="text-sm text-amber-400">{reason}</p>)}{record.result.warnings.map((warning, i) => <p key={i} className="text-sm text-amber-400">{warning}</p>)}<p className="text-xs text-muted-foreground">Full medical viewer and results panels will be implemented in Phase 03. Research use only; human verification remains necessary.</p></> : <><h2 className="font-semibold">Examination not available in this session</h2><p className="text-sm text-muted-foreground">Results are stored in memory and are cleared on refresh or when the session record limit is exceeded.</p></>}<Link href="/examination" className={cn(buttonVariants({variant:"outline"}), "mt-2")}>New examination</Link></section></div>;
}
