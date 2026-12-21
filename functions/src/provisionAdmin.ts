import {randomBytes} from 'node:crypto';
import {existsSync,readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {applicationDefault,initializeApp} from 'firebase-admin/app';
import {getAuth} from 'firebase-admin/auth';
import {FieldValue,getFirestore} from 'firebase-admin/firestore';

function loadLocalEnvironment(){
 const path=resolve(process.cwd(),'.env');
 if(!existsSync(path))return;
 for(const line of readFileSync(path,'utf8').split(/\r?\n/)){
  const match=line.match(/^([A-Z_][A-Z0-9_]*)=(.*)$/);
  if(match&&!process.env[match[1]])process.env[match[1]]=match[2].replace(/^(['"])(.*)\1$/,'$2');
 }
}

async function provisionAdmin(){
 loadLocalEnvironment();
 const email=(process.env.BRIEFREADY_ADMIN_EMAIL??'admin@briefready.app').trim().toLowerCase();
 const projectId=process.env.BRIEFREADY_FIREBASE_PROJECT_ID;
 if(!projectId)throw new Error('Set BRIEFREADY_FIREBASE_PROJECT_ID in functions/.env.');
 initializeApp({credential:applicationDefault(),projectId});
 const auth=getAuth();const db=getFirestore();let user;let temporaryPassword:string|undefined;
 try{user=await auth.getUserByEmail(email)}catch(error){
  if((error as {code?:string}).code!=='auth/user-not-found')throw error;
  temporaryPassword=randomBytes(24).toString('base64url');
  user=await auth.createUser({email,password:temporaryPassword,displayName:'BriefReady Admin'});
 }
 await auth.setCustomUserClaims(user.uid,{...user.customClaims,admin:true});
 await db.collection('users').doc(user.uid).set({email,role:'Admin',admin:true,updatedAt:FieldValue.serverTimestamp(),...(temporaryPassword?{createdAt:FieldValue.serverTimestamp()}: {})},{merge:true});
 console.log(`Admin login ID: ${email}`);
 console.log(`Firebase UID: ${user.uid}`);
 if(temporaryPassword)console.log(`Temporary password (shown once): ${temporaryPassword}`);
 else console.log('Account already existed; its password was left unchanged.');
 console.log('Admin custom claim and Firestore role are set.');
}

provisionAdmin().catch(error=>{console.error(error instanceof Error?error.message:'Admin provisioning failed.');process.exitCode=1});
