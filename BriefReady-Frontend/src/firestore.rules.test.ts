import {readFileSync} from 'node:fs';
import {afterAll,beforeAll,beforeEach,describe,it} from 'vitest';
import {assertFails,assertSucceeds,initializeTestEnvironment,type RulesTestEnvironment} from '@firebase/rules-unit-testing';
import {doc,getDoc,setDoc,updateDoc} from 'firebase/firestore';

let testEnv:RulesTestEnvironment;
const roomId='BR-1234';
const room={
 ownerUid:'owner',
 clientUids:['client'],
 status:'draft',
 updatedAt:'now',
 lastEditedBy:'owner',
 request:{originalEmail:'',category:'General',clientEmail:''},
 questions:[],
 missingInformation:[],
 freelancer:{projectName:'Project',objective:'',deliverables:[],requirements:[],timeline:'',quote:'',notes:''},
 client:{name:'',company:'',contactEmail:'',audience:'',brandAssets:'',references:'',approver:'',notes:'',answers:{}},
 changeRequests:[],
 clientNotifications:[],
 ownerDismissed:[],
 clientDismissed:[]
};
const ownerRoom={...room,clientUids:[]};

beforeAll(async()=>{
 testEnv=await initializeTestEnvironment({
  projectId:'demo-briefready',
  firestore:{rules:readFileSync('../firestore.rules','utf8'),host:'127.0.0.1',port:8080}
 });
});
beforeEach(async()=>{await testEnv.clearFirestore()});
afterAll(async()=>{await testEnv.cleanup()});

async function seedRoom(){
 await testEnv.withSecurityRulesDisabled(async context=>{
  await setDoc(doc(context.firestore(),'rooms',roomId),room);
 });
}

describe('room Firestore rules',()=>{
 it('allows the owner to create and update freelancer fields',async()=>{
  const owner=testEnv.authenticatedContext('owner').firestore();
  await assertSucceeds(setDoc(doc(owner,'rooms',roomId),ownerRoom));
  await assertSucceeds(updateDoc(doc(owner,'rooms',roomId),{'freelancer.projectName':'Updated'}));
 });

 it('allows a client uid to update only client fields',async()=>{
  await seedRoom();
  const client=testEnv.authenticatedContext('client').firestore();
  await assertSucceeds(updateDoc(doc(client,'rooms',roomId),{'client.notes':'Client note'}));
  await assertFails(updateDoc(doc(client,'rooms',roomId),{'freelancer.notes':'Forbidden'}));
 });

 it('prevents the owner from updating client fields',async()=>{
  await seedRoom();
  const owner=testEnv.authenticatedContext('owner').firestore();
  await assertFails(updateDoc(doc(owner,'rooms',roomId),{'client.notes':'Forbidden'}));
 });

 it('prevents a stranger from reading a room',async()=>{
  await seedRoom();
  const stranger=testEnv.authenticatedContext('stranger').firestore();
  await assertFails(getDoc(doc(stranger,'rooms',roomId)));
 });

 it('keeps ownerUid and clientUids immutable from clients',async()=>{
  await seedRoom();
  const client=testEnv.authenticatedContext('client').firestore();
  await assertFails(updateDoc(doc(client,'rooms',roomId),{ownerUid:'stranger'}));
  await assertFails(updateDoc(doc(client,'rooms',roomId),{clientUids:['stranger']}));
 });

 it('allows only the owner to read roomSecrets',async()=>{
  await testEnv.withSecurityRulesDisabled(async context=>{
   await setDoc(doc(context.firestore(),'rooms',roomId),room);
   await setDoc(doc(context.firestore(),'roomSecrets',roomId),{key:'ABC123'});
  });
  await assertSucceeds(getDoc(doc(testEnv.authenticatedContext('owner').firestore(),'roomSecrets',roomId)));
  await assertFails(getDoc(doc(testEnv.authenticatedContext('client').firestore(),'roomSecrets',roomId)));
 });
});
