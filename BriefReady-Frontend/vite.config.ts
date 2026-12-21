import {fileURLToPath,URL} from 'node:url';
import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from 'tailwindcss';
import autoprefixer from 'autoprefixer';
export default defineConfig({plugins:[react()],resolve:{alias:{'@':fileURLToPath(new URL('./src',import.meta.url))}},server:{fs:{allow:[fileURLToPath(new URL('.',import.meta.url))]},proxy:{'/api':{target:'http://127.0.0.1:5001',changeOrigin:true,rewrite:path=>`/brief-ready-b480f/us-central1/api${path}`}}},css:{postcss:{plugins:[tailwindcss(),autoprefixer()]}}});
