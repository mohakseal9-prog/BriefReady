import {create} from 'zustand';
import {createJSONStorage,persist} from 'zustand/middleware';
import {briefs as initialBriefs} from '../api/mocks';
import type {Brief} from '../api/types';
export type ViewMode='comfortable'|'compact';
interface UIState{viewMode:ViewMode;selectedRequestId:string|null;briefs:Brief[];setViewMode:(mode:ViewMode)=>void;setSelectedRequestId:(id:string|null)=>void;addBrief:(brief:Brief)=>void;updateBrief:(brief:Brief)=>void}
const notifyBriefUpdate=()=>{if(typeof window!=='undefined')queueMicrotask(()=>window.dispatchEvent(new Event('briefready:briefs-updated')))};
export const useUIStore=create<UIState>()(persist((set)=>({viewMode:'comfortable',selectedRequestId:null,briefs:initialBriefs,setViewMode:viewMode=>set({viewMode}),setSelectedRequestId:id=>set({selectedRequestId:id}),addBrief:brief=>set(state=>{notifyBriefUpdate();return{briefs:[brief,...state.briefs.filter(item=>item.id!==brief.id)]}}),updateBrief:brief=>set(state=>{notifyBriefUpdate();return{briefs:state.briefs.map(item=>item.id===brief.id?brief:item)}})}),{name:'briefready-workspace',storage:createJSONStorage(()=>localStorage),partialize:state=>({viewMode:state.viewMode,selectedRequestId:state.selectedRequestId,briefs:state.briefs})}));
