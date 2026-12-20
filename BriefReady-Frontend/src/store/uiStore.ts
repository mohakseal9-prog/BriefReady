import {create} from 'zustand';
export type ViewMode='comfortable'|'compact';
interface UIState{viewMode:ViewMode;setViewMode:(mode:ViewMode)=>void}
export const useUIStore=create<UIState>(set=>({viewMode:'comfortable',setViewMode:viewMode=>set({viewMode})}));
