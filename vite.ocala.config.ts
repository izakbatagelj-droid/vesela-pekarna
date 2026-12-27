import basicSsl from '@vitejs/plugin-basic-ssl';
import { defineConfig } from 'vite';

/** `npm run ocala`: že zgrajeno igro postreže v domačem omrežju prek HTTPS, ker WebXR deluje samo na varni povezavi. */
export default defineConfig({ base: '/vesela-pekarna/', plugins: [basicSsl()], preview: { host: '0.0.0.0', port: 8443, strictPort: true } });
