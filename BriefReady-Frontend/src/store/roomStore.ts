import {create} from 'zustand';
import {createJSONStorage,persist} from 'zustand/middleware';
import type {ParsedResult,Question} from '../api/types';

export interface RoomChangeRequest{id:string;text:string;createdAt:string}
export interface ClientNotification{id:string;text:string;createdAt:string}
export interface SessionRoom{
  id:string;key:string;ownerUid:string;
  parsed:ParsedResult;
  questions:Question[];
  answers:Record<string,string>;
  changeRequests:RoomChangeRequest[];
  clientNotifications:ClientNotification[];
  freelancerNotifications:ClientNotification[];
  updatedAt:string;
  remoteSaved?:boolean;
  clientNotified?:boolean;
  clientEmail?:string;
  projectName?:string;
}
interface RoomState{
  rooms:SessionRoom[];
  createRoom:(parsed:ParsedResult,questions:Question[],ownerUid:string,clientEmail?:string,projectName?:string)=>SessionRoom;
  upsertRoom:(room:SessionRoom)=>void;
  removeRoom:(id:string)=>void;
  syncRemoteRooms:(rooms:SessionRoom[])=>void;
  getRoom:(id:string,key:string)=>SessionRoom|null;
  submitAnswers:(id:string,answers:Record<string,string>)=>void;
  addChangeRequest:(id:string,text:string)=>void;
  addClientNotification:(id:string,text:string)=>void;
  addFreelancerNotification:(id:string,text:string)=>void;
  removeChangeRequest:(id:string,requestId:string)=>void;
  removeClientNotification:(id:string,notificationId:string)=>void;
  removeFreelancerNotification:(id:string,notificationId:string)=>void;
  adoptGuestRooms:(ownerUid:string)=>void;
  removeOwnerRooms:(ownerUid:string)=>void;
}
const notify=()=>{if(typeof window!=='undefined')queueMicrotask(()=>window.dispatchEvent(new Event('briefready:rooms-updated')))}
const key=()=>{const bytes=new Uint8Array(6);crypto.getRandomValues(bytes);return Array.from(bytes,x=>x%36).map(x=>x.toString(36)).join('').slice(0,6).toUpperCase()}
export const useRoomStore=create<RoomState>()(persist((set,get)=>({
 rooms:[],
 upsertRoom:room=>{set(state=>({rooms:[room,...state.rooms.filter(item=>item.id!==room.id)]}));notify()},
 removeRoom:id=>{set(state=>({rooms:state.rooms.filter(room=>room.id!==id)}));notify()},
 syncRemoteRooms:remoteRooms=>{set(state=>{const localById=new Map(state.rooms.map(room=>[room.id,room]));const synced=remoteRooms.map(room=>({...localById.get(room.id),...room,key:room.key||localById.get(room.id)?.key||''}));const ownedIds=new Set(synced.map(room=>room.id));return{rooms:[...synced,...state.rooms.filter(room=>!ownedIds.has(room.id)&&room.ownerUid!=='guest')]}});notify()},
 createRoom:(parsed,questions,ownerUid,clientEmail,projectName)=>{const room={id:parsed.request.id,key:key(),ownerUid,parsed,questions,answers:{},changeRequests:[],clientNotifications:[],freelancerNotifications:[],updatedAt:new Date().toISOString(),clientEmail,projectName};set(state=>({rooms:[room,...state.rooms.filter(item=>item.id!==room.id)]}));notify();return room},
 getRoom:(id,roomKey)=>get().rooms.find(room=>room.id===id&&room.key===roomKey.toUpperCase())||null,
 submitAnswers:(id,answers)=>{set(state=>({rooms:state.rooms.map(room=>room.id===id?{...room,answers,updatedAt:new Date().toISOString()}:room)}));notify()},
 addChangeRequest:(id,text)=>{set(state=>({rooms:state.rooms.map(room=>room.id===id?{...room,changeRequests:[{id:`REQ-${Date.now()}`,text:text.trim(),createdAt:new Date().toISOString()},...room.changeRequests],updatedAt:new Date().toISOString()}:room)}));notify()},
 addClientNotification:(id,text)=>{set(state=>({rooms:state.rooms.map(room=>room.id===id?{...room,clientNotifications:[{id:`NOTICE-${Date.now()}`,text:text.trim(),createdAt:new Date().toISOString()},...(room.clientNotifications??[])],updatedAt:new Date().toISOString()}:room)}));notify()},
 addFreelancerNotification:(id,text)=>{set(state=>({rooms:state.rooms.map(room=>room.id===id?{...room,freelancerNotifications:[{id:`NOTICE-${Date.now()}`,text:text.trim(),createdAt:new Date().toISOString()},...(room.freelancerNotifications??[])],updatedAt:new Date().toISOString()}:room)}));notify()},
 removeChangeRequest:(id,requestId)=>{set(state=>({rooms:state.rooms.map(room=>room.id===id?{...room,changeRequests:room.changeRequests.filter(request=>request.id!==requestId),updatedAt:new Date().toISOString()}:room)}));notify()},
 removeClientNotification:(id,notificationId)=>{set(state=>({rooms:state.rooms.map(room=>room.id===id?{...room,clientNotifications:(room.clientNotifications??[]).filter(notification=>notification.id!==notificationId),updatedAt:new Date().toISOString()}:room)}));notify()},
 removeFreelancerNotification:(id,notificationId)=>{set(state=>({rooms:state.rooms.map(room=>room.id===id?{...room,freelancerNotifications:(room.freelancerNotifications??[]).filter(notification=>notification.id!==notificationId),updatedAt:new Date().toISOString()}:room)}));notify()},
 adoptGuestRooms:ownerUid=>{set(state=>({rooms:state.rooms.map(room=>room.ownerUid==='guest'?{...room,ownerUid}:room)}));notify()},
 removeOwnerRooms:ownerUid=>{set(state=>({rooms:state.rooms.filter(room=>room.ownerUid!==ownerUid)}));notify()}
}),{name:'briefready-rooms',storage:createJSONStorage(()=>localStorage),partialize:state=>({rooms:state.rooms})}));
