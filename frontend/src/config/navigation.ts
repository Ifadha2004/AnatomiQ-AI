import {
    LayoutDashboard,
    ScanLine,
    History,
    ChartNoAxesCombined,
    ShieldCheck,
} from "lucide-react";

export const navigation = [
    {
        label: "Workspace",
        items: [
            {
                title: "Overview",
                href: "/",
                icon: LayoutDashboard,
            },
            {
                title: "New Examination",
                href: "/examination",
                icon: ScanLine,
            },
            {
                title: "Examination History",
                href: "/history",
                icon: History,
            },
        ],
    },
    {
        label: "Intelligence",
        items: [
            {
                title: "Model Performance",
                href: "/performance",
                icon: ChartNoAxesCombined,
            },
            {
                title: "About & AI Safety",
                href: "/about",
                icon: ShieldCheck,
            },
        ],
    },
];