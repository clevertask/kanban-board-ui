import { expect, test } from "./fixtures";

test("Changing drag mode batches handle checks and restores keyboard dragging", async ({
  page,
}) => {
  await page.goto("/");
  const toggle = page.getByRole("checkbox", { name: "Disable item dragging" });
  const handle = page.getByRole("button", { name: "Drag item Write API contract", exact: true });
  await expect(handle).toHaveAttribute("aria-disabled", "false");
  const activators = await page.locator('[aria-roledescription="draggable"]').count();

  // Count the accessibility plugin's reads, independent of machine speed.
  const reads = await toggle.evaluate(async (element) => {
    if (!(element instanceof HTMLElement)) throw new Error("Expected an HTML control");
    const original = Element.prototype.hasAttribute;
    let count = 0;
    Element.prototype.hasAttribute = function (name) {
      if (name === "aria-roledescription") count++;
      return original.call(this, name);
    };
    try {
      element.click();
      await new Promise(requestAnimationFrame);
      await new Promise(requestAnimationFrame);
      return count;
    } finally {
      Element.prototype.hasAttribute = original;
    }
  });

  await expect(handle).toHaveCount(0);
  expect(reads).toBeGreaterThan(0);
  expect(reads).toBeLessThanOrEqual(activators * 2);
  await toggle.click();

  await expect(handle).toHaveAttribute("aria-disabled", "false");
  await expect(handle).toHaveAttribute("aria-describedby", /dnd-kit-description/);
  const live = page.locator('[role="status"][aria-live="polite"]');
  await handle.press("Space");
  await expect(live).toContainText("Picked up draggable item");
  await expect(handle).toHaveAttribute("aria-grabbed", "true");
  await page.keyboard.press("Escape");
  await expect(live).toContainText(/cancel/i);
  await expect(handle).toHaveAttribute("aria-grabbed", "false");
});
