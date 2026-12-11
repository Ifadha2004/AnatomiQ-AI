"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertTriangle, Check, LoaderCircle, ScanLine, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MODALITIES } from "@/config/modalities";
import { useHealth } from "@/hooks/useHealth";
import { useModelInfo } from "@/hooks/useModelInfo";
import { useAnalysis } from "@/hooks/useAnalysis";
import { ApiError } from "@/lib/api/client";
import { safeValidationReason } from "@/lib/api/validation-feedback";
import { formatAnatomy } from "@/lib/formatters";
import { modalitySchema, type Modality } from "@/lib/schemas/system";
import { fileKey, fileKind, formatBytes, validateFiles } from "@/lib/validation/medical-files";
import { useExaminationStore } from "@/stores/examination.store";
import { cn } from "@/lib/utils";
import { MedicalFileDropzone } from "./MedicalFileDropzone";
import { UploadedFileList } from "./UploadedFileList";

function errorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 413) return "The server rejected the upload because it is too large.";
    if (error.status === 400 || error.status === 415 || error.status === 422) {
      return safeValidationReason(error.details) ??
        `The server rejected the examination (HTTP ${error.status}). Check the file format, series and selected modality.`;
    }
    if (error.status >= 500) return `The inference server failed (HTTP ${error.status}). Check the backend terminal.`;
    return `The request failed (HTTP ${error.status}).`;
  }
  if (error instanceof Error && error.name === "TimeoutError") return "The request timed out. Check the backend before retrying.";
  if (error instanceof Error && error.name === "ZodError") return "The server returned a result that does not match the expected API schema.";
  return "Unable to complete the request. Check the backend connection and try again.";
}

export default function ExaminationWorkspace() {
  const params = useSearchParams();
  const parsed = modalitySchema.safeParse(params.get("modality"));
  const initial = parsed.success ? parsed.data : "xray";
  return <ExaminationForm key={initial} initialModality={initial} />;
}

function ExaminationForm({ initialModality }: { initialModality: Modality }) {
  const router = useRouter();
  const [modality, setModality] = useState<Modality>(initialModality);
  const [files, setFiles] = useState<File[]>([]);
  const [anatomy, setAnatomy] = useState("");
  const [consent, setConsent] = useState(false);
  const [message, setMessage] = useState("");
  const [notice, setNotice] = useState("");
  const controller = useRef<AbortController | null>(null);
  const health = useHealth();
  const model = useModelInfo();
  const analysis = useAnalysis();
  const addResult = useExaminationStore((state) => state.addResult);
  const busy = analysis.isPending;
  const classes = model.data?.supported_classes[modality] ?? [];
  const ready = !health.isError && health.data?.status === "ready" && health.data.model_loaded;
  const errors = validateFiles(modality, files);
  const canSubmit = Boolean(ready && !model.isError && classes.length && (!anatomy || classes.includes(anatomy)) && consent && !errors.length && !busy);
  const totalBytes = files.reduce((total, file) => total + file.size, 0);
  const minimumSlices = model.data?.review_policy.minimum_volumetric_slices;
  const sliceWarning = modality !== "xray" && files.length > 0 && files.every((file) => fileKind(file) === "dicom") && minimumSlices !== undefined && files.length < minimumSlices;
  const step = busy ? 2 : files.length ? 1 : 0;

  useEffect(() => () => { controller.current?.abort(); controller.current = null; }, []);

  function changeModality(next: Modality) {
    if (next === modality || controller.current) return;
    setModality(next); setFiles([]); setAnatomy(""); setConsent(false); setMessage(""); setNotice("");
  }
  function addFiles(incoming: File[]) {
    if (controller.current) return;
    const unique = new Map(files.map((file) => [fileKey(file), file]));
    let duplicates = 0;
    for (const file of incoming) {
      const key = fileKey(file);
      if (unique.has(key)) duplicates++;
      else unique.set(key, file);
    }
    setFiles([...unique.values()]); setConsent(false); setMessage("");
    setNotice(duplicates ? `${duplicates} potential duplicate file(s) skipped.` : "");
  }
  function removeFile(index: number) { setFiles((old) => old.filter((_, i) => i !== index)); setConsent(false); setMessage(""); }
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmit || controller.current) return;
    const request = new AbortController();
    controller.current = request; setMessage("");
    try {
      const result = await analysis.mutateAsync({ modality, files, reportedBodyPart: anatomy || undefined, signal: request.signal });
      if (request.signal.aborted) return;
      const id = addResult(result);
      router.push(`/examination/${id}`);
    } catch (error) {
      if (controller.current === request) setMessage(request.signal.aborted ? "Request cancelled locally. Server processing may continue." : errorMessage(error));
    } finally {
      if (controller.current === request) controller.current = null;
    }
  }

  return (
    <form onSubmit={submit} className="space-y-7">
      <header><p className="mb-2 text-xs font-semibold uppercase tracking-widest text-primary">Anatomical recognition</p><h1 className="text-[32px] font-semibold tracking-tight">New Examination</h1><p className="mt-2 text-sm text-muted-foreground">Configure a medical imaging examination for AI-powered anatomical recognition.</p></header>
      <ol className="grid grid-cols-4 gap-2 rounded-xl border border-border bg-card p-4" aria-label="Examination progress">
        {["Upload", "Configure", "Analyse", "Review"].map((label, i) => <li key={label} aria-current={i === step ? "step" : undefined} className="flex flex-col items-center gap-2 text-center"><span className={cn("flex size-8 items-center justify-center rounded-full border border-border text-sm", i === step ? "border-primary bg-primary text-primary-foreground" : i < step ? "bg-primary/10 text-primary" : "bg-background text-muted-foreground")}>{i < step ? <Check className="size-4" /> : i + 1}</span><span className={cn("text-xs", i === step ? "font-medium text-primary" : "text-muted-foreground")}>{label}</span></li>)}
      </ol>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <section className="space-y-6 rounded-xl border border-border bg-card p-5 md:p-6">
          <fieldset disabled={busy}><legend className="mb-4 font-semibold">01 / Select imaging modality</legend><div className="grid grid-cols-3 gap-2 sm:gap-3">{MODALITIES.map(({ code, shortLabel, icon: Icon }) => <button key={code} type="button" aria-pressed={code === modality} onClick={() => changeModality(code)} className={cn("flex min-h-24 flex-col items-center justify-center gap-2 rounded-lg border p-3 text-sm transition-colors disabled:opacity-60", code === modality ? "border-primary bg-primary/10 text-primary" : "border-border bg-background/50 text-muted-foreground hover:border-primary/50")}><Icon className="size-6" />{shortLabel}</button>)}</div><p className="mt-3 text-xs text-muted-foreground">Changing modality clears the selected files and configuration.</p></fieldset>
          <div className="space-y-4 border-t border-border pt-5"><h2 className="font-semibold">02 / Upload medical images</h2><MedicalFileDropzone modality={modality} disabled={busy} onFiles={addFiles} /><UploadedFileList files={files} disabled={busy} onRemove={removeFile} onClear={() => { setFiles([]); setConsent(false); setMessage(""); setNotice(""); }} />{notice && <p role="status" className="text-xs text-muted-foreground">{notice}</p>}{files.length > 0 && errors.length > 0 && <div role="alert" className="space-y-1 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-sm text-amber-400">{errors.map((error) => <p key={error}>{error}</p>)}</div>}{sliceWarning && <p className="rounded-lg border border-amber-500/30 p-3 text-xs text-amber-400">Fewer than {minimumSlices} DICOM files selected. The backend determines the actual slice count and review status.</p>}</div>
        </section>
        <aside className="space-y-4">
          <section className="space-y-4 rounded-xl border border-border bg-card p-5"><h2 className="font-semibold">Examination configuration</h2><div><label htmlFor="reported-anatomy" className="mb-2 block text-sm font-medium">Reported anatomical region <span className="text-xs text-muted-foreground">(optional)</span></label><select id="reported-anatomy" value={anatomy} onChange={(event) => setAnatomy(event.target.value)} disabled={busy || model.isPending || model.isError} className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-primary"><option value="">Not specified</option>{classes.map((value) => <option key={value} value={value}>{formatAnatomy(value)}</option>)}</select><p className="mt-2 text-xs text-muted-foreground">Optional comparison input, not a diagnosis.</p></div><dl className="space-y-3 border-t border-border pt-4 text-sm">{[["Modality", MODALITIES.find((item) => item.code === modality)?.shortLabel], ["Files selected", String(files.length)], ["Total size", formatBytes(totalBytes)], ["Model", model.data?.version ?? "—"]].map(([label,value]) => <div key={label} className="flex justify-between gap-3"><dt className="text-muted-foreground">{label}</dt><dd className="font-medium">{value}</dd></div>)}</dl></section>
          <section className="space-y-3 rounded-xl border border-border bg-card p-5"><h2 className="flex items-center gap-2 font-semibold"><ShieldCheck className="size-5 text-primary" />Data privacy & safety</h2><p className="text-sm text-muted-foreground">Use only authorised, de-identified research images. This prototype is not intended for clinical diagnosis.</p><label className="flex items-start gap-3 text-sm"><input type="checkbox" checked={consent} disabled={busy} onChange={(event) => setConsent(event.target.checked)} className="mt-1 size-4 shrink-0 accent-primary" /><span>I confirm these images are authorised and de-identified for research use.</span></label></section>
          {(!ready || model.isError || !classes.length) && <div role="status" className="rounded-lg border border-amber-500/30 p-3 text-xs text-amber-400">{health.isPending || model.isPending ? "Checking backend readiness…" : "Inference or model configuration unavailable. Check the backend connection."}</div>}
          {message && <div role="alert" className="flex gap-2 rounded-lg border border-amber-500/30 bg-card p-3 text-sm text-amber-400"><AlertTriangle className="size-5 shrink-0" />{message}</div>}
          <Button type="submit" disabled={!canSubmit} className="h-11 w-full gap-2">{busy ? <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" /> : <ScanLine className="size-4" />}{busy ? "Analysing examination…" : "Analyse Examination"}</Button>
          {busy && <div role="status" className="space-y-3 text-center"><p className="text-xs text-muted-foreground">Waiting for the inference engine. Processing time varies with the examination.</p><Button type="button" variant="outline" className="w-full" onClick={() => controller.current?.abort()}>Cancel request</Button></div>}
        </aside>
      </div>
      <footer className="border-t border-border pt-4 text-xs text-muted-foreground">AnatomiQ AI is a research prototype. All predictions require appropriate human verification.</footer>
    </form>
  );
}
