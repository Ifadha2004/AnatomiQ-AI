import { apiRequest } from "./client";
import {
    healthSchema,
    modelInfoSchema,
} from "@/lib/schemas/system";

export async function getHealth(signal?: AbortSignal) {
    const data = await apiRequest<unknown>("/health", {
        signal,
    });

    return healthSchema.parse(data);
}

export async function getModelInfo(signal?: AbortSignal) {
    const data = await apiRequest<unknown>(
        "/api/v1/model-info",
        { signal },
    );

    return modelInfoSchema.parse(data);
}