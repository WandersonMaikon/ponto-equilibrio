import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

// Nada sai do aparelho (ADR-0002): a política só deixa a página falar com ela mesma.
// Só no build, porque o modo dev do Vite injeta script inline.
const CSP =
  "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; " +
  "font-src 'self'; connect-src 'self'; manifest-src 'self'; worker-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'";

const csp = {
  name: 'ponto-equilibrio-csp',
  apply: 'build',
  transformIndexHtml: (html) =>
    html.replace('<meta charset="utf-8" />', `<meta charset="utf-8" />\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />`),
};

export default defineConfig({
  // Caminhos relativos + rotas com # : funciona no GitHub Pages em qualquer subpasta.
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    csp,
    VitePWA({
      registerType: 'prompt', // a pessoa decide quando atualizar (BL-14)
      injectRegister: false,
      includeAssets: ['icons/favicon-32.png', 'icons/apple-touch-icon.png', 'icons/icon.svg'],
      manifest: {
        name: 'Ponto Equilíbrio · Precificação Artesanal',
        short_name: 'Ponto Equilíbrio',
        description: 'Calcule o preço certo de cada produto que você faz: custos, seu tempo e lucro real. Funciona offline.',
        lang: 'pt-BR',
        start_url: './',
        scope: './',
        id: './',
        display: 'standalone',
        background_color: '#fafafa',
        theme_color: '#ffffff',
        categories: ['business', 'finance', 'productivity'],
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2,png,svg}'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  server: { port: 3000 },
  build: { target: 'es2022' },
});
