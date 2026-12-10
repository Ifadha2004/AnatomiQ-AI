import AppSidebar from "@/components/layout/AppSidebar";
import AppHeader from "@/components/layout/AppHeader";

export default function WorkspaceLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <div className="min-h-screen bg-background">
            <div className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-border lg:block">
                <AppSidebar />
            </div>

            <div className="min-w-0 lg:pl-64">
                <AppHeader />

                <main className="mx-auto max-w-[1600px] p-4 md:p-8">
                    {children}
                </main>
            </div>
        </div>
    );
}