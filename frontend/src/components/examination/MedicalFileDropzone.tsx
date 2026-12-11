"use client";
import { useDropzone } from "react-dropzone";
import { CloudUpload } from "lucide-react";
import type { Modality } from "@/lib/schemas/system";
import { cn } from "@/lib/utils";

export function MedicalFileDropzone({ modality, disabled, onFiles }: { modality: Modality; disabled: boolean; onFiles: (files: File[]) => void }) {
  const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop: onFiles, disabled });
  const formats = modality === "xray" ? "One PNG or DICOM image" : modality === "ct" ? "DICOM files from one CT series" : "DICOM files from one MRI series or one MHA volume";
  return (
    <div {...getRootProps({ className: cn("flex min-h-48 cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border bg-background/60 p-6 text-center outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary", isDragActive && "border-primary bg-primary/5", disabled && "cursor-not-allowed opacity-50"), "aria-label": "Select medical image files" })}>
      <input {...getInputProps()} />
      <CloudUpload className="size-9 text-primary" />
      <p className="font-medium">{isDragActive ? "Drop files here" : "Drag and drop medical images"}</p>
      <p className="text-sm text-muted-foreground">or click to browse your device</p>
      <p className="text-xs text-muted-foreground">{formats}</p>
    </div>
  );
}
