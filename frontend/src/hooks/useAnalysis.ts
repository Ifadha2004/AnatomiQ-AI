import { useMutation } from "@tanstack/react-query";
import { analyzeExamination } from "@/lib/api/analysis";

export function useAnalysis() {
  return useMutation({ mutationFn: analyzeExamination, retry: false, gcTime: 0 });
}
