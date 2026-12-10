import type { LucideIcon } from "lucide-react";

interface MetricCardProps {
    title: string;
    value: string;
    description: string;
    icon: LucideIcon;
}

export default function MetricCard({
    title,
    value,
    description,
    icon: Icon,
}: MetricCardProps) {
    return (
        <article className="rounded-xl border border-border bg-card p-5">
            <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">
                    {title}
                </p>

                <Icon className="size-5 text-primary" />
            </div>

            <p className="mt-4 font-mono text-[30px] font-semibold leading-none tracking-tight tabular-nums">
                {value}
            </p>

            <p className="mt-2 text-xs text-muted-foreground">
                {description}
            </p>
        </article>
    );
}