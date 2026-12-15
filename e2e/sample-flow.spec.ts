import { expect, test } from "@playwright/test";

/**
 * Core reviewer flow in demo mode (zero env vars):
 * landing -> load sample -> results -> create shareable link -> public report.
 */
test("sample workload to shared report", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /audited line by line/i })).toBeVisible();

  await page
    .getByRole("button", { name: /sample/i })
    .first()
    .click();
  await page.waitForURL("**/results");
  await expect(page.getByText(/saved \/ year|annual saving/i).first()).toBeVisible();
  await expect(page.getByText(/share this receipt/i)).toBeVisible();

  const createButton = page.getByRole("button", {
    name: /create shareable link/i,
  });
  if (await createButton.isVisible().catch(() => false)) {
    await createButton.click();
    await expect(page.getByRole("link", { name: /^\/r\// })).toBeVisible({
      timeout: 15_000,
    });
    const href = await page.getByRole("link", { name: /^\/r\// }).getAttribute("href");
    expect(href).toContain("/r/");
    await page.goto(href!);
    await expect(page.getByText(/run your own audit/i).first()).toBeVisible();
  }
});

test("describe intake reaches review in demo mode", async ({ page }) => {
  await page.goto("/audit");
  const box = page.getByLabel("Describe your LLM workload");
  await box.fill(
    "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets.",
  );
  await page
    .getByRole("button", { name: /extract my workload lines/i })
    .first()
    .click();
  await expect(page.getByRole("button", { name: /confirm and calculate/i })).toBeVisible({
    timeout: 20_000,
  });
});
