import { defineConfig, devices } from '@playwright/test';

// testes de ponta a ponta: o site de verdade falando com a api de verdade (ver e2e/README.md)
export default defineConfig({
  testDir: './e2e',
  // um teste por vez: todos usam o mesmo banco, o mesmo carrinho e os mesmos limites por IP da api
  workers: 1,
  fullyParallel: false,
  forbidOnly: !!process.env['CI'],
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'e2e-report' }]],
  outputDir: 'e2e-results',
  globalSetup: './e2e/support/global-setup.ts',
  use: {
    baseURL: 'http://localhost:4200',
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'setup', testMatch: /.*\.setup\.ts/, teardown: 'cleanup' },
    { name: 'cleanup', testMatch: /.*\.teardown\.ts/ },
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
      dependencies: ['setup'],
    },
    // os fluxos de quem compra também na tela de celular (menu recolhido, uma coluna);
    // o painel administrativo é usado no computador e fica só no desktop
    {
      name: 'mobile',
      use: { ...devices['Pixel 7'] },
      testMatch: /(visitor|client|account|after-sales)\.spec\.ts/,
      dependencies: ['setup'],
    },
  ],
  // sobe o site sozinho se ele ainda não estiver no ar; a api precisa estar rodando antes
  webServer: {
    command: 'npm start',
    url: 'http://localhost:4200',
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
