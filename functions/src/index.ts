import express,{NextFunction,Request,Response} from 'express';
<<<<<<< HEAD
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
=======
import cors from 'cors';import helmet from 'helmet';import {z} from 'zod';
import {randomInt} from 'node:crypto';
import {initializeApp,applicationDefault,cert} from 'firebase-admin/app';
import {getAuth} from 'firebase-admin/auth';
import {getFirestore,FieldValue} from 'firebase-admin/firestore';
import {onRequest} from 'firebase-functions/v2/https';
import {defineSecret} from 'firebase-functions/params';
import {Resend} from 'resend';
import {hashCode,checkCode,generateCode,RateLimiter} from './security.js';
import {parseEmailWithFallback} from './parseEmailService.js';
import {applyClientAnswers} from './applyClientAnswers.js';

const googleAiStudioApiKey=defineSecret('GOOGLE_AI_STUDIO_API_KEY');

function readGoogleAiStudioApiKey():string{
  try{return googleAiStudioApiKey.value()||process.env.GOOGLE_AI_STUDIO_API_KEY||''}
  catch{return process.env.GOOGLE_AI_STUDIO_API_KEY||''}
}

const serviceAccountJson=process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
initializeApp(serviceAccountJson
  ? {credential:cert(JSON.parse(serviceAccountJson)),projectId:process.env.FIREBASE_PROJECT_ID}
  : {credential:applicationDefault(),projectId:process.env.FIREBASE_PROJECT_ID});
const db=getFirestore();
const app=express();
app.use(helmet());
const allowedOrigins=new Set((process.env.ALLOWED_ORIGINS||'http://localhost:5173,http://localhost:5199').split(',').map(origin=>origin.trim()).filter(Boolean));
app.use(cors({origin:(origin,cb)=>cb(null,!origin||allowedOrigins.has(origin))}));
app.use(express.json());
const parseEmailLimiter=new RateLimiter(8,60_000);

type Authed=Request&{uid?:string};
const auth=async(req:Authed,res:Response,next:NextFunction)=>{
  try{
    const token=req.headers.authorization?.replace(/^Bearer /,'');
    if(!token)throw new Error();
    req.uid=(await getAuth().verifyIdToken(token)).uid;
    next()
  }catch{
    res.status(401).json({error:{code:'UNAUTHENTICATED',message:'Authentication required.'}})
  }
};

const fail=(code:string,message:string,status=400)=>Object.assign(new Error(message),{code,status});
const freelancerOnly=async(req:Authed,res:Response,next:NextFunction)=>{
  try{
    const account=(await db.collection('users').doc(req.uid!).get()).data();
    const workspace=String(req.headers['x-briefready-workspace']||'');
    if(workspace==='Client'||(account?.role==='Client'&&workspace!=='Freelancer'))throw fail('FORBIDDEN','Switch to the freelancer workspace to use this feature.',403);
    next();
  }catch(error){next(error)}
};

const schema=z.object({role:z.enum(['Client','Freelancer']).optional()});
app.get('/api/health',(_,res)=>res.json({ok:true}));

app.post('/api/account/bootstrap',auth,async(req:Authed,res,next)=>{
  try{
    const input=schema.parse(req.body);
    const accountRef=db.collection('users').doc(req.uid!);
    const existing=await accountRef.get();
    if(!existing.exists)await accountRef.set({role:input.role||'Freelancer',createdAt:FieldValue.serverTimestamp()});
    res.json({ok:true})
  }catch(e){next(e)}
});
app.get('/api/account',auth,async(req:Authed,res,next)=>{
  try{
    res.json((await db.collection('users').doc(req.uid!).get()).data()||{})
  }catch(e){next(e)}
});
app.patch('/api/account',auth,async(req:Authed,res,next)=>{
  try{
    const {role:_ignoredRole,...profile}=req.body as Record<string,unknown>;
    await db.collection('users').doc(req.uid!).set(profile,{merge:true});
    res.json({ok:true})
  }catch(e){next(e)}
});
app.delete('/api/account',auth,async(req:Authed,res,next)=>{
  try{
    await db.collection('users').doc(req.uid!).delete();
    await getAuth().deleteUser(req.uid!);
    res.json({ok:true})
  }catch(e){next(e)}
});
app.get('/api/account/export',auth,async(req:Authed,res,next)=>{
  try{
    res.json((await db.collection('users').doc(req.uid!).get()).data()||{})
  }catch(e){next(e)}
});

const briefSchema=z.object({title:z.string().min(1),objective:z.string().optional(),deliverables:z.array(z.string()).optional(),timeline:z.string().optional(),status:z.string().optional()});
app.get('/api/briefs',auth,freelancerOnly,async(req:Authed,res,next)=>{
  try{
    const snap=await db.collection('briefs').where('ownerUid','==',req.uid).get();
    res.json(snap.docs.map(d=>({id:d.id,...d.data()})))
  }catch(e){next(e)}
});
app.post('/api/briefs',auth,freelancerOnly,async(req:Authed,res,next)=>{
  try{
    const input=briefSchema.parse(req.body);
    const counter=db.collection('counters').doc('briefs');
    let id='BR-0001';
    await db.runTransaction(async tx=>{
      const snap=await tx.get(counter);
      const n=(snap.data()?.next||0)+1;
      tx.set(counter,{next:n});
      id=`BR-${String(n).padStart(4,'0')}`
    });
    await db.collection('briefs').doc(id).set({...input,ownerUid:req.uid,createdAt:FieldValue.serverTimestamp()});
    res.status(201).json({id})
  }catch(e){next(e)}
});
app.get('/api/briefs/:id',auth,freelancerOnly,async(req:Authed,res,next)=>{
  try{
    const id=String(req.params.id);
    const d=await db.collection('briefs').doc(id).get();
    if(!d.exists||d.data()?.ownerUid!==req.uid)throw fail('NOT_FOUND','Brief not found.',404);
    res.json({id:d.id,...d.data()})
  }catch(e){next(e)}
});
app.patch('/api/briefs/:id',auth,freelancerOnly,async(req:Authed,res,next)=>{
  try{
    const input=briefSchema.partial().parse(req.body);
    await db.collection('briefs').doc(String(req.params.id)).update(input);
    res.json({ok:true})
  }catch(e){next(e)}
});
app.delete('/api/briefs/:id',auth,freelancerOnly,async(req:Authed,res,next)=>{
  try{
    await db.collection('briefs').doc(String(req.params.id)).delete();
    res.json({ok:true})
  }catch(e){next(e)}
});

app.get('/api/requests',auth,freelancerOnly,async(req:Authed,res,next)=>{
  try{
    const snap=await db.collection('requests').where('ownerUid','==',req.uid).get();
    res.json(snap.docs.map(d=>({id:d.id,...d.data()})))
  }catch(e){next(e)}
});
app.post('/api/requests',auth,freelancerOnly,async(req:Authed,res,next)=>{
  try{
    const input=z.object({content:z.string(),fileName:z.string().optional()}).parse(req.body);
    const ref=await db.collection('requests').add({...input,ownerUid:req.uid,createdAt:FieldValue.serverTimestamp()});
    res.status(201).json({id:ref.id})
  }catch(e){next(e)}
});

function sanitizeProjectName(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'project';
}

function freelancerClientProjectPath(uid: string, clientEmail: string, projectName: string): string {
  return `users/${uid}/clients/${encodeURIComponent(clientEmail.toLowerCase())}/projects/${sanitizeProjectName(projectName)}`;
}

async function sendClientRoomNotification(input: {to: string; id: string; key: string; projectName: string; questions: string[]}): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.BRIEFREADY_FROM_EMAIL;
  const baseUrl = process.env.CLIENT_APP_URL || 'http://localhost:5173';
  if (!apiKey || !from || !input.to) return false;
  try {
    const resend = new Resend(apiKey);
    const result = await resend.emails.send({
      from,
      to: input.to,
      subject: `Access your project: ${input.projectName}`,
      text: `Hello,\n\nYou've been invited to review the project "${input.projectName}".\n\nProject access code: ${input.id}\nAccess password: ${input.key}\n\nOpen your client dashboard at ${baseUrl}/client/dashboard\n\nQuestions to answer:\n${input.questions.map(q => `- ${q}`).join('\n')}\n\nIf you were not expecting this, you can ignore it.`
    });
    return !result.error;
  } catch { return false }
}

async function sendFreelancerNotification(input: {to: string; id: string; key: string; projectName: string; changeText: string}): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.BRIEFREADY_FROM_EMAIL;
  const baseUrl = process.env.CLIENT_APP_URL || 'http://localhost:5173';
  if (!apiKey || !from || !input.to) return false;
  try {
    const resend = new Resend(apiKey);
    const result = await resend.emails.send({
      from,
      to: input.to,
      subject: `Update on your project: ${input.projectName}`,
      text: `Hello,\n\nYour client has updated the project "${input.projectName}".\n\n${input.changeText}\n\nOpen your project room at ${baseUrl}/brief/editor/${encodeURIComponent(input.id)}\nRoom ID: ${input.id}\nAccess key: ${input.key}\n\nIf you were not expecting this, you can ignore it.`
    });
    return !result.error;
  } catch { return false }
}

const roomSchema = z.object({
  id: z.string().regex(/^BR-\d{4,9}$/),
  key: z.string().length(6),
  parsed: z.object({
    request: z.object({
      clientName: z.string(),
      clientEmail: z.union([z.string().email(), z.literal('')]).optional(),
      company: z.string(),
      projectName: z.string(),
      category: z.string(),
      objective: z.string(),
      targetAudience: z.string().optional(),
      budget: z.string().optional(),
      timeline: z.string().optional(),
      deliverables: z.array(z.string()).optional(),
      requirements: z.array(z.string()).optional(),
      originalEmail: z.string().optional()
    }),
    extractedData: z.record(z.string()),
    missingInformation: z.array(z.string()),
    confidence: z.number(),
  parserSource: z.enum(['google-ai-studio', 'fallback'])
  }),
  questions: z.array(z.object({
    id: z.string(),
    priority: z.enum(['P0', 'P1', 'P2']),
    question: z.string(),
    reason: z.string(),
    category: z.string().optional(),
    options: z.array(z.string()).optional(),
    askedByFreelancer: z.boolean().optional()
  }))
});

app.post('/api/rooms', auth, freelancerOnly, async (req: Authed, res: Response, next: NextFunction) => {
  try {
    const input = roomSchema.parse(req.body);
    const ref = db.collection('rooms').doc(input.id);
    const previous = await ref.get();
    if (previous.exists && previous.data()?.ownerUid !== req.uid) throw fail('CONFLICT', 'This project ID is already in use.', 409);
    await ref.set({
      ownerUid: req.uid!,
      key: input.key,
      keyHash: hashCode(input.key).toString('hex'),
      briefStatus: 'Draft',
      parsed: input.parsed,
      questions: input.questions,
      answers: {},
      changeRequests: [],
      clientNotifications: [],
      freelancerNotifications: [],
      updatedAt: FieldValue.serverTimestamp()
    });
    // Nested storage: freelancer -> client email -> project -> access code
    const { clientEmail, projectName } = input.parsed.request as { clientEmail: string; projectName: string };
    const nestedPath = clientEmail ? freelancerClientProjectPath(req.uid!, clientEmail, projectName) : null;
    if (nestedPath) await db.doc(`${nestedPath}/accessCodes/${input.key}`).set({
      id: input.key,
      roomId: input.id,
      keyHash: hashCode(input.key).toString('hex'),
      ownerUid: req.uid!,
      clientEmail,
      projectName,
      createdAt: FieldValue.serverTimestamp(),
      status: 'active'
    });
    const missing = input.questions.length > 0;
    const clientNotified = missing && input.parsed.request.clientEmail ? await sendClientRoomNotification({
      to: input.parsed.request.clientEmail,
      id: input.id,
      key: input.key,
      projectName: input.parsed.request.projectName,
      questions: input.questions.map(item => item.question)
    }) : false;
    res.status(201).json({ ok: true, id: input.id, clientNotified });
  } catch (e) { next(e) }
});

app.patch('/api/rooms/:id', auth, freelancerOnly, async (req: Authed, res: Response, next: NextFunction) => {
  try {
    const input = z.object({
      clientName: z.string().optional(), company: z.string().optional(), projectName: z.string().min(1).optional(),
      objective: z.string().optional(), targetAudience: z.string().optional(), category: z.string().optional(), timeline: z.string().optional(), budget: z.string().optional(),
      deliverables: z.array(z.string()).optional(), requirements: z.array(z.string()).optional(),
      briefStatus: z.enum(['Draft','In progress','Review','Complete']).optional()
    }).parse(req.body);
    const roomRef = db.collection('rooms').doc(String(req.params.id));
    const snapshot = await roomRef.get();
    if (!snapshot.exists) throw fail('NOT_FOUND', 'Project room not found.', 404);
    const current = snapshot.data()!;
    if (current.ownerUid !== req.uid) throw fail('FORBIDDEN', 'Not the room owner.', 403);
    const {briefStatus,...requestUpdates}=input;
    const update:Record<string,unknown>={updatedAt:FieldValue.serverTimestamp()};
    if(Object.keys(requestUpdates).length)update.parsed={...current.parsed,request:{...current.parsed.request,...requestUpdates}};
    if(briefStatus)update.briefStatus=briefStatus;
    await roomRef.update(update);
    res.json({ok: true});
  } catch (e) { next(e) }
});

app.delete('/api/rooms/:id', auth, freelancerOnly, async (req: Authed, res: Response, next: NextFunction) => {
  try {
    const roomRef=db.collection('rooms').doc(String(req.params.id));
    const snapshot=await roomRef.get();
    if(!snapshot.exists){res.json({ok:true});return}
    const room=snapshot.data()!;
    if(room.ownerUid!==req.uid)throw fail('FORBIDDEN','Not the room owner.',403);
    const clientEmail=String(room.parsed?.request?.clientEmail||'');
    const projectName=String(room.parsed?.request?.projectName||'');
    const key=String(room.key||'');
    await roomRef.delete();
    if(clientEmail&&projectName&&key){
      const accessPath=freelancerClientProjectPath(req.uid!,clientEmail,projectName);
      await db.doc(`${accessPath}/accessCodes/${key}`).delete();
    }
    res.json({ok:true});
  }catch(e){next(e)}
});

app.post('/api/rooms/:id/notify-freelancer', auth, freelancerOnly, async (req: Authed, res: Response, next: NextFunction) => {
  try {
    const roomRef = db.collection('rooms').doc(String(req.params.id));
    const roomSnap = await roomRef.get();
    if (!roomSnap.exists) throw fail('NOT_FOUND', 'Project room not found.', 404);
    const data = roomSnap.data()!;
    const input = z.object({
      changeText: z.string().min(1),
      freelancerEmail: z.string().email()
    }).parse(req.body);
    if (data.ownerUid !== req.uid) throw fail('FORBIDDEN', 'Not the room owner.', 403);
    const notified = await sendFreelancerNotification({
      to: input.freelancerEmail,
      id: String(req.params.id),
      key: '', // key not stored in plaintext; if needed, fetch from nested doc
      projectName: data.parsed.request.projectName,
      changeText: input.changeText
    });
    // Add freelancer notification locally in nested path (best effort)
    const { clientEmail, projectName } = data.parsed.request as { clientEmail?: string; projectName: string };
    const nestedPath = clientEmail ? freelancerClientProjectPath(req.uid!, clientEmail, projectName) : null;
    if (nestedPath) await db.doc(`${nestedPath}/accessCodes/${String(req.params.id)}`).update({
      freelancerNotifications: FieldValue.arrayUnion({
        id: `NOTICE-${Date.now()}`,
        text: input.changeText,
        createdAt: FieldValue.serverTimestamp()
      })
    }).catch(() => {});
    res.json({ ok: true, freelancerNotified: notified });
  } catch (e) { next(e) }
});

app.post('/api/rooms/:id/notify-client', auth, freelancerOnly, async (req: Authed, res: Response, next: NextFunction) => {
  try {
    const input=z.object({message:z.string().trim().min(2).max(2000)}).parse(req.body);
    const roomRef=db.collection('rooms').doc(String(req.params.id));
    const snapshot=await roomRef.get();
    if(!snapshot.exists)throw fail('NOT_FOUND','Project room not found.',404);
    const room=snapshot.data()!;
    if(room.ownerUid!==req.uid)throw fail('FORBIDDEN','Not the room owner.',403);
    const message={id:`MESSAGE-${Date.now()}`,text:input.message,createdAt:new Date().toISOString()};
    await roomRef.update({clientNotifications:FieldValue.arrayUnion(message),updatedAt:FieldValue.serverTimestamp()});
    res.json({ok:true,message});
  }catch(e){next(e)}
});

app.post('/api/rooms/:id/questions', auth, freelancerOnly, async (req: Authed, res: Response, next: NextFunction) => {
  try {
    const input=z.object({question:z.string().trim().min(5).max(500)}).parse(req.body);
    const roomRef=db.collection('rooms').doc(String(req.params.id));
    const snapshot=await roomRef.get();
    if(!snapshot.exists)throw fail('NOT_FOUND','Project room not found.',404);
    const room=snapshot.data()!;
    if(room.ownerUid!==req.uid)throw fail('FORBIDDEN','Not the room owner.',403);
    const duplicate=(room.questions||[]).some((item:{question?:string})=>item.question?.trim().toLowerCase()===input.question.toLowerCase());
    if(duplicate)throw fail('CONFLICT','That question is already in the client brief.',409);
    const question={id:`FQ-${Date.now()}`,priority:'P0' as const,question:input.question,reason:'Your freelancer needs this detail to continue the project.',category:'Freelancer follow-up',askedByFreelancer:true};
    const notification={id:`MESSAGE-${Date.now()}`,text:`Your freelancer has a new question: ${input.question}`,createdAt:new Date().toISOString()};
    await roomRef.update({questions:FieldValue.arrayUnion(question),clientNotifications:FieldValue.arrayUnion(notification),updatedAt:FieldValue.serverTimestamp()});
    res.json({ok:true,question,notification});
  }catch(e){next(e)}
});

app.post('/api/parseEmail', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const ip=String(req.headers['x-forwarded-for']||req.ip||'unknown').split(',')[0].trim();
    if(!parseEmailLimiter.check(ip))throw fail('RATE_LIMITED','Too many parsing requests. Try again shortly.',429);
    const input = z.object({content: z.string().trim().min(1).max(20_000), fileName: z.string().max(255).optional()}).parse(req.body);
    const {analysis,parserSource}=await parseEmailWithFallback(input.content,input.fileName,readGoogleAiStudioApiKey());
    // Parsing is stateless: it should work even before Firebase Admin is configured.
    const id=`BR-${randomInt(100_000_000,1_000_000_000)}`;
    const key = generateCode();

    const parsed = {
      request: {
        id,
        clientName: analysis.clientName,
        clientEmail: analysis.clientEmail,
        company: analysis.company,
        projectName: analysis.projectName,
        category: analysis.category,
        status: 'Confirmed' as const,
        createdAt: new Date().toISOString(),
        budget: analysis.budget || undefined,
        timeline: analysis.timeline || undefined,
        objective: analysis.objective,
        targetAudience: analysis.targetAudience || undefined,
        deliverables: analysis.deliverables,
        requirements: analysis.requirements,
        originalEmail: input.content,
        missingInformation: analysis.missingInformation
      },
      extractedData: analysis.extractedData,
      missingInformation: analysis.missingInformation,
      confidence: analysis.confidence,
      parserSource
    };

    const questions = analysis.questions.map((q, i) => ({
      id: `Q-${i+1}`,
      priority: q.priority,
      question: q.question,
      reason: q.reason,
      category: q.priority === 'P0' ? 'Critical' : q.priority === 'P1' ? 'Important' : 'Nice to have'
    }));

    res.json({ parsed, questions, key, id });
  } catch (e) { next(e) }
});

const accessSchema = z.object({briefId: z.string().regex(/^BR-\d{4,9}$/), code: z.string().length(6)});
const allowClientAttempt = new RateLimiter(5, 60_000).check.bind(new RateLimiter(5, 60_000));

app.post('/api/client/access', async (req, res, next) => {
  try {
    const ip = req.ip || 'unknown';
    if (!allowClientAttempt(ip)) throw fail('RATE_LIMITED', 'Too many access attempts. Try again shortly.', 429);
    const input = accessSchema.parse(req.body);
    const snapshot = await db.collection('rooms').doc(input.briefId).get();
    if (!snapshot.exists) throw fail('ACCESS_DENIED', 'The project ID or access key is incorrect.', 403);
    const data = snapshot.data()!;
    const savedHash = Buffer.from(String(data.keyHash || ''), 'hex');
    if (savedHash.length !== 32 || !checkCode(input.code, savedHash)) throw fail('ACCESS_DENIED', 'The project ID or access key is incorrect.', 403);
    res.json({
      room: {
        id: input.briefId,
        key: input.code,
        ownerUid: String(data.ownerUid || ''),
        parsed: data.parsed,
        questions: data.questions || [],
        answers: data.answers || {},
        changeRequests: data.changeRequests || [],
        clientNotifications: data.clientNotifications || [],
        freelancerNotifications: data.freelancerNotifications || [],
        updatedAt: data.updatedAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
        remoteSaved: true,
        clientEmail: data.parsed?.request?.clientEmail,
        projectName: data.parsed?.request?.projectName
      }
    });
  } catch (e) { next(e) }
});

app.post('/api/client/rooms/:id/answers', async (req, res, next) => {
  try {
    const input = z.object({key: z.string().length(6), answers: z.record(z.string().min(1))}).parse(req.body);
    const roomRef = db.collection('rooms').doc(String(req.params.id));
    const roomSnap = await roomRef.get();
    if (!roomSnap.exists) throw fail('ACCESS_DENIED', 'The project ID or access key is incorrect.', 403);
    const room = roomSnap.data()!;
    const savedHash = Buffer.from(String(room.keyHash || ''), 'hex');
    if (savedHash.length !== 32 || !checkCode(input.key, savedHash)) throw fail('ACCESS_DENIED', 'The project ID or access key is incorrect.', 403);
    const updated=applyClientAnswers(room.parsed,room.questions||[],input.answers);
    const notification = {
      id: `NOTICE-${Date.now()}`,
      text: `Your client sent missing project details${updated.updatedFields.length?`: ${updated.updatedFields.join(', ')}`:''}.`,
      createdAt: new Date().toISOString()
    };
    await roomRef.update({
      answers: input.answers,
      parsed: updated.parsed,
      freelancerNotifications: FieldValue.arrayUnion(notification),
      clientSubmittedAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp()
    });
    res.json({ok: true, message: 'Your answers were sent to your freelancer.', updatedFields: updated.updatedFields});
  } catch (e) { next(e) }
});

app.post('/api/client/rooms/:id/changes', async (req, res, next) => {
  try {
    const input = z.object({key: z.string().length(6), text: z.string().trim().min(3).max(2000)}).parse(req.body);
    const roomRef = db.collection('rooms').doc(String(req.params.id));
    const roomSnap = await roomRef.get();
    if (!roomSnap.exists) throw fail('ACCESS_DENIED', 'The project ID or access key is incorrect.', 403);
    const room = roomSnap.data()!;
    const savedHash = Buffer.from(String(room.keyHash || ''), 'hex');
    if (savedHash.length !== 32 || !checkCode(input.key, savedHash)) throw fail('ACCESS_DENIED', 'The project ID or access key is incorrect.', 403);
    const request = {id: `REQ-${Date.now()}`, text: input.text, createdAt: new Date().toISOString()};
    const notification = {id: `NOTICE-${Date.now()}`, text: `Client requested a change: ${input.text}`, createdAt: request.createdAt};
    await roomRef.update({
      freelancerNotifications: FieldValue.arrayUnion(notification),
      updatedAt: FieldValue.serverTimestamp()
    });
    res.json({ok: true, message: 'Your change request was sent to your freelancer.'});
  } catch (e) { next(e) }
});

app.post('/api/clarify/:token', auth, freelancerOnly, async (req:Authed, res, next) => {
  try {
    const input = z.object({answer: z.string().min(1)}).parse(req.body);
    await db.collection('clarifications').add({token: req.params.token, ...input, createdAt: FieldValue.serverTimestamp()});
    res.json({ok: true})
  } catch (e) { next(e) }
});

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  const e = err as Error & {code?: string; status?: number};
  console.error(e);
  if (e instanceof z.ZodError) return res.status(400).json({error: {code: 'VALIDATION_ERROR', message: e.errors[0]?.message || 'Invalid input.'}});
  res.status(e.status || 500).json({error: {code: e.code || 'INTERNAL_ERROR', message: e.status === 400 ? e.message : 'Something went wrong.'}})
});

export {app as expressApp};
export const api = onRequest({region:'us-central1',secrets:[googleAiStudioApiKey]}, app);
>>>>>>> 8a7fbeb46c3b934229bef0fe55fd3850717c9f3e
