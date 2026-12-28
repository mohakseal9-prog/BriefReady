import express,{NextFunction,Request,Response} from 'express';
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

type Authed=Request&{uid?:string;authorFirstName?:string};
const auth=async(req:Authed,res:Response,next:NextFunction)=>{
  try{
    const token=req.headers.authorization?.replace(/^Bearer /,'');
    if(!token)throw new Error();
    const decoded=await getAuth().verifyIdToken(token);
    req.uid=decoded.uid;
    req.authorFirstName=decoded.name?.trim().split(/\s+/)[0]||decoded.email?.split('@')[0]||'Freelancer';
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
const exploreFreelancerOnly=async(req:Authed,res:Response,next:NextFunction)=>{
  try{
    const account=(await db.collection('users').doc(req.uid!).get()).data();
    const workspace=String(req.headers['x-briefready-workspace']||'');
    if(workspace==='Client'||account?.role!=='Freelancer')throw fail('FORBIDDEN','Explore is available to freelancer accounts only.',403);
    next()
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
    else if(!existing.data()?.role)await accountRef.set({role:input.role||'Freelancer'},{merge:true});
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

const explorePostSchema=z.object({
  title:z.string().trim().min(1).max(120),
  category:z.string().trim().min(1).max(80),
  emailText:z.string().trim().min(1).max(5000),
  confirmed:z.literal(true)
});
const exploreCommentSchema=z.object({text:z.string().trim().min(1).max(500)});
const timestampToIso=(value:unknown)=>{
  if(value&&typeof value==='object'&&'toDate' in value){
    const toDate=(value as {toDate?:()=>Date}).toDate;
    if(typeof toDate==='function')return toDate.call(value).toISOString();
  }
  return typeof value==='string'?value:new Date().toISOString();
};
async function deleteExploreReplies(postId:string,commentId:string){
  const replies=db.collection('explorePosts').doc(postId).collection('comments').doc(commentId).collection('replies');
  while(true){
    const snap=await replies.limit(400).get();
    if(snap.empty)return;
    const batch=db.batch();
    snap.docs.forEach(doc=>batch.delete(doc.ref));
    await batch.commit();
  }
}
async function deleteExploreComments(postId:string){
  const comments=db.collection('explorePosts').doc(postId).collection('comments');
  while(true){
    const snap=await comments.limit(400).get();
    if(snap.empty)return;
    for(const doc of snap.docs)await deleteExploreReplies(postId,doc.id);
    const batch=db.batch();
    snap.docs.forEach(doc=>batch.delete(doc.ref));
    await batch.commit();
  }
}

app.get('/api/explore',auth,exploreFreelancerOnly,async(req:Authed,res,next)=>{
  try{
    const input=z.object({cursor:z.string().optional()}).parse({cursor:typeof req.query.cursor==='string'?req.query.cursor:undefined});
    let query=db.collection('explorePosts').orderBy('createdAt','desc');
    if(input.cursor){
      const cursor=await db.collection('explorePosts').doc(input.cursor).get();
      if(!cursor.exists)throw fail('INVALID_CURSOR','The pagination cursor is invalid.',400);
      query=query.startAfter(cursor);
    }
    const snap=await query.limit(20).get();
    const posts=snap.docs.map(doc=>{
      const data=doc.data();
      return{
        id:doc.id,
        title:String(data.title||''),
        category:String(data.category||''),
        emailText:String(data.emailText||''),
        authorFirstName:String(data.authorFirstName||'Freelancer'),
        createdAt:timestampToIso(data.createdAt),
        commentCount:Number(data.commentCount||0),
        isMine:data.authorUid===req.uid
      };
    });
    res.json({posts,nextCursor:snap.docs.length===20?snap.docs[snap.docs.length-1].id:undefined});
  }catch(e){next(e)}
});
app.post('/api/explore',auth,exploreFreelancerOnly,async(req:Authed,res,next)=>{
  try{
    const input=explorePostSchema.parse(req.body);
    const ref=await db.collection('explorePosts').add({
      title:input.title,
      category:input.category,
      emailText:input.emailText,
      authorUid:req.uid,
      authorFirstName:req.authorFirstName||'Freelancer',
      commentCount:0,
      createdAt:FieldValue.serverTimestamp()
    });
    res.status(201).json({id:ref.id});
  }catch(e){next(e)}
});
app.delete('/api/explore/:id',auth,exploreFreelancerOnly,async(req:Authed,res,next)=>{
  try{
    const postRef=db.collection('explorePosts').doc(String(req.params.id));
    const post=await postRef.get();
    if(!post.exists)throw fail('NOT_FOUND','Explore post not found.',404);
    if(post.data()?.authorUid!==req.uid)throw fail('FORBIDDEN','You can only delete your own post.',403);
    await deleteExploreComments(post.id);
    await postRef.delete();
    res.json({ok:true});
  }catch(e){next(e)}
});
app.get('/api/explore/:id/comments',auth,exploreFreelancerOnly,async(req:Authed,res,next)=>{
  try{
    const postRef=db.collection('explorePosts').doc(String(req.params.id));
    if(!(await postRef.get()).exists)throw fail('NOT_FOUND','Explore post not found.',404);
    const snap=await postRef.collection('comments').orderBy('createdAt','asc').get();
    const comments=await Promise.all(snap.docs.map(async doc=>{
      const data=doc.data();
      const repliesSnap=await doc.ref.collection('replies').orderBy('createdAt','asc').get();
      return{
        id:doc.id,
        text:String(data.text||''),
        authorFirstName:String(data.authorFirstName||'Freelancer'),
        createdAt:timestampToIso(data.createdAt),
        isMine:data.authorUid===req.uid,
        replies:repliesSnap.docs.map(reply=>{
          const replyData=reply.data();
          return{
            id:reply.id,
            text:String(replyData.text||''),
            authorFirstName:String(replyData.authorFirstName||'Freelancer'),
            createdAt:timestampToIso(replyData.createdAt),
            isMine:replyData.authorUid===req.uid
          };
        })
      };
    }));
    res.json({comments});
  }catch(e){next(e)}
});
app.post('/api/explore/:id/comments',auth,exploreFreelancerOnly,async(req:Authed,res,next)=>{
  try{
    const input=exploreCommentSchema.parse(req.body);
    const postRef=db.collection('explorePosts').doc(String(req.params.id));
    const ref=postRef.collection('comments').doc();
    await db.runTransaction(async transaction=>{
      const post=await transaction.get(postRef);
      if(!post.exists)throw fail('NOT_FOUND','Explore post not found.',404);
      transaction.set(ref,{
        text:input.text,
        authorUid:req.uid,
        authorFirstName:req.authorFirstName||'Freelancer',
        createdAt:FieldValue.serverTimestamp()
      });
      transaction.update(postRef,{commentCount:FieldValue.increment(1)});
    });
    res.status(201).json({id:ref.id});
  }catch(e){next(e)}
});
app.delete('/api/explore/:id/comments/:commentId',auth,exploreFreelancerOnly,async(req:Authed,res,next)=>{
  try{
    const postRef=db.collection('explorePosts').doc(String(req.params.id));
    const commentRef=postRef.collection('comments').doc(String(req.params.commentId));
    const comment=await commentRef.get();
    if(!comment.exists)throw fail('NOT_FOUND','Comment not found.',404);
    if(comment.data()?.authorUid!==req.uid)throw fail('FORBIDDEN','You can only delete your own comment.',403);
    await deleteExploreReplies(postRef.id,commentRef.id);
    await db.runTransaction(async transaction=>{
      const post=await transaction.get(postRef);
      const comment=await transaction.get(commentRef);
      if(!post.exists)throw fail('NOT_FOUND','Explore post not found.',404);
      if(!comment.exists)throw fail('NOT_FOUND','Comment not found.',404);
      if(comment.data()?.authorUid!==req.uid)throw fail('FORBIDDEN','You can only delete your own comment.',403);
      transaction.delete(commentRef);
      transaction.update(postRef,{commentCount:FieldValue.increment(-1)});
    });
    res.json({ok:true});
  }catch(e){next(e)}
});
app.post('/api/explore/:id/comments/:commentId/replies',auth,exploreFreelancerOnly,async(req:Authed,res,next)=>{
  try{
    const input=exploreCommentSchema.parse(req.body);
    const postRef=db.collection('explorePosts').doc(String(req.params.id));
    const commentRef=postRef.collection('comments').doc(String(req.params.commentId));
    const replyRef=commentRef.collection('replies').doc();
    await db.runTransaction(async transaction=>{
      const post=await transaction.get(postRef);
      const comment=await transaction.get(commentRef);
      if(!post.exists)throw fail('NOT_FOUND','Explore post not found.',404);
      if(!comment.exists)throw fail('NOT_FOUND','Comment not found.',404);
      transaction.set(replyRef,{
        text:input.text,
        authorUid:req.uid,
        authorFirstName:req.authorFirstName||'Freelancer',
        createdAt:FieldValue.serverTimestamp()
      });
    });
    res.status(201).json({id:replyRef.id});
  }catch(e){next(e)}
});
app.delete('/api/explore/:id/comments/:commentId/replies/:replyId',auth,exploreFreelancerOnly,async(req:Authed,res,next)=>{
  try{
    const postRef=db.collection('explorePosts').doc(String(req.params.id));
    const commentRef=postRef.collection('comments').doc(String(req.params.commentId));
    const replyRef=commentRef.collection('replies').doc(String(req.params.replyId));
    await db.runTransaction(async transaction=>{
      const post=await transaction.get(postRef);
      const comment=await transaction.get(commentRef);
      const reply=await transaction.get(replyRef);
      if(!post.exists)throw fail('NOT_FOUND','Explore post not found.',404);
      if(!comment.exists)throw fail('NOT_FOUND','Comment not found.',404);
      if(!reply.exists)throw fail('NOT_FOUND','Reply not found.',404);
      if(reply.data()?.authorUid!==req.uid)throw fail('FORBIDDEN','You can only delete your own reply.',403);
      transaction.delete(replyRef);
    });
    res.json({ok:true});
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

app.post('/api/parseEmail', auth, freelancerOnly, async (req: Authed, res: Response, next: NextFunction) => {
  try {
    const ip=String(req.headers['x-forwarded-for']||req.ip||'unknown').split(',')[0].trim();
    if(!parseEmailLimiter.check(ip))throw fail('RATE_LIMITED','Too many parsing requests. Try again shortly.',429);
    const input = z.object({content: z.string().trim().min(1).max(20_000), fileName: z.string().max(255).optional()}).parse(req.body);
    const {analysis,projects,projectSources,parserSource}=await parseEmailWithFallback(input.content,input.fileName,readGoogleAiStudioApiKey());
    // Parsing is stateless: it should work even before Firebase Admin is configured.
    const results=(projects?.length?projects:[analysis]).map((project,projectIndex)=>{
      const id=`BR-${randomInt(100_000_000,1_000_000_000)}`;
      const key=generateCode();
      const parsed={
        request:{
          id,clientName:project.clientName,clientEmail:project.clientEmail,company:project.company,
          projectName:project.projectName,category:project.category,status:'Confirmed' as const,
          createdAt:new Date().toISOString(),budget:project.budget||undefined,timeline:project.timeline||undefined,
          objective:project.objective,targetAudience:project.targetAudience||undefined,
          deliverables:project.deliverables,requirements:project.requirements,originalEmail:projectSources?.[projectIndex]||input.content,
          missingInformation:project.missingInformation
        },
        extractedData:project.extractedData,missingInformation:project.missingInformation,
        confidence:project.confidence,parserSource:project.parserSource||parserSource
      };
      const questions=project.questions.map((q,i)=>({
        id:`Q-${i+1}`,priority:q.priority,question:q.question,reason:q.reason,
        category:q.priority==='P0'?'Critical':q.priority==='P1'?'Important':'Nice to have'
      }));
      return{parsed,questions,key,id};
    });
    res.json({...results[0],projects:results});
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
