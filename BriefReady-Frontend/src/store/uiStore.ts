import {create} from 'zustand';
export type ViewMode='comfortable'|'compact';
interface UIState{viewMode:ViewMode;selectedRequestId:string|null;setViewMode:(mode:ViewMode)=>void;setSelectedRequestId:(id:string|null)=>void}
export const useUIStore=create<UIState>(set=>({viewMode:'comfortable',selectedRequestId:null,setViewMode:viewMode=>set({viewMode}),setSelectedRequestId:selectedRequestId=>set({selectedRequestId})}));
