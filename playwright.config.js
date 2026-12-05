import { defineConfig } from "@playwright/test";
export default defineConfig({
  testMatch: "**/browser.spec.ts",
  use: {
    baseURL: "http://127.0.0.1:4174/CreatorExchange/",
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
  },
  webServer: {
    command:
      "npm run dev -- --base=/CreatorExchange/ --host 127.0.0.1 --port 4174 --strictPort",
    url: "http://127.0.0.1:4174/CreatorExchange/",
    reuseExistingServer: false,
  },
});
