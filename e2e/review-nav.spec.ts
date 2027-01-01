import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 1280, height: 900 } });

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("instaffo-lang", "en");
    localStorage.setItem(
      "instaffo-draft",
      JSON.stringify({
        "job-long": {
          answers: { salary_expectation: 95000, notice_period: "3_months", german_level: "B1" },
          phase: { type: "review" },
        },
        "job-bad": {
          answers: { salary_expectation: 90000 },
          phase: { type: "review" },
        },
      }),
    );
  });
});

for (const jobId of ["job-long", "job-bad"]) {
  test(`a blocked review opens the salary step and focuses the field (${jobId})`, async ({ page }) => {
    await page.goto("/");
    await page.locator("#job").selectOption(jobId);
    const scroller = page.locator(".device-scroll .main");
    const change = page.locator("[data-action='change-salary']");
    await expect(change).toBeVisible();
    await scroller.evaluate((node) => (node.scrollTop = 240));
    await change.click();

    const field = page.locator("#salary_expectation");
    await expect(field).toBeFocused();
    const fieldBox = (await field.boundingBox())!;
    const view = (await scroller.boundingBox())!;
    expect(fieldBox.y).toBeGreaterThanOrEqual(view.y - 1);
    expect(fieldBox.y + fieldBox.height).toBeLessThanOrEqual(view.y + view.height + 1);

    await scroller.evaluate((node) => (node.scrollTop = 180));
    await page.locator("button.btn-ghost").first().click();
    await expect(page.locator("#step-heading")).toBeFocused();
    expect(await scroller.evaluate((node) => node.scrollTop)).toBe(0);
  });
}
