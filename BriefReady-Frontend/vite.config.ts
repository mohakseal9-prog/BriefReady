import {fileURLToPath,URL} from 'node:url';
import {defineConfig,loadEnv} from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from 'tailwindcss';
import autoprefixer from 'autoprefixer';
export default defineConfig(({mode})=>{const env=loadEnv(mode,process.cwd(),'');const projectId=env.VITE_FIREBASE_PROJECT_ID;const functionsPort=env.VITE_FUNCTIONS_EMULATOR_PORT||'5001';return{plugins:[react()],resolve:{alias:{'@':fileURLToPath(new URL('./src',import.meta.url))}},server:{fs:{allow:[fileURLToPath(new URL('.',import.meta.url)), '/tmp/briefready-frontend']},proxy:{'/api':{target:`http://127.0.0.1:${functionsPort}`,changeOrigin:true,rewrite:path=>projectId?`/${projectId}/us-central1/api${path}`:path}}},css:{postcss:{plugins:[tailwindcss(),autoprefixer()]}}}});
