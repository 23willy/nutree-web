import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
    testDir: "./e2e",
    testMatch: ["**/*.e2e.ts"],
    use: {
        baseURL: "http://localhost:3000/",
    },
    projects: [
        {
            name: "chromium",
            use: {
                ...devices["Desktop Chrome"]
            }
        }
    ],
    webServer: {
        command: "npm run start",
        url: "http://localhost:3000/login",
        reuseExistingServer: !process.env.CI
    }
})