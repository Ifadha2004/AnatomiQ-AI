import Link from "next/link";

import {
    ArrowUpRight,
    type LucideIcon,
} from "lucide-react";

import { formatAnatomy } from "@/lib/formatters";
import type { Modality } from "@/lib/schemas/system";

interface ModalityCardProps {
    code: Modality;
    title: string;
    description: string;
    icon: LucideIcon;
    classes?: string[];
}

export default function ModalityCard({
    code,
    title,
    description,
    icon: Icon,
    classes,
}: ModalityCardProps) {
    return (
        <Link
            href={`/examination?modality=${code}`}
            className="group flex h-full flex-col rounded-xl border border-border bg-card p-5 transition-colors hover:border-primary/50"
        >
            <div className="flex items-start justify-between">
                <div className="flex size-12 items-center justify-center rounded-xl bg-primary/10">
                    <Icon
                        className="size-6 text-primary"
                        strokeWidth={1.8}
                    />
                </div>

                <ArrowUpRight className="size-5 text-muted-foreground transition-colors group-hover:text-primary" />
            </div>

            <h3 className="mt-5 font-semibold">
                {title}
            </h3>

            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {description}
            </p>

            <div className="mb-5 mt-5">
                <p className="mb-3 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                    Supported anatomical regions
                </p>

                {classes ? (
                    <div className="flex flex-wrap gap-1.5">
                        {classes.map((anatomy) => (
                            <span
                                key={anatomy}
                                className="rounded-md border border-border bg-background/50 px-2 py-1 text-[11px] text-muted-foreground"
                            >
                                {formatAnatomy(anatomy)}
                            </span>
                        ))}

                        {classes.length === 0 && (
                        <span className="text-xs text-muted-foreground">
                            No classes reported
                        </span>
                        )}
                    </div>
                ) : (
                    <p className="text-xs text-muted-foreground">
                        Class information unavailable
                    </p>
                )}
            </div>

            <div className="mt-auto border-t border-border pt-4">
                <span className="text-xs font-medium text-primary">
                    Start examination
                </span>
            </div>
        </Link>
    );
}