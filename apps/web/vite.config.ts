import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

/** Also in vercel.json. The only other address is ntfy.sh, for warnings that the owner asked for. */
const headers = {
  'Content-Security-Policy':
    "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self' https://ntfy.sh; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
  'Permissions-Policy': 'camera=(self), microphone=(), geolocation=()',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
};

export default defineConfig({
  plugins: [react()],
  build: { assetsInlineLimit: 0 },
  preview: { headers },
});
