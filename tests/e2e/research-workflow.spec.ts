import { expect, test } from "@playwright/test";

test("landing page opens the live research dashboard and runs a real simulation", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /spacetime, explored through causal order/i })).toBeVisible();
  await page.getByRole("link", { name: /enter research dashboard/i }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await page.getByRole("button", { name: "Run a sprinkling" }).click();
  await expect(page.getByRole("heading", { name: "Sprinkled events" })).toBeVisible();
  await expect(page.locator(".sidebar-foot")).toContainText("API ONLINE");
  await expect(page.locator(".chart-frame svg.main-svg").first()).toBeVisible({ timeout: 15_000 });
  await expect(page.locator(".metric")).toContainText("Myrheim–Meyer estimate");
});

test("locally generated API results can be imported without fabricating data", async ({ page, request }) => {
  const response = await request.post("http://127.0.0.1:8000/api/v1/simulation", {
    data: { expected_points: 35, seed: 107, duration: 1.2 },
  });
  expect(response.ok()).toBeTruthy();
  const result = await response.json();

  await page.goto("/research-results");
  await page.getByLabel("Choose a CausalSet Lab result JSON file").setInputFiles({
    name: "backend-result.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({
      schema_version: 1,
      generated_by: "causalset-lab-backend",
      ...result,
    })),
  });
  await expect(page.getByText("SCHEMA VALIDATED")).toBeVisible();
  await expect(page.locator(".chart-caption")).toContainText(`${result.points.length} realized events`);
  await expect(page.getByText("Causal relations")).toBeVisible();
});

test("theme toggle works and the mobile dashboard fits the viewport", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/dashboard");
  const before = await page.locator("html").getAttribute("data-theme");
  await page.getByRole("button", { name: /switch to .* mode/i }).click();
  await expect.poll(() => page.locator("html").getAttribute("data-theme")).not.toBe(before);
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth,
  }));
  expect(dimensions.document).toBeLessThanOrEqual(dimensions.viewport);
});

test("scaling workspace runs its bounded backend analysis", async ({ page }) => {
  await page.goto("/scaling-analysis");
  await page.locator("#scaling-sizes").fill("10, 20, 40");
  await page.getByRole("button", { name: "Run experiment" }).click();
  await expect(page.getByRole("heading", { name: "Thickness vs. realized event count" })).toBeVisible();
  await expect(page.locator(".metric")).toContainText("Power-law exponent β");
  await expect(page.locator(".chart-frame")).toBeVisible();
});

test("Monte Carlo results are identified as aggregates, not a missing sprinkling chart", async ({ page }) => {
  await page.goto("/monte-carlo");
  await page.getByRole("button", { name: "Run experiment" }).click();
  await expect(page.getByRole("heading", { name: "Monte Carlo ensemble summary" })).toBeVisible();
  await expect(page.getByText("Ensemble summary only")).toBeVisible();
  await expect(page.getByText("Mean estimated dimension", { exact: true })).toBeVisible();
  await expect(page.getByText("No simulation data")).toHaveCount(0);
});
