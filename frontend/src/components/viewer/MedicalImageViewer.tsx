
"use client";

/* eslint-disable @next/next/no-img-element -- in-memory medical image previews */

import { useRef, useState } from "react";

import {
  ZoomIn,
  ZoomOut,
  RotateCw,
  RotateCcw,
  Maximize,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import { toast } from "sonner";

interface MedicalImageViewerProps {
  previews: string[];
  modality: string;
}

interface PanPosition {
  x: number;
  y: number;
}

interface DragState {
  x: number;
  y: number;
  px: number;
  py: number;
}

/**
 * Accept supported raster data URLs and recognisable
 * raw Base64 raster image representations.
 */
export function previewSource(value: string): string | null {
  const raw = value.trim();

  const match =
    /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=\s]+)$/i.exec(raw);

  if (match) {
    return `data:image/${match[1].toLowerCase()};base64,${match[2].replace(/\s/g, "")}`;
  }

  const base = raw.replace(/\s/g, "");

  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(base)) {
    return null;
  }

  const mime = base.startsWith("iVBORw0KGgo")
    ? "png"
    : base.startsWith("/9j/")
      ? "jpeg"
      : base.startsWith("UklGR")
        ? "webp"
        : null;

  return mime
    ? `data:image/${mime};base64,${base}`
    : null;
}

const TOOL_BUTTON_CLASS =
  "rounded-md p-2 text-muted-foreground transition-colors " +
  "hover:bg-secondary hover:text-foreground " +
  "focus-visible:outline-none focus-visible:ring-2 " +
  "focus-visible:ring-primary disabled:cursor-not-allowed " +
  "disabled:opacity-30";

export default function MedicalImageViewer({
  previews,
  modality,
}: MedicalImageViewerProps) {
  const [index, setIndex] = useState(0);

  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);

  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);

  const [pan, setPan] = useState<PanPosition>({
    x: 0,
    y: 0,
  });

  const [failed, setFailed] = useState<number[]>([]);

  const panel = useRef<HTMLElement>(null);
  const drag = useRef<DragState | null>(null);

  const src = previews[index]
    ? previewSource(previews[index])
    : null;

  const imageAvailable =
    Boolean(src) && !failed.includes(index);

  const modalityLabel =
    modality === "xray"
      ? "X-ray"
      : modality.toUpperCase();

  // Reset all display transformations.
  function resetView() {
    setZoom(1);
    setRotation(0);
    setBrightness(100);
    setContrast(100);
    setPan({ x: 0, y: 0 });

    drag.current = null;
  }

  function zoomIn() {
    setZoom((value) => Math.min(4, value + 0.25));
  }

  function zoomOut() {
    setZoom((value) => Math.max(0.5, value - 0.25));
  }

  function rotateClockwise() {
    setRotation((value) => (value + 90) % 360);
  }

  function movePreview(next: number) {
    if (next < 0 || next >= previews.length) {
      return;
    }

    setIndex(next);
    resetView();
  }

  // Access the DOM ref only when the user clicks.
  async function toggleFullscreen() {
    const element = panel.current;

    if (!element) return;

    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
        return;
      }

      if (typeof element.requestFullscreen !== "function") {
        toast.error(
          "Fullscreen is unavailable in this browser.",
        );

        return;
      }

      await element.requestFullscreen();
    } catch {
      toast.error("Unable to enter or exit fullscreen.");
    }
  }

  return (
    <section
      ref={panel}
      className="group/viewer overflow-hidden rounded-xl border border-border bg-card fullscreen:overflow-auto"
    >
      {/* Viewer header and toolbar */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4">
        <div>
          <h2 className="font-semibold">
            Medical image viewer
          </h2>

          <p className="text-xs text-muted-foreground">
            Backend-generated representative previews
          </p>
        </div>

        <div
          role="group"
          aria-label="Image viewer controls"
          className="flex gap-1"
        >
          <button
            type="button"
            title="Zoom in"
            aria-label="Zoom in"
            onClick={zoomIn}
            disabled={!imageAvailable || zoom >= 4}
            className={TOOL_BUTTON_CLASS}
          >
            <ZoomIn className="size-4" />
          </button>

          <button
            type="button"
            title="Zoom out"
            aria-label="Zoom out"
            onClick={zoomOut}
            disabled={!imageAvailable || zoom <= 0.5}
            className={TOOL_BUTTON_CLASS}
          >
            <ZoomOut className="size-4" />
          </button>

          <button
            type="button"
            title="Rotate clockwise"
            aria-label="Rotate clockwise"
            onClick={rotateClockwise}
            disabled={!imageAvailable}
            className={TOOL_BUTTON_CLASS}
          >
            <RotateCw className="size-4" />
          </button>

          <button
            type="button"
            title="Reset view"
            aria-label="Reset view"
            onClick={resetView}
            disabled={!imageAvailable}
            className={TOOL_BUTTON_CLASS}
          >
            <RotateCcw className="size-4" />
          </button>

          <button
            type="button"
            title="Toggle fullscreen"
            aria-label="Toggle fullscreen"
            onClick={() => {
              void toggleFullscreen();
            }}
            className={TOOL_BUTTON_CLASS}
          >
            <Maximize className="size-4" />
          </button>
        </div>
      </header>

      {/* Medical image viewport */}
      <div
        className="relative flex h-[420px] touch-none items-center justify-center overflow-hidden bg-[#080b10] group-fullscreen/viewer:h-[65vh]"
        onPointerDown={(event) => {
          if (!imageAvailable) return;

          drag.current = {
            x: event.clientX,
            y: event.clientY,
            px: pan.x,
            py: pan.y,
          };

          event.currentTarget.setPointerCapture(
            event.pointerId,
          );
        }}
        onPointerMove={(event) => {
          const currentDrag = drag.current;

          if (!currentDrag) return;

          setPan({
            x:
              currentDrag.px +
              event.clientX -
              currentDrag.x,

            y:
              currentDrag.py +
              event.clientY -
              currentDrag.y,
          });
        }}
        onPointerUp={() => {
          drag.current = null;
        }}
        onPointerCancel={() => {
          drag.current = null;
        }}
        onLostPointerCapture={() => {
          drag.current = null;
        }}
      >
        <span className="absolute left-4 top-4 z-10 font-mono text-xs text-slate-400">
          {modalityLabel} · PREVIEW
        </span>

        {src && imageAvailable ? (
          <img
            key={index}
            src={src}
            alt={`Medical image preview ${index + 1}`}
            draggable={false}
            onError={() => {
              setFailed((values) =>
                values.includes(index)
                  ? values
                  : [...values, index],
              );
            }}
            className="max-h-full max-w-full cursor-grab select-none object-contain active:cursor-grabbing"
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px) rotate(${rotation}deg) scale(${zoom})`,

              filter: `brightness(${brightness}%) contrast(${contrast}%)`,
            }}
          />
        ) : (
          <p className="max-w-xs p-6 text-center text-sm text-slate-400">
            {previews.length
              ? "Preview encoding unsupported or image could not be decoded."
              : "No image previews returned by the inference engine."}
          </p>
        )}
      </div>

      {/* Preview navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border p-4 text-xs text-muted-foreground">
        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-label="Previous preview"
            disabled={index === 0}
            onClick={() => movePreview(index - 1)}
            className="rounded border border-border p-2 disabled:opacity-30"
          >
            <ChevronLeft className="size-4" />
          </button>

          <span>
            Preview {previews.length ? index + 1 : 0}
            {" / "}
            {previews.length}
          </span>

          <button
            type="button"
            aria-label="Next preview"
            disabled={index + 1 >= previews.length}
            onClick={() => movePreview(index + 1)}
            className="rounded border border-border p-2 disabled:opacity-30"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>

        <span>
          {Math.round(zoom * 100)}% · Drag to pan
        </span>
      </div>

      {/* Display adjustments */}
      <div className="grid gap-4 border-t border-border p-4 sm:grid-cols-2">
        <label className="space-y-2 text-xs text-muted-foreground">
          <span className="flex justify-between">
            Brightness
            <span>{brightness}%</span>
          </span>

          <input
            type="range"
            min={50}
            max={150}
            value={brightness}
            disabled={!imageAvailable}
            onChange={(event) =>
              setBrightness(Number(event.target.value))
            }
            className="w-full accent-primary disabled:opacity-30"
          />
        </label>

        <label className="space-y-2 text-xs text-muted-foreground">
          <span className="flex justify-between">
            Contrast
            <span>{contrast}%</span>
          </span>

          <input
            type="range"
            min={50}
            max={150}
            value={contrast}
            disabled={!imageAvailable}
            onChange={(event) =>
              setContrast(Number(event.target.value))
            }
            className="w-full accent-primary disabled:opacity-30"
          />
        </label>
      </div>

      <p className="px-4 pb-4 text-xs text-muted-foreground">
        Display adjustments only; not DICOM window/level
        or diagnostic rendering.
      </p>
    </section>
  );
}
