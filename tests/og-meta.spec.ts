import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';

const site = process.env.TEST_SITE_URL ?? 'http://localhost:3002';

test('the homepage shares the wave card with absolute Open Graph and X tags', async ({ page, request }) => {
  await page.goto(site);
  const meta = (key: string) => page.locator(`meta[property="${key}"], meta[name="${key}"]`).first().getAttribute('content');
  expect(await meta('og:image')).toBe('https://sagarsarkale.com/social/home.jpg');
  expect(await meta('og:image:width')).toBe('1200');
  expect(await meta('og:image:height')).toBe('630');
  expect(await meta('og:image:alt')).toContain('wave');
  expect(await meta('twitter:card')).toBe('summary_large_image');
  expect(await meta('twitter:image')).toBe('https://sagarsarkale.com/social/home.jpg');
  const image = await request.get(new URL('/social/home.jpg', site).href);
  expect(image.status()).toBe(200);
  expect(image.headers()['content-type']).toContain('image/jpeg');
  expect((await image.body()).length).toBeLessThan(300 * 1024);
  const square = await page.locator('meta[property="og:image"]').nth(1).getAttribute('content');
  expect(square).toBe('https://sagarsarkale.com/social/square.jpg');
  const sq = await request.get(new URL('/social/square.jpg', site).href);
  expect(sq.status()).toBe(200);
  expect((await sq.body()).length).toBeLessThan(300 * 1024);
});

// Read the actual export, including routes absent from the sitemap.
const tags = new Set<string>();
const articlePaths: string[] = [];
for (const section of ['blog/genai', 'blog/seq', 'blog/web', 'agents', 'random']) {
  for (const file of fs.readdirSync(path.join('content', section)).filter((file) => !file.startsWith('_') && /\.mdx?$/.test(file))) {
    const { data } = matter(fs.readFileSync(path.join('content', section, file), 'utf8'));
    for (const tag of data.tags ?? []) tags.add(tag);
    articlePaths.push(`/${section}/${file.replace(/\.mdx?$/, '')}`);
  }
}
const routes = ['/', '/blog', '/about', '/work', '/work/resume', '/portfolio', '/random', '/tags', '/agents', ...articlePaths, ...[...tags].map((tag) => `/tags/${encodeURIComponent(tag)}`)];

for (const route of routes) {
  test(`social metadata and decoded card: ${route}`, async ({ page, request }) => {
    const response = await request.get(new URL(route.endsWith('/') ? route : `${route}/`, site).href);
    expect(response.status()).toBe(200);
    const metadata = await page.evaluate((html) => {
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const meta = (key: string) => doc.querySelector(`meta[property="${key}"], meta[name="${key}"]`)?.getAttribute('content');
      return {
        title: doc.title,
        canonical: doc.querySelector('link[rel="canonical"]')?.getAttribute('href'),
        url: meta('og:url'), ogTitle: meta('og:title'), xTitle: meta('twitter:title'),
        description: meta('og:description'), xDescription: meta('twitter:description'),
        image: meta('og:image'), xImage: meta('twitter:image'), card: meta('twitter:card'),
        width: meta('og:image:width'), height: meta('og:image:height'),
        alt: meta('og:image:alt'),
      };
    }, await response.text());
    const productionPath = (value: string | null | undefined) => {
      expect(value).toMatch(/^https:\/\/sagarsarkale\.com/);
      return new URL(value!).pathname.replace(/\/$/, '') || '/';
    };
    expect(productionPath(metadata.canonical)).toBe(route);
    expect(productionPath(metadata.url)).toBe(route);
    expect(metadata.ogTitle).toBeTruthy();
    expect(metadata.xTitle).toBe(metadata.ogTitle);
    if (route !== '/') expect(metadata.title).toContain(metadata.ogTitle!.replace(/ \| Sagar Sarkale$/, ''));
    expect(metadata.description).toBeTruthy();
    expect(metadata.xDescription).toBe(metadata.description);
    expect(metadata.card).toBe('summary_large_image');
    expect(metadata.image).toMatch(/^https:\/\//);
    expect(metadata.xImage).toBe(metadata.image);
    expect(metadata.alt).toBeTruthy();

    // Test newly built local assets, not an older deployment with the same hostname.
    const imageUrl = new URL(metadata.image!);
    const imageResponse = await request.get(imageUrl.hostname === 'sagarsarkale.com' ? new URL(imageUrl.pathname, site).href : imageUrl.href);
    expect(imageResponse.status()).toBe(200);
    const mime = imageResponse.headers()['content-type'].split(';')[0];
    expect(['image/jpeg', 'image/png', 'image/webp']).toContain(mime);
    const body = await imageResponse.body();
    expect(body.length).toBeLessThan(5 * 1024 * 1024);
    const size = await page.evaluate(async (src) => {
      const image = new Image();
      image.src = src;
      await image.decode();
      return { width: image.naturalWidth, height: image.naturalHeight };
    }, `data:${mime};base64,${body.toString('base64')}`);
    expect(size).toEqual({ width: Number(metadata.width), height: Number(metadata.height) });
    expect(size).toEqual({ width: 1200, height: 630 });
    if (route.startsWith('/blog/')) expect(metadata.image).not.toMatch(/\.svg(?:\?|$)/i);
    if (route.includes('/system-one-models-part')) expect(metadata.image).toContain('/000-social.jpg');
  });
}
