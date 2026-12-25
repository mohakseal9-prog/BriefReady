import express,{NextFunction,Request,Response} from 'express';
import cors from 'cors';
import helmet from 'helmet';
import {randomInt} from 'crypto';
import {z} from 'zod';
import {initializeApp,applicationDefault} from 'firebase-admin/app';
import {getAuth} from 'firebase-admin/auth';
import {getFirestore,FieldValue} from 'firebase-admin/firestore';
import {onRequest} from 'firebase-functions/v2/https';
import {accessDenied,checkAccessLimit,generateCode,RateLimiter,verifyRoomAccess} from './security';

initializeApp({credential:applicationDefault()});
const db=getFirestore();
const app=express();
app.use(helmet());
app.use(cors({origin:(origin,cb)=>cb(null,!origin||['http://localhost:5173','http://localhost:5199'].includes(origin))}));
app.use(express.json());

type Authed=Request&{uid?:string};
const auth=async(req:Authed,res:Response,next:NextFunction)=>{
 try{
  const token=req.headers.authorization?.replace(/^Bearer /,'');
  if(!token)throw new Error();
  req.uid=(await getAuth().verifyIdToken(token)).uid;
  next();
 }catch{
  res.status(401).json({error:{code:'UNAUTHENTICATED',message:'Authentication required.'}});
 }
};
const fail=(code:string,message:string,status=400)=>Object.assign(new Error(message),{code,status});

const accountSchema=z.object({role:z.enum(['Freelancer','Agency']).optional()});
app.get('/api/health',(_,res)=>res.json({ok:true}));
app.post('/api/account/bootstrap',auth,async(req:Authed,res,next)=>{
 try{
  const input=accountSchema.parse(req.body);
  await db.collection('users').doc(req.uid!).set({role:input.role||'Freelancer',createdAt:FieldValue.serverTimestamp()},{merge:true});
  res.json({ok:true});
 }catch(e){next(e)}
});
app.get('/api/account',auth,async(req:Authed,res,next)=>{
 try{res.json((await db.collection('users').doc(req.uid!).get()).data()||{})}catch(e){next(e)}
});
app.patch('/api/account',auth,async(req:Authed,res,next)=>{
 try{await db.collection('users').doc(req.uid!).set(req.body,{merge:true});res.json({ok:true})}catch(e){next(e)}
});
app.delete('/api/account',auth,async(req:Authed,res,next)=>{
 try{await db.collection('users').doc(req.uid!).delete();await getAuth().deleteUser(req.uid!);res.json({ok:true})}catch(e){next(e)}
});
app.get('/api/account/export',auth,async(req:Authed,res,next)=>{
 try{res.json((await db.collection('users').doc(req.uid!).get()).data()||{})}catch(e){next(e)}
});

const questionSchema=z.object({
 id:z.string(),
 priority:z.enum(['P0','P1','P2']),
 question:z.string(),
 reason:z.string(),
 category:z.string().optional(),
 options:z.array(z.string()).optional()
});
const roomInputSchema=z.object({
 parsed:z.object({
  request:z.object({
   id:z.string().optional(),
   clientName:z.string(),
   clientEmail:z.string(),
   company:z.string(),
   projectName:z.string(),
   category:z.string(),
   status:z.string(),
   createdAt:z.string(),
   budget:z.string().optional(),
   timeline:z.string().optional(),
   objective:z.string().optional(),
   deliverables:z.array(z.string()).optional(),
   requirements:z.array(z.string()).optional(),
   originalEmail:z.string().optional(),
   missingInformation:z.array(z.string()).optional()
  }),
  extractedData:z.record(z.string()).optional(),
  missingInformation:z.array(z.string()),
  confidence:z.number().optional(),
  questions:z.array(questionSchema)
 })
});

class RoomIdCollision extends Error{}
async function createRoom(room:Record<string,unknown>,key:string){
 for(let attempt=0;attempt<10;attempt++){
  const id=`BR-${randomInt(1000,10000)}`;
  try{
   await db.runTransaction(async transaction=>{
    const roomRef=db.collection('rooms').doc(id);
    const existing=await transaction.get(roomRef);
    if(existing.exists)throw new RoomIdCollision();
    transaction.set(roomRef,{...room,updatedAt:FieldValue.serverTimestamp()});
    transaction.set(db.collection('roomSecrets').doc(id),{key});
   });
   return id;
  }catch(error){
   if(error instanceof RoomIdCollision)continue;
   throw error;
  }
 }
 throw fail('ROOM_CREATE_FAILED','Unable to create a project room.',500);
}

app.post('/api/rooms',auth,async(req:Authed,res,next)=>{
 try{
  const input=roomInputSchema.parse(req.body);
  const parsed=input.parsed;
  const request=parsed.request;
  const extracted=parsed.extractedData||{};
  const key=generateCode();
  const id=await createRoom({
   ownerUid:req.uid,
   clientUids:[],
   status:'draft',
   lastEditedBy:req.uid,
   request:{
    originalEmail:request.originalEmail||'',
    category:request.category||'General',
    clientEmail:request.clientEmail||''
   },
   questions:parsed.questions,
   missingInformation:parsed.missingInformation,
   freelancer:{
    projectName:request.projectName||'Untitled project',
    objective:request.objective||'',
    deliverables:request.deliverables||[],
    requirements:request.requirements||[],
    timeline:request.timeline||'',
    quote:request.budget||'',
    notes:''
   },
   client:{
    name:request.clientName||'',
    company:request.company||'',
    contactEmail:request.clientEmail||'',
    audience:extracted['Target audience']||extracted.Audience||'',
    brandAssets:'',
    references:'',
    approver:'',
    notes:'',
    answers:{}
   },
   changeRequests:[],
   clientNotifications:[],
   ownerDismissed:[],
   clientDismissed:[]
  },key);
  res.status(201).json({id,key});
 }catch(e){next(e)}
});

const accessLimiter=new RateLimiter(5,10*60*1000);
const accessSchema=z.object({id:z.string().regex(/^BR-\d{4}$/),key:z.string().length(6)});
app.post('/api/client/access',auth,async(req:Authed,res,next)=>{
 const ip=req.ip||req.socket.remoteAddress||'unknown';
 const requestedId=typeof req.body?.id==='string'?req.body.id:'invalid';
 try{
  checkAccessLimit(accessLimiter,`${ip}:${requestedId}`);
  const input=accessSchema.parse(req.body);
  const [roomSnap,secretSnap]=await Promise.all([
   db.collection('rooms').doc(input.id).get(),
   db.collection('roomSecrets').doc(input.id).get()
  ]);
  if(!roomSnap.exists||!secretSnap.exists)throw accessDenied(403);
  const secret=secretSnap.data()?.key;
  verifyRoomAccess(input.key,typeof secret==='string'?secret:undefined);
  await db.collection('rooms').doc(input.id).update({
   clientUids:FieldValue.arrayUnion(req.uid),
   updatedAt:FieldValue.serverTimestamp(),
   lastEditedBy:req.uid
  });
  res.json({id:input.id});
 }catch(e){
  if(e instanceof z.ZodError)next(accessDenied(403));
  else next(e);
 }
});

const briefSchema=z.object({title:z.string().min(1),objective:z.string().optional(),deliverables:z.array(z.string()).optional(),timeline:z.string().optional(),status:z.string().optional()});
app.get('/api/briefs',auth,async(req:Authed,res,next)=>{
 try{const snap=await db.collection('briefs').where('ownerUid','==',req.uid).get();res.json(snap.docs.map(d=>({id:d.id,...d.data()})))}catch(e){next(e)}
});
app.post('/api/briefs',auth,async(req:Authed,res,next)=>{
 try{
  const input=briefSchema.parse(req.body);
  const counter=db.collection('counters').doc('briefs');
  let id='BR-0001';
  await db.runTransaction(async tx=>{
   const snap=await tx.get(counter);
   const n=(snap.data()?.next||0)+1;
   tx.set(counter,{next:n});
   id=`BR-${String(n).padStart(4,'0')}`;
  });
  await db.collection('briefs').doc(id).set({...input,ownerUid:req.uid,createdAt:FieldValue.serverTimestamp()});
  res.status(201).json({id});
 }catch(e){next(e)}
});
app.get('/api/briefs/:id',auth,async(req:Authed,res,next)=>{
 try{
  const d=await db.collection('briefs').doc(String(req.params.id)).get();
  if(!d.exists||d.data()?.ownerUid!==req.uid)throw fail('NOT_FOUND','Brief not found.',404);
  res.json({id:d.id,...d.data()});
 }catch(e){next(e)}
});
app.patch('/api/briefs/:id',auth,async(req:Authed,res,next)=>{
 try{const input=briefSchema.partial().parse(req.body);await db.collection('briefs').doc(String(req.params.id)).update(input);res.json({ok:true})}catch(e){next(e)}
});
app.delete('/api/briefs/:id',auth,async(req:Authed,res,next)=>{
 try{await db.collection('briefs').doc(String(req.params.id)).delete();res.json({ok:true})}catch(e){next(e)}
});

app.get('/api/requests',auth,async(req:Authed,res,next)=>{
 try{const snap=await db.collection('requests').where('ownerUid','==',req.uid).get();res.json(snap.docs.map(d=>({id:d.id,...d.data()})))}catch(e){next(e)}
});
app.post('/api/requests',auth,async(req:Authed,res,next)=>{
 try{const input=z.object({content:z.string(),fileName:z.string().optional()}).parse(req.body);const ref=await db.collection('requests').add({...input,ownerUid:req.uid,createdAt:FieldValue.serverTimestamp()});res.status(201).json({id:ref.id})}catch(e){next(e)}
});
app.post('/api/parseEmail',auth,async(req:Authed,res,next)=>{
 try{const input=z.object({content:z.string().min(1),fileName:z.string().optional()}).parse(req.body);res.json({title:'Project brief',objective:'',deliverables:[],missingInfo:['Objective','Deliverables']})}catch(e){next(e)}
});
app.post('/api/clarify/:token',async(req,res,next)=>{
 try{const input=z.object({answer:z.string().min(1)}).parse(req.body);await db.collection('clarifications').add({token:req.params.token,...input,createdAt:FieldValue.serverTimestamp()});res.json({ok:true})}catch(e){next(e)}
});

app.use((err:unknown,_req:Request,res:Response,_next:NextFunction)=>{
 const e=err as Error&{code?:string;status?:number};
 console.error(e);
 if(e instanceof z.ZodError)return res.status(400).json({error:{code:'VALIDATION_ERROR',message:e.errors[0]?.message||'Invalid input.'}});
 res.status(e.status||500).json({error:{code:e.code||'INTERNAL_ERROR',message:e.code==='ACCESS_DENIED'?'Unable to open this room.':e.status===400?e.message:'Something went wrong.'}});
});

export const api=onRequest({cors:true},app);
