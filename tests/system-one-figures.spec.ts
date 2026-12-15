import { test, expect } from 'playwright/test';

for (const width of [390, 1440]) {
  for (const part of [1, 2]) {
    test(`System One part ${part}: figures fit at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`http://localhost:3000/blog/genai/system-one-models-part${part}`, { waitUntil: 'domcontentloaded' });

      const figures = page.locator('.architecture-diagram');
      await expect(figures).toHaveCount(part === 1 ? 7 : 6);
      for (let i = 0; i < await figures.count(); i++) {
        const figure = figures.nth(i);
        await figure.scrollIntoViewIfNeeded();
        const img = figure.locator('img');
        await expect(img).toHaveAttribute('src', new RegExp(`/system-one-models-part${part}/f${i + 1}-.*\\.svg$`));
        await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true);
        await expect(figure.locator('figcaption')).not.toBeEmpty();
        const bounds = await img.boundingBox();
        expect(bounds!.x).toBeGreaterThanOrEqual(0);
        expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width + 1);
        expect(bounds!.width).toBeGreaterThan(width < 600 ? 280 : 500);
        await figure.screenshot({ path: `/tmp/system-one-qa/part${part}-${width}-figure${i + 1}.png` });
      }

      await figures.first().click();
      const dialog = page.locator('.diagram-zoom-dialog');
      await expect(dialog).toBeVisible();
      await page.getByRole('button', { name: 'Zoom in', exact: true }).click();
      await expect(dialog).toContainText('125%');
      await dialog.screenshot({ path: `/tmp/system-one-qa/part${part}-${width}-zoom.png` });
      await page.getByRole('button', { name: 'Close diagram preview' }).click();
      await expect(dialog).not.toBeVisible();
    });
  }
}

test('System One listing puts December 15 part 2 before December 13 part 1', async ({ page }) => {
  await page.goto('http://localhost:3000/blog', { waitUntil: 'domcontentloaded' });
  const paths = await page.locator('main a[href*="/system-one-models-part"]').evaluateAll((links) => links.map((link) => link.getAttribute('href')));
  expect(paths.findIndex((path) => path?.includes('part1'))).toBeGreaterThanOrEqual(0);
  expect(paths.findIndex((path) => path?.includes('part2'))).toBeGreaterThanOrEqual(0);
  expect(paths.findIndex((path) => path?.includes('part1'))).toBeGreaterThan(paths.findIndex((path) => path?.includes('part2')));
});
