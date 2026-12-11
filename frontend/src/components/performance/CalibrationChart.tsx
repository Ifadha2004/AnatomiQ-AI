import type { CalibrationData } from "@/lib/schemas/evaluation";
import { formatPercentage } from "@/lib/formatters";
export default function CalibrationChart({before,after}:{before:CalibrationData|null;after:CalibrationData|null}) {
  const series=[{label:"Before",data:before,color:"#f59e0b"},{label:"After",data:after,color:"#2dd4bf"}];
  return <section className="rounded-xl border border-border bg-card p-5 space-y-4"><div><h2 className="font-semibold">Confidence calibration</h2><p className="text-xs text-muted-foreground">Observed accuracy against mean predicted confidence</p></div>
  <svg viewBox="0 0 340 245" className="w-full" role="img" aria-label="Reliability diagram; ideal reference and available measured bins">
  {[0,.25,.5,.75,1].map(v=><g key={v}><line x1="42" x2="320" y1={202-v*180} y2={202-v*180} stroke="currentColor" opacity=".12"/><text x="34" y={206-v*180} textAnchor="end" fontSize="9" fill="currentColor">{v*100}%</text><text x={42+v*278} y="218" textAnchor="middle" fontSize="9" fill="currentColor">{v*100}%</text></g>)}
  <path d="M42 22V202H320" stroke="currentColor" opacity=".4" fill="none"/><path d="M42 202L320 22" stroke="#94a3b8" strokeDasharray="4 4" fill="none"/>
  {series.map(s=>{const bins=[...(s.data?.bins??[])].sort((a,b)=>a.confidence-b.confidence);return <g key={s.label}><polyline points={bins.map(b=>`${42+b.confidence*278},${202-b.accuracy*180}`).join(" ")} fill="none" stroke={s.color} strokeWidth="2"/>{bins.map((b,i)=><circle key={i} cx={42+b.confidence*278} cy={202-b.accuracy*180} r="3" fill={s.color}><title>{`${s.label}: confidence ${formatPercentage(b.confidence)}, accuracy ${formatPercentage(b.accuracy)}, n=${b.support}`}</title></circle>)}</g>})}
  {!series.some(s=>s.data?.bins.length)&&<text x="181" y="105" textAnchor="middle" fontSize="10" fill="currentColor">No measured bins supplied</text>}
  <text x="181" y="240" textAnchor="middle" fontSize="10" fill="currentColor">Mean predicted confidence</text><text x="10" y="112" transform="rotate(-90 10 112)" textAnchor="middle" fontSize="10" fill="currentColor">Observed accuracy</text></svg>
  <p className="text-xs text-muted-foreground">Dashed diagonal: ideal reference, not a measured model result.</p>
  <div className="grid grid-cols-2 gap-3">{series.map(s=><div key={s.label} className="rounded-lg border border-border p-3 text-xs space-y-2"><p style={{color:s.color}}>{s.label} calibration</p><p>ECE: {s.data?.ece==null?"—":formatPercentage(s.data.ece)}</p><p>Brier score: {s.data?.brier==null?"—":s.data.brier.toFixed(4)}</p><p className="text-muted-foreground">{s.data?.method??"Method not supplied"}</p></div>)}</div></section>;
}
