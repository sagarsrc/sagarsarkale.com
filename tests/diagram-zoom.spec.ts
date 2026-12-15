import { test, expect } from 'playwright/test';
import { chromium, firefox } from 'playwright';

for (const width of [390, 1440, 2844]) {
  test(`Long-caption diagram stays centered with reachable controls at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 960 });
    await page.goto('http://localhost:3000/blog/genai/system-one-models-part1/', { waitUntil: 'domcontentloaded' });
    await page.locator('.architecture-diagram[role="button"]').nth(2).click();
    const dialog = page.locator('.diagram-zoom-dialog');
    const stage = dialog.locator('.diagram-zoom-stage');
    const image = stage.locator('img');
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('.diagram-zoom-title')).toHaveText('Figure 3: where the comparison happens');
    await image.evaluate((img: HTMLImageElement) => img.decode());

    const bounds = await stage.boundingBox();
    const imageBounds = await image.boundingBox();
    expect(Math.abs((imageBounds!.x + imageBounds!.width / 2) - (bounds!.x + bounds!.width / 2))).toBeLessThan(2);
    expect(imageBounds!.x).toBeGreaterThanOrEqual(bounds!.x);
    expect(imageBounds!.x + imageBounds!.width).toBeLessThanOrEqual(bounds!.x + bounds!.width);
    expect(imageBounds!.y).toBeGreaterThanOrEqual(bounds!.y);
    expect(imageBounds!.y + imageBounds!.height).toBeLessThanOrEqual(bounds!.y + bounds!.height);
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

    await dialog.getByRole('button', { name: 'Fit image to window', exact: true }).click();
    await expect.poll(() => stage.evaluate((el) => el.scrollLeft)).toBe(0);
    await close.click();
    await expect(dialog).not.toBeVisible();
  });
}

test('Fit adapts to short windows and viewport changes', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 400 });
  await page.goto('http://localhost:3000/blog/genai/system-one-models-part1/', { waitUntil: 'domcontentloaded' });
  await page.locator('.architecture-diagram[role="button"]').nth(3).click();
  const stage = page.locator('.diagram-zoom-stage');
  await stage.locator('img').evaluate((img: HTMLImageElement) => img.decode());
  for (const viewport of [{ width: 1440, height: 400 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    await expect.poll(() => stage.evaluate((el) => el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= el.clientHeight + 1)).toBe(true);
    await page.screenshot({ path: `/tmp/system-one-qa/fit-window-${viewport.width}.png` });
  }
  await page.keyboard.press('+');
  await expect(page.locator('.diagram-zoom-actions')).toContainText('125%');
  await page.keyboard.press('0');
  await expect(page.locator('.diagram-zoom-actions')).toContainText('100%');
  await page.keyboard.press('Escape');
  await expect(page.locator('.diagram-zoom-dialog')).not.toBeVisible();
});

for (const browserName of ['chromium', 'firefox'] as const) {
  test.describe(`${browserName} zoom stability`, () => {
    for (const width of [390, 1192]) {
      test(`repeated plus/minus settles without layout oscillation at ${width}px`, async () => {
        test.setTimeout(60_000);
        const browser = await ({ chromium, firefox })[browserName].launch();
        const page = await browser.newPage();
        try {
          const resizeErrors: string[] = [];
          page.on('pageerror', (error) => {
            if (error.message.includes('ResizeObserver')) resizeErrors.push(error.message);
          });
          await page.setViewportSize({ width, height: 862 });
          await page.goto('http://localhost:3000/blog/genai/system-one-models-part2/', { waitUntil: 'domcontentloaded' });
          await page.locator('.architecture-diagram[role="button"]').first().click();
          const stage = page.locator('.diagram-zoom-stage');
          await stage.locator('img').evaluate((img: HTMLImageElement) => img.decode());
          for (let i = 0; i < 6; i++) {
            await page.getByRole('button', { name: 'Zoom in', exact: true }).click();
            await page.getByRole('button', { name: 'Zoom out', exact: true }).click();
          }
          const layouts = await stage.evaluate(async (el) => {
            const frames: string[] = [];
            for (let i = 0; i < 60; i++) {
              await new Promise(requestAnimationFrame);
              const image = el.querySelector('img')!.getBoundingClientRect();
              frames.push(JSON.stringify([el.clientWidth, el.clientHeight, el.scrollLeft, el.scrollTop, image.x, image.y, image.width, image.height]));
            }
            return [...new Set(frames.slice(15))];
          });
          expect(layouts, 'image/scroll viewport must remain still across consecutive frames').toHaveLength(1);
          expect(resizeErrors).toEqual([]);
          await expect(page.locator('.diagram-zoom-actions')).toContainText('100%');
          await page.screenshot({ path: `/tmp/system-one-qa/zoom-stable-${browserName}-${width}.png` });
        } finally {
          await browser.close();
        }
      });
    }
  });
}
