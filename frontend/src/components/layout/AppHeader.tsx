"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import {
    Menu,
    ChevronRight,
    ShieldCheck,
} from "lucide-react";

import { navigation } from "@/config/navigation";
import { Button } from "@/components/ui/button";

import {
    Sheet,
    SheetContent,
    SheetTitle,
    SheetTrigger,
} from "@/components/ui/sheet";

import AppSidebar from "./AppSidebar";

export default function AppHeader() {
    const pathname = usePathname();

    const isExaminationResult =
    /^\/examination\/[^/]+\/?$/.test(pathname);

    const [open, setOpen] = useState(false);

    const currentPage = navigation
        .flatMap((group) => group.items)
        .find((item) =>
        item.href === "/"
            ? pathname === "/"
            : pathname === item.href ||
            pathname.startsWith(`${item.href}/`),
        );

  return (
    <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between border-b border-border bg-background/95 px-4 backdrop-blur md:px-8">
        <div className="flex items-center gap-3">
            <Sheet open={open} onOpenChange={setOpen}>
                <SheetTrigger
                    render={
                        <Button
                        variant="ghost"
                        size="icon"
                        className="lg:hidden"
                        aria-label="Open navigation"
                        />
                    }
                >
                    <Menu className="size-5" />
                </SheetTrigger>

                <SheetContent
                    side="left"
                    className="w-64 border-border p-0"
                >
                    <SheetTitle className="sr-only">
                        Main navigation
                    </SheetTitle>

                    <AppSidebar
                        onNavigate={() => setOpen(false)}
                    />
                </SheetContent>
            </Sheet>

            <span className="hidden text-sm text-muted-foreground sm:inline">
                Workspace
            </span>

            <ChevronRight className="hidden size-4 text-muted-foreground sm:block" />

            <span className="text-sm font-medium">
                {isExaminationResult
                    ? "Examination Results"
                    : currentPage?.title ?? "Workspace"}
            </span>
        </div>

        <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2">
            <ShieldCheck className="size-4 text-primary" />

            <span className="text-xs text-muted-foreground">
                Research use only
            </span>
        </div>
    </header>
  );
}