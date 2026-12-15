import { test, expect } from 'playwright/test';

for (const width of [390, 1440, 2844]) {
  test(`Long-caption diagram stays centered with reachable controls at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 960 });
    await page.goto('http://localhost:3000/blog/genai/system-one-models-part1/', { waitUntil: 'domcontentloaded' });
    await page.locator('.architecture-diagram[role="button"]').nth(2).click();
    const dialog = page.locator('.diagram-zoom-dialog');
    const stage = dialog.locator('.diagram-zoom-stage');
    const image = stage.locator('img');
    await expect(dialog).toBeVisible();
    await image.evaluate((img: HTMLImageElement) => img.decode());

    const bounds = await stage.boundingBox();
    const imageBounds = await image.boundingBox();
    expect(Math.abs((imageBounds!.x + imageBounds!.width / 2) - (bounds!.x + bounds!.width / 2))).toBeLessThan(2);
    expect(imageBounds!.x).toBeGreaterThanOrEqual(bounds!.x);
    expect(imageBounds!.x + imageBounds!.width).toBeLessThanOrEqual(bounds!.x + bounds!.width);
    await expect.poll(() => dialog.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    const close = dialog.getByRole('button', { name: 'Close diagram preview' });
    const closeBounds = await close.boundingBox();
    expect(closeBounds!.x + closeBounds!.width).toBeLessThan(width);
    await page.screenshot({ path: `/tmp/system-one-qa/zoom-fixed-${width}-fit.png` });

    await dialog.getByRole('button', { name: 'Zoom in', exact: true }).click();
    await expect(dialog).toContainText('125%');
    await expect.poll(() => stage.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
    await page.screenshot({ path: `/tmp/system-one-qa/zoom-fixed-${width}-125.png` });
    const before = await stage.evaluate((el) => el.scrollLeft);
    await page.mouse.move(bounds!.x + bounds!.width / 2, bounds!.y + bounds!.height / 2);
    await page.mouse.down();
    await page.mouse.move(bounds!.x + bounds!.width / 2 - 60, bounds!.y + bounds!.height / 2, { steps: 5 });
    await page.mouse.up();
    await expect.poll(() => stage.evaluate((el) => el.scrollLeft)).toBeGreaterThan(before);
    await page.screenshot({ path: `/tmp/system-one-qa/zoom-fixed-${width}-panned.png` });

    await dialog.getByRole('button', { name: 'Zoom out', exact: true }).click();
    await expect.poll(() => stage.evaluate((el) => el.scrollLeft)).toBe(0);
    await close.click();
    await expect(dialog).not.toBeVisible();
  });
}
