import { expect, test } from "@playwright/test";

test("a signed-out visitor on a protected page lands on the login page, with the page as next", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login\?next=%2Fdashboard$/);
});

test("the login page shows the password field", async ({ page }) => {
    await page.goto("/login");
    await expect(page.locator('input[type="password"]')).toBeVisible();
});

test("the privacy page loads in english", async ({ page }) => {
    await page.goto("/privacy");
    await expect(page.getByRole("heading", { level: 1, name: "Privacy Policy" })).toBeVisible();
});

test.describe("with a german browser", () => {
    test.use({ locale: "de-DE" });

    test("the privacy page loads in german", async ({ page }) => {
        await page.goto("/privacy");
        await expect(page.locator("html")).toHaveAttribute("lang", "de");
        await expect(page.getByRole("heading", { level: 1, name: "Datenschutzerklärung" })).toBeVisible();
    });
});

test("the board api rejects requests without a session", async ({ request }) => {
    const response = await request.get("/api/board/invites");
    expect(response.status()).toBe(401);
});
