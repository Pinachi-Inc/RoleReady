import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));

// Adds Meta's domain-verification <meta> tag when VITE_META_DOMAIN_VERIFICATION
// is set, and leaves index.html untouched otherwise.
const metaDomainVerification = (content) => ({
  name: 'meta-domain-verification',
  transformIndexHtml: () =>
    content
      ? [{ tag: 'meta', attrs: { name: 'facebook-domain-verification', content }, injectTo: 'head' }]
      : [],
});

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  return {
    plugins: [react(), metaDomainVerification((env.VITE_META_DOMAIN_VERIFICATION || '').trim())],
    build: {
      manifest: true,
      rollupOptions: { input: { main: resolve(__dirname, 'index.html'), ats: resolve(__dirname, 'src/ats/main.jsx') } },
    },
    server: {
      port: 5173,
      host: true, // listen on all addresses
      allowedHosts: true, // allow all hosts (e.g., any *.ngrok-free.app)
      proxy: {
        '/api': 'http://localhost:8787'
      }
    }
  };
});


