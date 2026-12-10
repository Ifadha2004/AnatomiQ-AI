import { Construction } from "lucide-react";

interface PagePlaceholderProps {
    title: string;
    description: string;
}

export default function PagePlaceholder({
    title,
    description,
}: PagePlaceholderProps) {
    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-3xl font-semibold tracking-tight">
                    {title}
                </h1>

                <p className="mt-2 text-sm text-muted-foreground">
                    {description}
                </p>
            </div>

            <div className="flex min-h-[400px] flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card p-8 text-center">
                <div className="mb-5 rounded-2xl bg-primary/10 p-4">
                    <Construction className="size-8 text-primary" />
                </div>

                <h2 className="text-lg font-semibold">
                    Workspace under development
                </h2>

                <p className="mt-2 max-w-sm text-sm text-muted-foreground">
                    This module will be implemented in the upcoming
                    development phase.
                </p>
            </div>
        </div>
    );
}