"use client";

import Link from "next/link";

import {
  Plus,
  ScanLine,
  BrainCircuit,
  ChartNoAxesCombined,
  Layers,
  ClipboardList,
  ShieldCheck,
  Cpu,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";

import { Button, buttonVariants } from "@/components/ui/button";

import MetricCard from "@/components/dashboard/MetricCard";
import ModalityCard from "@/components/dashboard/ModalityCard";

import { useModelInfo } from "@/hooks/useModelInfo";
import { useHealth } from "@/hooks/useHealth";

import { MODALITIES } from "@/config/modalities";
import { formatPercentage } from "@/lib/formatters";
import { cn } from "@/lib/utils";

export default function OverviewPage() {
  const {
    data: modelInfo,
    isPending,
    isError,
    refetch,
  } = useModelInfo();

  const { data: health } = useHealth();

  const supportedClasses = modelInfo?.supported_classes;

  const modalityCount = supportedClasses
    ? Object.values(supportedClasses).filter(
        (classes) => classes.length > 0,
      ).length
    : null;

  const classCount = supportedClasses
    ? Object.values(supportedClasses).reduce(
        (total, classes) => total + classes.length,
        0,
      )
    : null;

  const policy = modelInfo?.review_policy;

  return (
    <div className="space-y-8">
      {/* Page heading */}
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-primary">
            AnatomiQ Workspace
          </p>

          <h1 className="text-[32px] font-semibold leading-tight tracking-[-0.035em]">
            Overview
          </h1>

          <p className="mt-2 text-sm text-muted-foreground">
            AI-powered anatomical recognition and medical
            imaging verification.
          </p>
        </div>

        <Link
          href="/examination"
          className={cn(
            buttonVariants({ variant: "default" }),
            "h-10 gap-2 px-4 font-medium",
          )}
        >
          <Plus className="size-4" />
          <span>New Examination</span>
        </Link>
      </section>

      {/* Backend information error */}
      {isError && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
          <div className="flex items-center gap-3">
            <AlertTriangle className="size-5 shrink-0 text-amber-400" />

            <div>
              <p className="text-sm font-medium">
                Model information unavailable
              </p>

              <p className="mt-1 text-xs text-muted-foreground">
                Check the backend connection and try again.
              </p>
            </div>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
          >
            <RefreshCw className="size-4" />
            Retry
          </Button>
        </div>
      )}

      {/* Model metrics */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          title="Imaging Modalities"
          value={
            modalityCount !== null
              ? String(modalityCount).padStart(2, "0")
              : "—"
          }
          description={
            modelInfo
              ? `${classCount} modality-specific classes`
              : "Awaiting model information"
          }
          icon={ScanLine}
        />

        <MetricCard
          title="Active Model"
          value={
            modelInfo?.version
              ? `v${modelInfo.version}`
              : "—"
          }
          description={
            isPending
              ? "Retrieving model information"
              : isError
                ? "Model information unavailable"
                : modelInfo?.project ?? "Not reported"
          }
          icon={BrainCircuit}
        />

        <MetricCard
          title="Macro F1-score"
          value="—"
          description="Awaiting evaluation artefacts"
          icon={ChartNoAxesCombined}
        />

        <MetricCard
          title="Examinations"
          value="00"
          description="Current session · History pending"
          icon={Layers}
        />
      </section>

      {/* Imaging modalities */}
      <section>
        <h2 className="text-lg font-semibold">
          Imaging Modalities
        </h2>

        <p className="mb-5 mt-1 text-sm text-muted-foreground">
          Select an imaging modality to begin an examination.
        </p>

        <div className="grid gap-4 md:grid-cols-3">
          {MODALITIES.map((modality) => (
            <ModalityCard
              key={modality.code}
              {...modality}
              classes={
                supportedClasses?.[modality.code]
              }
            />
          ))}
        </div>
      </section>

      {/* Runtime and model policy */}
      <section className="grid gap-4 lg:grid-cols-2">
        {/* Inference environment */}
        <article className="rounded-xl border border-border bg-card p-5">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10">
              <Cpu className="size-5 text-primary" />
            </div>

            <div>
              <h2 className="font-semibold">
                Inference Environment
              </h2>

              <p className="text-xs text-muted-foreground">
                Runtime configuration
              </p>
            </div>
          </div>

          <div className="space-y-4 text-sm">
            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">
                Inference device
              </span>

              <span className="font-mono font-medium">
                {health?.device.toUpperCase() ??
                  modelInfo?.device.toUpperCase() ??
                  "—"}
              </span>
            </div>

            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">
                Model bundle
              </span>

              <span
                className={cn(
                  "font-medium",
                  health?.model_loaded
                    ? "text-emerald-400"
                    : "text-muted-foreground",
                )}
              >
                {health
                  ? health.model_loaded
                    ? "Loaded"
                    : "Not loaded"
                  : "Unavailable"}
              </span>
            </div>

            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">
                Model version
              </span>

              <span className="font-mono">
                {modelInfo?.version ?? "—"}
              </span>
            </div>

            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">
                External validation
              </span>

              <span className="text-muted-foreground">
                {modelInfo
                  ? modelInfo.external_validation_completed
                    ? "Completed"
                    : "Not completed"
                  : "Unavailable"}
              </span>
            </div>
          </div>
        </article>

        {/* Backend review policy */}
        <article className="rounded-xl border border-border bg-card p-5">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10">
              <ShieldCheck className="size-5 text-primary" />
            </div>

            <div>
              <h2 className="font-semibold">
                AI Review Policy
              </h2>

              <p className="text-xs text-muted-foreground">
                Backend-controlled verification thresholds
              </p>
            </div>
          </div>

          <div className="space-y-4 text-sm">
            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">
                Minimum image confidence
              </span>

              <span className="font-mono font-medium">
                {policy
                  ? formatPercentage(
                      policy.minimum_image_confidence,
                    )
                  : "—"}
              </span>
            </div>

            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">
                Minimum probability margin
              </span>

              <span className="font-mono font-medium">
                {policy
                  ? formatPercentage(
                      policy.minimum_probability_margin,
                    )
                  : "—"}
              </span>
            </div>

            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">
                Minimum volumetric slices
              </span>

              <span className="font-mono font-medium">
                {policy?.minimum_volumetric_slices ?? "—"}
              </span>
            </div>

            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">
                Metadata disagreement review
              </span>

              <span className="font-medium text-muted-foreground">
                {policy
                  ? policy.metadata_disagreement_review
                    ? "Enabled"
                    : "Disabled"
                  : "Unavailable"}
              </span>
            </div>
          </div>
        </article>
      </section>

      {/* Recent examinations */}
      <section className="rounded-xl border border-border bg-card">
        <div className="border-b border-border p-5">
          <h2 className="font-semibold">
            Recent Examinations
          </h2>

          <p className="mt-1 text-sm text-muted-foreground">
            Your recent anatomical recognition results.
          </p>
        </div>

        <div className="flex flex-col items-center px-6 py-12 text-center">
          <ClipboardList className="mb-4 size-10 text-muted-foreground" />

          <h3 className="font-medium">
            No examinations yet
          </h3>

          <p className="mt-2 text-sm text-muted-foreground">
            Start a new examination to analyse medical images.
          </p>

          <Link
            href="/examination"
            className={cn(
              buttonVariants({ variant: "outline" }),
              "mt-5 h-10 gap-2 px-4",
            )}
          >
            <ScanLine className="size-4" />
            <span>Start Examination</span>
          </Link>
        </div>
      </section>

      {/* Research disclaimer */}
      <footer className="border-t border-border pt-4 text-xs leading-relaxed text-muted-foreground">
        AnatomiQ AI is a research prototype for anatomical
        region recognition. It is not a diagnostic medical
        device. All predictions require appropriate human
        verification.
      </footer>
    </div>
  );
}