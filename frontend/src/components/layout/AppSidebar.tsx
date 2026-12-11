"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { navigation } from "@/config/navigation";
import { cn } from "@/lib/utils";
import Brand from "./Brand";
import SystemStatus from "./SystemStatus";

interface AppSidebarProps {
    onNavigate?: () => void;
}

export default function AppSidebar({
    onNavigate,
}: AppSidebarProps) {
    const pathname = usePathname();

    return (
        <aside className="flex h-full w-full flex-col bg-sidebar px-4 py-6">
            <div className="mb-10 px-2">
                <Brand />
            </div>

            <nav
                aria-label="Main navigation"
                className="flex-1 space-y-8"
            >
                {navigation.map((group) => (
                    <section key={group.label}>
                        <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                            {group.label}
                        </p>

                        <div className="space-y-1">
                            {group.items.map((item) => {
                                const Icon = item.icon;

                                const isActive =
                                item.href === "/"
                                    ? pathname === "/"
                                    : pathname === item.href ||
                                    pathname.startsWith(`${item.href}/`);

                                return (
                                    <Link
                                        key={item.href}
                                        href={item.href}
                                        onClick={onNavigate}
                                        aria-current={
                                            isActive ? "page" : undefined
                                        }
                                        className={cn(
                                            "flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition-colors",
                                            isActive
                                                ? "bg-primary/10 text-primary"
                                                : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                                            )}
                                    >
                                        <Icon className="size-[18px] shrink-0" />
                                        {item.title}
                                    </Link>
                                );
                            })}
                        </div>
                    </section>
                ))}
            </nav>

            <div className="space-y-4">
                <SystemStatus />

                <p className="px-2 text-[11px] text-muted-foreground">
                    Research prototype
                </p>
            </div>
        </aside>
    );
}