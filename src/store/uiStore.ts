import { create } from 'zustand';
interface UIState { selectedRequestId: string | null; viewMode: 'table' | 'cards'; setSelectedRequestId: (id: string | null) => void; setViewMode: (mode: 'table' | 'cards') => void; }
export const useUIStore = create<UIState>(set => ({ selectedRequestId: null, viewMode: 'table', setSelectedRequestId: selectedRequestId => set({ selectedRequestId }), setViewMode: viewMode => set({ viewMode }) }));
