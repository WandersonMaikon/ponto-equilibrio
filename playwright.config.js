// Testes de interface (ADR-0004). Rodam contra o build de produção, igual ao que vai para o ar.
import { defineConfig, devices } from '@playwright/test';

const PORT = 4174; // 4173 costuma estar ocupada por outro projeto local
const CI = Boolean(process.env.CI);

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: CI,
  retries: CI ? 1 : 0,
  reporter: CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}/`,
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    // Sem service worker por padrão: cada teste começa limpo. O teste offline libera.
    serviceWorkers: 'block',
    trace: 'retain-on-failure',
    // Local: o Chrome instalado. CI: o Chromium que o workflow instala.
    ...(CI ? {} : { channel: 'chrome' }),
  },
  projects: [
    {
      name: 'computador',
      testMatch: /painel\.spec\.js/,
      use: { viewport: { width: 1280, height: 800 } },
    },
    {
      name: 'celular',
      testMatch: /celular\.spec\.js/,
      use: {
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 3,
        isMobile: true,
        hasTouch: true,
        userAgent: devices['Pixel 7'].userAgent,
      },
    },
  ],
  webServer: {
    command: `npm run build && npx vite preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}/`,
    reuseExistingServer: !CI,
    timeout: 120_000,
  },
});
