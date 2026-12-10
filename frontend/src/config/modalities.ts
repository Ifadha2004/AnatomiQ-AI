import {
    Bone,
    ScanLine,
    Brain,
} from "lucide-react";

import type { Modality } from "@/lib/schemas/system";

export const MODALITIES = [
    {
        code: "xray",
        shortLabel: "X-ray",
        title: "X-ray",
        description:
        "Anatomical recognition from projection radiographs.",
        icon: Bone,
    },
    {
        code: "ct",
        shortLabel: "CT",
        title: "Computed Tomography",
        description:
        "Anatomical recognition from cross-sectional CT series.",
        icon: ScanLine,
    },
    {
        code: "mri",
        shortLabel: "MRI",
        title: "Magnetic Resonance",
        description:
        "Anatomical recognition from supported MRI examinations.",
        icon: Brain,
    },
] as const satisfies readonly {
    code: Modality;
    shortLabel: string;
    title: string;
    description: string;
    icon: typeof Bone;
}[];