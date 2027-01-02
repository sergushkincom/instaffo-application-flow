import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 390, height: 844 } });

for (const [button, lang] of [["EN, English", "en"], ["DE, Deutsch", "de"]] as const) {
  test(`the job select chevron sits within 1px of the field center (${lang})`, async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: button }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", lang);

    const deltas = await page.locator("select").evaluateAll((fields) =>
      fields.map((field) => {
        const icon = field.parentElement?.querySelector(".job-chevron");
        if (!icon) return 99;
        const center = (box: DOMRect) => box.top + box.height / 2;
        return Math.abs(center(icon.getBoundingClientRect()) - center(field.getBoundingClientRect()));
      }),
    );
    expect(deltas.length).toBeGreaterThan(0);
    expect(Math.max(...deltas)).toBeLessThanOrEqual(1);
  });
}
