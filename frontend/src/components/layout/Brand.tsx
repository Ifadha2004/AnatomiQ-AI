import { Activity } from "lucide-react";
import Link from "next/link";

export default function Brand() {
    return (
        <Link
        href="/"
        className="flex items-center gap-3"
        aria-label="AnatomiQ AI — Overview"
        >
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10">
                <Activity
                    className="size-6 text-primary"
                    strokeWidth={1.8}
                />
            </div>

            <div>
                <p className="text-[19px] font-bold leading-tight tracking-[-0.04em]">
                    AnatomiQ<span className="ml-1 text-primary">AI</span>
                </p>

                <p className="mt-1 text-[8px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
                    Medical Intelligence
                </p>
            </div>
        </Link>
    );
}