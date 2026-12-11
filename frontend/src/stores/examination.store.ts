import { create } from "zustand";
import type { AnalysisResult } from "@/lib/schemas/analysis";

export interface ExaminationRecord {
  id: string;
  createdAt: string;
  result: AnalysisResult;
}
interface ExaminationState {
  records: ExaminationRecord[];
  addResult: (result: AnalysisResult) => string;
  clear: () => void;
}

// No persistence: medical previews stay in browser memory only.
export const useExaminationStore = create<ExaminationState>((set) => ({
  records: [],
  addResult: (result) => {
    const id = crypto.randomUUID();
    set((state) => ({ records: [{ id, createdAt: new Date().toISOString(), result }, ...state.records].slice(0, 10) }));
    return id;
  },
  clear: () => set({ records: [] }),
}));
