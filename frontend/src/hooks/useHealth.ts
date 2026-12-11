import { useQuery } from "@tanstack/react-query";
import { getHealth } from "@/lib/api/system";

export function useHealth() {
    return useQuery({
        queryKey: ["system", "health"],
        queryFn: ({ signal }) => getHealth(signal),
        refetchInterval: 30_000,
        retry: false,
    });
}