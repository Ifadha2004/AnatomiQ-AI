"use client";
import { modalityLabel, reviewLabel } from "@/lib/presentation";
import Link from "next/link";
import { ClipboardList } from "lucide-react";
import { useExaminationStore } from "@/stores/examination.store";
import { formatAnatomy } from "@/lib/formatters";
export default function SessionExaminations(){const records=useExaminationStore(s=>s.records);return <section className="rounded-xl border border-border bg-card"><header className="flex items-center justify-between border-b border-border p-5"><div><h2 className="font-semibold">Recent Examinations</h2><p className="mt-1 text-xs text-muted-foreground">Current session only</p></div><Link href="/history" className="text-sm text-primary">View history</Link></header>{records.length?records.slice(0,3).map(r=><Link key={r.id} href={`/examination/${r.id}`} className="flex justify-between gap-3 border-b border-border p-5 text-sm last:border-0 hover:bg-secondary"><span>{formatAnatomy(r.result.prediction)} · {modalityLabel(r.result.modality)}</span><span className="text-muted-foreground">{reviewLabel(r.result.review_status)}</span></Link>):<div className="p-10 text-center text-sm text-muted-foreground"><ClipboardList className="mx-auto mb-3 size-8"/>No examinations yet.</div>}</section>}
