"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import { FileImage, X } from "lucide-react";
import { fileKey, fileKind, formatBytes } from "@/lib/validation/medical-files";

function ImagePreview({ file }: { file: File }) {
  const [url, setUrl] = useState("");
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  useEffect(() => {
    const objectUrl = URL.createObjectURL(file);
    // Synchronise the external object URL with the component lifecycle.
    const frame = requestAnimationFrame(() => setUrl(objectUrl));
    return () => { cancelAnimationFrame(frame); URL.revokeObjectURL(objectUrl); };
  }, [file]);
  if (!url || failedUrl === url) {
    return (
      <span className="flex size-12 items-center justify-center rounded-md bg-secondary"
        role="img" aria-label={failedUrl === url ? "Preview unavailable" : "Loading preview"}
        title={failedUrl === url ? "Preview unavailable" : "Loading preview"}>
        <FileImage className="size-6 text-muted-foreground" aria-hidden="true" />
      </span>
    );
  }
  return (
    <Image src={url} alt="Selected image preview" width={48} height={48}
      unoptimized onError={() => setFailedUrl(url)}
      className="size-12 rounded-md bg-black object-contain" />
  );
}
export function UploadedFileList({ files, disabled, onRemove, onClear }: { files: File[]; disabled: boolean; onRemove: (index: number) => void; onClear: () => void }) {
  if (!files.length) return <p className="text-sm text-muted-foreground">No files selected.</p>;
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between"><h3 className="text-sm font-medium">Selected files ({files.length})</h3><button type="button" disabled={disabled} onClick={onClear} className="text-xs text-muted-foreground hover:text-foreground disabled:opacity-50">Clear all</button></div>
      <div className="max-h-72 space-y-2 overflow-y-auto">
        {files.map((file, index) => <div key={fileKey(file)} className="flex items-center gap-3 rounded-lg border border-border bg-background/50 p-3">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-md bg-secondary">{fileKind(file) === "png" ? <ImagePreview file={file} /> : <FileImage className="size-6 text-muted-foreground" />}</div>
          <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium" title={file.name}>{file.name}</p><p className="text-xs text-muted-foreground">{formatBytes(file.size)} · {fileKind(file).toUpperCase()}</p></div>
          <button type="button" disabled={disabled} onClick={() => onRemove(index)} aria-label={`Remove ${file.name}`} className="rounded-md p-2 text-muted-foreground hover:bg-secondary hover:text-foreground disabled:opacity-50"><X className="size-4" /></button>
        </div>)}
      </div>
    </div>
  );
}
