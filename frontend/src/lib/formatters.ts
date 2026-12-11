const ANATOMY_LABELS: Record<string, string> = {
    chest: "Chest",
    knee: "Knee",
    wrist: "Wrist",
    abdomen: "Abdomen",
    abdomen_pelvis: "Abdomen & Pelvis",
    brain: "Brain",
    thorax: "Thorax",
    lumbar_spine: "Lumbar Spine",
    pelvis: "Pelvis",
};

export function formatAnatomy(value: string): string {
    return (
        ANATOMY_LABELS[value] ??
        value
        .replace(/_/g, " ")
        .replace(/\b\w/g, (character) =>
            character.toUpperCase(),
        )
    );
}

export function formatPercentage(value: number): string {
    return `${(value * 100).toFixed(1)}%`;
}