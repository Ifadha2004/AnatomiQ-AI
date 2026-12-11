
import { Suspense, type ReactNode } from "react";

import AppSidebar from "@/components/layout/AppSidebar";
import AppHeader from "@/components/layout/AppHeader";

/**
 * Preserves the sidebar dimensions while runtime
 * navigation information becomes available.
 */
function SidebarFallback() {
    return (
        <aside
            className="flex h-full w-full flex-col bg-sidebar px-4 py-6"
            aria-busy="true"
            aria-label="Loading navigation"
        >
            {/* Brand placeholder */}
            <div className="mb-10 flex items-center gap-3 px-2">
                <div className="size-10 shrink-0 animate-pulse rounded-xl bg-secondary motion-reduce:animate-none" />

                <div className="flex-1 space-y-2">
                    <div className="h-4 w-28 animate-pulse rounded bg-secondary motion-reduce:animate-none" />
                    <div className="h-2 w-24 animate-pulse rounded bg-secondary motion-reduce:animate-none" />
                </div>
            </div>

            {/* Navigation placeholders */}
            <div className="flex-1 space-y-8">
                {[3, 2].map((count, groupIndex) => (
                    <div key={groupIndex} className="space-y-2">
                        <div className="mb-4 ml-3 h-2 w-20 rounded bg-secondary" />

                        {Array.from({ length: count }).map((_, index) => (
                            <div
                                key={index}
                                className="h-11 animate-pulse rounded-lg bg-secondary/50 motion-reduce:animate-none"
                            />
                        ))}
                    </div>
                ))}
            </div>

            {/* System status placeholder */}
            <div className="h-14 animate-pulse rounded-lg border border-border bg-background/50 motion-reduce:animate-none" />
        </aside>
    );
}

/**
 * Maintains the header height during prerendering
 * to prevent unnecessary layout shifts.
 */
function HeaderFallback() {
    return (
        <header
            className="sticky top-0 z-30 flex h-[72px] items-center justify-between border-b border-border bg-background/95 px-4 backdrop-blur md:px-8"
            aria-busy="true"
            aria-label="Loading workspace header"
        >
            <div className="flex items-center gap-3">
                <div className="h-4 w-20 animate-pulse rounded bg-secondary motion-reduce:animate-none" />

                <div className="h-4 w-24 animate-pulse rounded bg-secondary motion-reduce:animate-none" />
            </div>

            <div className="h-9 w-36 animate-pulse rounded-lg bg-secondary motion-reduce:animate-none" />
        </header>
    );
}

export default function WorkspaceLayout({
    children,
}: {
    children: ReactNode;
}) {
    return (
        <div className="min-h-screen bg-background">
            {/* Desktop navigation */}
            <div className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-border lg:block">
                <Suspense fallback={<SidebarFallback />}>
                    <AppSidebar />
                </Suspense>
            </div>

            {/* Main application workspace */}
            <div className="min-w-0 lg:pl-64">
                <Suspense fallback={<HeaderFallback />}>
                    <AppHeader />
                </Suspense>

                <main className="mx-auto max-w-[1600px] p-4 md:p-8">
                    {children}
                </main>
            </div>
        </div>
    );
}
