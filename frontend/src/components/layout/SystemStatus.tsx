"use client";

import { useHealth } from "@/hooks/useHealth";
import { cn } from "@/lib/utils";

export default function SystemStatus() {
    const { data, isPending, isError } = useHealth();

    const isReady =
        !isError &&
        data?.status === "ready" &&
        data?.model_loaded === true;

    const label = isPending
        ? "Connecting to API"
        : isError
        ? "API unavailable"
        : isReady
            ? "Inference API online"
            : "Inference engine not ready";

    const colour = isPending
        ? "bg-amber-400"
        : isError
        ? "bg-red-400"
        : isReady
            ? "bg-emerald-400"
            : "bg-amber-400";

    return (
        <div
        role="status"
        className="rounded-lg border border-border bg-background/50 px-3 py-3"
        >
            <div className="flex items-center gap-3">
                <span className="relative flex size-2.5 shrink-0">
                    {isReady && (
                        <span
                        className={cn(
                            "absolute inline-flex size-full animate-ping rounded-full opacity-50 motion-reduce:animate-none",
                            colour,
                        )}
                        />
                    )}

                    <span
                        className={cn(
                            "relative inline-flex size-2.5 rounded-full",
                            colour,
                        )}
                    />
                </span>

                <span className="text-xs font-medium text-foreground">
                    {label}
                </span>
            </div>

            {isReady && data?.device && (
                <p className="ml-[22px] mt-1.5 text-[10px] text-muted-foreground">
                    {data.device.toUpperCase()} · Model loaded
                </p>
            )}
        </div>
    );
}