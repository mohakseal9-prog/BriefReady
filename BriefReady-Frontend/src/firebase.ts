import {initializeApp,type FirebaseApp} from 'firebase/app';
import {initializeAppCheck,ReCaptchaEnterpriseProvider} from 'firebase/app-check';
import {connectAuthEmulator,getAuth} from 'firebase/auth';
import {connectFirestoreEmulator,getFirestore} from 'firebase/firestore';

const config={
 apiKey:import.meta.env.VITE_FIREBASE_API_KEY,
 authDomain:import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
 projectId:import.meta.env.VITE_FIREBASE_PROJECT_ID
};
const enabled=Boolean(config.apiKey&&config.projectId);
export const app:FirebaseApp|null=enabled?initializeApp(config):null;
export const auth=app?getAuth(app):null;
export const db=app?getFirestore(app):null;

if(app&&import.meta.env.VITE_USE_EMULATORS==='true'){
 if(auth)connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});
 if(db)connectFirestoreEmulator(db,'127.0.0.1',8080);
}

if(app&&import.meta.env.VITE_APPCHECK_SITE_KEY){
 if(import.meta.env.DEV)(globalThis as typeof globalThis&{FIREBASE_APPCHECK_DEBUG_TOKEN?:boolean}).FIREBASE_APPCHECK_DEBUG_TOKEN=true;
 initializeAppCheck(app,{
  provider:new ReCaptchaEnterpriseProvider(import.meta.env.VITE_APPCHECK_SITE_KEY),
  isTokenAutoRefreshEnabled:true
 });
}
