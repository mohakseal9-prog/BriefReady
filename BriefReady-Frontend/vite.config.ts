import {fileURLToPath,URL} from 'node:url';
import {defineConfig,loadEnv} from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from 'tailwindcss';
import autoprefixer from 'autoprefixer';
export default defineConfig(({mode})=>{const env=loadEnv(mode,process.cwd(),'');const projectId=env.VITE_FIREBASE_PROJECT_ID;const functionsPort=env.VITE_FUNCTIONS_EMULATOR_PORT||'5001';const forwardedHosts=(env.VITE_DEV_ALLOWED_HOSTS||'.app.github.dev,.gitpod.io,.devtunnels.ms').split(',').map(host=>host.trim()).filter(Boolean);return{plugins:[react()],resolve:{alias:{'@':fileURLToPath(new URL('./src',import.meta.url))}},server:{host:'0.0.0.0',allowedHosts:forwardedHosts,fs:{allow:[fileURLToPath(new URL('.',import.meta.url)), '/tmp/briefready-frontend']},proxy:{'/api':{target:`http://127.0.0.1:${functionsPort}`,changeOrigin:true,rewrite:path=>projectId?`/${projectId}/us-central1/api${path}`:path}}},css:{postcss:{plugins:[tailwindcss(),autoprefixer()]}}}});
