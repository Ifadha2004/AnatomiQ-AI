import { formatAnatomy, formatPercentage } from "@/lib/formatters";
export default function ProbabilityPanel({ title, probabilities }: {title:string; probabilities:Record<string,number>}) {
 const rows=Object.entries(probabilities).sort((a,b)=>b[1]-a[1]);
 return <section className="rounded-xl border border-border bg-card p-5"><h2 className="font-semibold">{title}</h2><div className="mt-5 space-y-4">{rows.length ? rows.map(([name,value],i)=><div key={name}><div className="mb-2 flex justify-between gap-3 text-sm"><span>{formatAnatomy(name)}</span><span className="font-mono tabular-nums">{value>=0 && value<=1 ? formatPercentage(value) : "Invalid probability"}</span></div><div className="h-2 overflow-hidden rounded-full bg-secondary"><div className={`h-full rounded-full ${i===0?"bg-primary":"bg-slate-500"}`} style={{width:`${value>=0 && value<=1 ? value*100 : 0}%`}}/></div></div>):<p className="text-sm text-muted-foreground">No probabilities returned.</p>}</div></section>;
}
