import { defineConfig, devices } from "@playwright/test";
import { webhookSecret } from "./e2e/support/webhook";
try {
  process.loadEnvFile(".env.local");
} catch {
  /* CI supplies the environment. */
}
const port = Number(process.env.PORT ?? 3100);
export default defineConfig({
  testDir: "./e2e",
  testMatch: "productos-accesibilidad.spec.ts",
  workers: 1,
  use: {
    baseURL: `http://localhost:${port}`,
    locale: "es-MX",
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "movil-320",
      use: { ...devices["Pixel 7"], viewport: { width: 320, height: 800 } },
    },
    {
      name: "tablet-768",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 768, height: 1024 },
      },
    },
    {
      name: "tablet-1024",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1024, height: 768 },
      },
    },
    {
      name: "movil",
      use: { ...devices["Pixel 7"], viewport: { width: 390, height: 844 } },
    },
    {
      name: "escritorio",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1440, height: 900 },
      },
    },
  ],
  webServer: {
    command: `npm run start -- --port ${port}`,
    url: `http://localhost:${port}`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
    env: { ...process.env, PEY_WEBHOOK_SECRET: webhookSecret() },
  },
});
