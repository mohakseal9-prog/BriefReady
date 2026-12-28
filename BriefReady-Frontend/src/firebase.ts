import {initializeApp,type FirebaseApp} from 'firebase/app';
import {connectAuthEmulator,getAuth, type Auth} from 'firebase/auth';
import {connectFirestoreEmulator,getFirestore, type Firestore} from 'firebase/firestore';
import {initializeAppCheck,ReCaptchaEnterpriseProvider} from 'firebase/app-check';
import {connectAuthEmulator,getAuth} from 'firebase/auth';
import {connectFirestoreEmulator,getFirestore} from 'firebase/firestore';

const config={
 apiKey:import.meta.env.VITE_FIREBASE_API_KEY,
 authDomain:import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
 projectId:import.meta.env.VITE_FIREBASE_PROJECT_ID,
 storageBucket:import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
 messagingSenderId:import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
 appId:import.meta.env.VITE_FIREBASE_APP_ID,
 measurementId:import.meta.env.VITE_FIREBASE_MEASUREMENT_ID
};
const enabled=Boolean(config.apiKey&&config.projectId);
export const app:FirebaseApp|null=enabled?initializeApp(config):null;
<<<<<<< HEAD
export const auth=app?getAuth(app):null;
export const db=app?getFirestore(app):null;

if(app&&import.meta.env.VITE_USE_EMULATORS==='true'){
 if(auth)connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});
 if(db)connectFirestoreEmulator(db,'127.0.0.1',8080);
=======
export const auth:Auth|null=enabled?getApp(app!):null;
export const db:Firestore|null=app?getFirestore(app):null;

if(import.meta.env.DEV&&import.meta.env.VITE_USE_FIREBASE_EMULATORS==='true'){
 const host=import.meta.env.VITE_FIREBASE_EMULATOR_HOST||'127.0.0.1';
 if(db)connectFirestoreEmulator(db,host,Number(import.meta.env.VITE_FIRESTORE_EMULATOR_PORT||8080));
 if(auth&&import.meta.env.VITE_USE_FIREBASE_AUTH_EMULATOR!=='false')connectAuthEmulator(auth,`http://${host}:${Number(import.meta.env.VITE_AUTH_EMULATOR_PORT||9099)}`,{disableWarnings:true});
}

function getApp(app: FirebaseApp): Auth {
  return getAuth(app);
>>>>>>> 8a7fbeb46c3b934229bef0fe55fd3850717c9f3e
}

if(app&&import.meta.env.VITE_APPCHECK_SITE_KEY){
 if(import.meta.env.DEV)(globalThis as typeof globalThis&{FIREBASE_APPCHECK_DEBUG_TOKEN?:boolean}).FIREBASE_APPCHECK_DEBUG_TOKEN=true;
 initializeAppCheck(app,{
  provider:new ReCaptchaEnterpriseProvider(import.meta.env.VITE_APPCHECK_SITE_KEY),
  isTokenAutoRefreshEnabled:true
 });
}
