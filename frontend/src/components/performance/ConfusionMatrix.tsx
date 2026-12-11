"use client";
import { useState } from "react";
import type { ConfusionMatrixData } from "@/lib/schemas/evaluation";
import { formatAnatomy } from "@/lib/formatters";

export default function ConfusionMatrix({matrix, labels}: {matrix: ConfusionMatrixData | null; labels: string[]}) {
  const [normalised, setNormalised] = useState(false);
  const names = matrix?.labels ?? labels;
  return <section className="rounded-xl border border-border bg-card p-5 space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-semibold">Confusion matrix</h2><p className="text-xs text-muted-foreground">Rows: actual · Columns: predicted</p></div>
    <div className="flex gap-1" role="group" aria-label="Matrix display">{[false,true].map(v => <button key={String(v)} type="button" disabled={!matrix} aria-pressed={normalised===v} onClick={()=>setNormalised(v)} className={`rounded-md border border-border px-3 py-1.5 text-xs disabled:opacity-40 ${normalised===v?"bg-primary/10 text-primary":"text-muted-foreground"}`}>{v?"Row %":"Counts"}</button>)}</div></div>
    {names.length ? <div className="overflow-x-auto"><table className="w-full border-separate border-spacing-1 text-xs"><thead><tr><th scope="col" className="p-2 text-left text-muted-foreground">Actual / Predicted</th>{names.map(n=><th key={n} scope="col" className="p-2 font-medium">{formatAnatomy(n)}</th>)}</tr></thead><tbody>{names.map((n,i)=><tr key={n}><th scope="row" className="p-2 text-left font-medium">{formatAnatomy(n)}</th>{names.map((p,j)=>{const v=matrix?.counts[i][j];const sum=matrix?.counts[i].reduce((a,b)=>a+b,0)??0;const ratio=v===undefined||!sum?null:v/sum;return <td key={p} title={v===undefined?"Unavailable":`${formatAnatomy(n)} → ${formatAnatomy(p)}: ${v} samples`} className="rounded-md p-3 text-center font-mono" style={{backgroundColor:ratio===null?"var(--secondary)":`rgba(45,212,191,${0.04+ratio*.32})`}}>{v===undefined?"—":normalised?(ratio===null?"—":`${(ratio*100).toFixed(1)}%`):v}</td>})}</tr>)}</tbody></table></div>:<p className="text-sm text-muted-foreground">Class labels unavailable.</p>}
    {!matrix&&<p className="text-xs text-muted-foreground">No measured matrix supplied. Dashes are missing values, not zero counts.</p>}
  </section>;
}
