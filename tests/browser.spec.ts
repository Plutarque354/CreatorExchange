import { test, expect } from "@playwright/test";
for (const width of [1440, 320])
  test("trading and navigation at " + width, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("./");
    await expect(
      page.getByRole("heading", { name: "Creator market" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Watch Echo Vale" }).click();
    await page.getByRole("link", { name: "Watchlist", exact: true }).click();
    await page.getByRole("link", { name: /Echo Vale/ }).click();
    await page.reload();
    await expect(
      page.getByText("Simulation", { exact: false }).first(),
    ).toBeVisible();
    for (const r of ["1D", "1W", "1M", "3M", "1Y", "ALL"])
      await page.getByRole("button", { name: r, exact: true }).click();
    await page.getByLabel("Chart mode").selectOption("Candles");
    await expect(
      page.getByRole("img", { name: /Candles chart/ }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Instagram", exact: true }),
    ).toBeDisabled();
    await page.getByRole("button", { name: "Review buy order" }).click();
    await page.getByRole("button", { name: "Confirm simulated order" }).click();
    await expect(page.getByRole("status")).toContainText("1 filled");
    await page.reload();
    await page.getByRole("button", { name: "Sell", exact: true }).click();
    await page.getByRole("button", { name: "Review sell order" }).click();
    await page.getByRole("button", { name: "Confirm simulated order" }).click();
    await expect(page.getByRole("status")).toContainText("1 filled");
    await page.getByRole("button", { name: "Buy", exact: true }).click();
    await page.getByLabel("Order type").selectOption("limit");
    await page.getByLabel("Limit price").fill("0.05");
    await page.getByRole("button", { name: "Review buy order" }).click();
    await page.getByRole("button", { name: "Confirm simulated order" }).click();
    await expect(page.getByRole("status")).toContainText("resting");
    await page.getByRole("button", { name: "Pause discovery" }).click();
    await expect(
      page.getByRole("button", { name: "Play discovery" }),
    ).toBeVisible();
    await page.locator(".reelcard").first().click();
    await expect(page).toHaveURL(/TAPE$/);
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
      .toBe(width);
    await page.getByRole("link", { name: "Portfolio", exact: true }).click();
    await page.getByRole("button", { name: "Cancel order" }).click();
    await expect(page.getByText("No resting limit orders.")).toBeVisible();
    await page
      .getByRole("link", { name: "Creator studio", exact: true })
      .click();
    await page.getByLabel("Fictional issuer").fill("Mock Studio");
    await page.getByRole("button", { name: "Save local draft" }).click();
    await expect(page.getByRole("alert")).toContainText("Saved locally");
    await page.reload();
    await expect(page.getByLabel("Fictional issuer")).toHaveValue(
      "Mock Studio",
    );
    expect(errors).toEqual([]);
  });
