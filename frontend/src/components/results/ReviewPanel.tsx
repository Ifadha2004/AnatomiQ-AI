import { AlertTriangle, Info, ShieldCheck } from "lucide-react";
import type { AnalysisResult } from "@/lib/schemas/analysis";
const states = {manual_review:{label:"Manual review required",style:"border-amber-500/30 bg-amber-500/5 text-amber-400",Icon:AlertTriangle},image_only:{label:"Image-only assessment",style:"border-blue-500/30 bg-blue-500/5 text-blue-400",Icon:Info},no_detected_conflict:{label:"No detected conflict",style:"border-emerald-500/30 bg-emerald-500/5 text-emerald-400",Icon:ShieldCheck}};
export function ReviewPanel({result:r}:{result:AnalysisResult}) {
 const {label,style,Icon}=states[r.review_status];
 return <section className={`rounded-xl border p-5 ${style}`}><div className="flex items-start gap-3"><Icon className="mt-0.5 size-5 shrink-0"/><div className="min-w-0"><h2 className="font-semibold">{label}</h2><p className="mt-1 text-sm text-foreground">Backend human-confirmation flag: {r.requires_human_confirmation?"Required":"Not triggered"}</p>{r.review_reasons.length>0&&<ul className="mt-3 list-disc space-y-1 pl-4 text-sm text-muted-foreground">{r.review_reasons.map((reason,i)=><li key={i}>{reason}</li>)}</ul>}<p className="mt-3 text-xs text-muted-foreground">No review flag does not establish correctness. Human verification remains necessary.</p></div></div></section>;
}
