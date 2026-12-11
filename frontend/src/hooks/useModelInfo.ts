import { useQuery } from "@tanstack/react-query";
import { getModelInfo } from "@/lib/api/system";

export function useModelInfo() {
    return useQuery({
        queryKey: ["system", "model-info"],
        queryFn: ({ signal }) => getModelInfo(signal),
        staleTime: 300_000,
        retry: 1,
    });
}