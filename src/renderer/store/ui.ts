import { create } from "zustand";

interface UiState {
  advanced: boolean;
  setAdvanced: (advanced: boolean) => void;
}

export const useUiStore = create<UiState>((set) => ({
  advanced: false,
  setAdvanced: (advanced) => set({ advanced })
}));
