import {useEffect,useState} from 'react';
import {collection,doc,onSnapshot,query,where,type DocumentData} from 'firebase/firestore';
import {db} from '../firebase';
import type {RoomData} from '../api/roomTypes';

export interface RoomState{
 room:RoomData|null;
 loading:boolean;
 error:string|null;
 notFound:boolean;
 forbidden:boolean;
}

function readRoom(id:string,data:DocumentData):RoomData{
 return {id,...data} as RoomData&{id:string};
}

export function useRoom(id?:string):RoomState{
 const[room,setRoom]=useState<RoomData|null>(null);
 const[loading,setLoading]=useState(Boolean(id));
 const[error,setError]=useState<string|null>(null);
 const[notFound,setNotFound]=useState(false);
 const[forbidden,setForbidden]=useState(false);
 useEffect(()=>{
  if(!id){setRoom(null);setLoading(false);setError(null);setNotFound(true);setForbidden(false);return}
  if(!db){setLoading(false);setError('Firebase is not configured.');return}
  setLoading(true);setError(null);setNotFound(false);setForbidden(false);
  return onSnapshot(doc(db,'rooms',id),snapshot=>{
   setLoading(false);
   if(!snapshot.exists()){setRoom(null);setNotFound(true);return}
   setRoom(readRoom(id,snapshot.data()));
  },caught=>{
   setLoading(false);
   const denied=caught.code==='permission-denied';
   setForbidden(denied);
   setError(denied?'You do not have access to this project room.':'Unable to load this project room.');
  });
 },[id]);
 return{room,loading,error,notFound,forbidden};
}

export function useOwnerRooms(uid?:string){
 const[rooms,setRooms]=useState<RoomData[]>([]);
 const[loading,setLoading]=useState(Boolean(uid));
 const[error,setError]=useState<string|null>(null);
 useEffect(()=>{
  if(!uid){setRooms([]);setLoading(false);setError(null);return}
  if(!db){setLoading(false);setError('Firebase is not configured.');return}
  setLoading(true);setError(null);
  return onSnapshot(query(collection(db,'rooms'),where('ownerUid','==',uid)),snapshot=>{
   setRooms(snapshot.docs.map(docSnapshot=>readRoom(docSnapshot.id,docSnapshot.data())));
   setLoading(false);
  },caught=>{
   setLoading(false);
   setError(caught.code==='permission-denied'?'You do not have access to these rooms.':'Unable to load project rooms.');
  });
 },[uid]);
 return{rooms,loading,error};
}

export function useRoomSecret(id?:string){
 const[key,setKey]=useState<string|null>(null);
 const[loading,setLoading]=useState(Boolean(id));
 const[error,setError]=useState<string|null>(null);
 useEffect(()=>{
  if(!id){setKey(null);setLoading(false);setError(null);return}
  if(!db){setLoading(false);setError('Firebase is not configured.');return}
  setLoading(true);setError(null);
  return onSnapshot(doc(db,'roomSecrets',id),snapshot=>{
   setLoading(false);
   setKey(snapshot.exists()?(snapshot.data().key as string|null):null);
  },caught=>{
   setLoading(false);
   setError(caught.code==='permission-denied'?'The room key is not available.':'Unable to load the room key.');
  });
 },[id]);
 return{key,loading,error};
}
