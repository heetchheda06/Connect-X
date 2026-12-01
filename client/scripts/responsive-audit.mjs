import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const VIEWPORT_TEST_SET = [
  { name: 'xs-phone', width: 320, height: 568 },
  { name: 'sm-android', width: 360, height: 800 },
  { name: 'sm-iphone-se', width: 375, height: 667 },
  { name: 'sm-iphone-14', width: 390, height: 844 },
  { name: 'sm-pixel', width: 412, height: 915 },
  { name: 'md-large-phone', width: 480, height: 800 },
  { name: 'md-phone-landscape', width: 844, height: 390 },
  { name: 'lg-tablet-portrait', width: 768, height: 1024 },
  { name: 'xl-tablet-landscape', width: 1024, height: 768 },
  { name: 'xl-ipad-pro', width: 1024, height: 1366 },
  { name: '2xl-laptop-hd', width: 1280, height: 720 },
  { name: '2xl-laptop', width: 1366, height: 768 },
  { name: '2xl-desktop', width: 1440, height: 900 },
  { name: '3xl-fhd', width: 1920, height: 1080 },
  { name: '3xl-qhd', width: 2560, height: 1440 },
];

const BASE_URL = process.env.AUDIT_BASE_URL || 'http://127.0.0.1:5173';
const ROUTES = ['/login', '/register', '/forgot-password', '/terms', '/privacy', '/guidelines', '/support'];

async function run() {
  let playwright;
  try {
    playwright = await import('playwright');
  } catch {
    console.log(
      'Playwright is not installed in this environment. Install it with `npm i -D playwright` to run live browser checks.'
    );
    console.log(`Configured ${VIEWPORT_TEST_SET.length} viewports across ${ROUTES.length} routes.`);
    process.exit(0);
  }

  const outDir = path.resolve(__dirname, '../audit-screenshots');
  fs.mkdirSync(outDir, { recursive: true });

  const browser = await playwright.chromium.launch();
  const failures = [];

  try {
    for (const vp of VIEWPORT_TEST_SET) {
      const context = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        hasTouch: vp.width < 768,
      });
      const page = await context.newPage();

      for (const route of ROUTES) {
        const consoleErrors = [];
        page.on('console', (msg) => {
          if (msg.type() === 'error') consoleErrors.push(msg.text());
        });

        await page.goto(`${BASE_URL}${route}`, { waitUntil: 'networkidle' });

        const metrics = await page.evaluate((isMobile) => {
          const horizontalOverflow =
            document.documentElement.scrollWidth > window.innerWidth + 1;

          const clippedElements = [];
          const smallTouchTargets = [];
          document.querySelectorAll('p, h1, h2, h3, h4, span, a, button, label').forEach((el) => {
            const style = getComputedStyle(el);
            if (style.display === 'none' || style.visibility === 'hidden') return;
            if (
              style.textOverflow !== 'ellipsis' &&
              style.overflowX !== 'auto' &&
              style.overflowX !== 'scroll' &&
              el.scrollWidth > el.clientWidth + 2 &&
              el.clientWidth > 0
            ) {
              clippedElements.push(el.textContent?.trim().slice(0, 40));
            }
          });

          if (isMobile) {
            document.querySelectorAll('button, a, [role="button"]').forEach((el) => {
              const rect = el.getBoundingClientRect();
              if (rect.width > 0 && rect.height > 0 && (rect.width < 44 || rect.height < 44)) {
                smallTouchTargets.push({
                  text: (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 30),
                  w: Math.round(rect.width),
                  h: Math.round(rect.height),
                });
              }
            });
          }

          return {
            horizontalOverflow,
            clippedCount: clippedElements.length,
            smallTouchTargetsCount: smallTouchTargets.length,
          };
        }, vp.width < 768);

        if (metrics.horizontalOverflow || metrics.clippedCount > 0 || consoleErrors.length > 0) {
          failures.push({ vp: vp.name, route, ...metrics, consoleErrors });
        }

        if ([360, 768, 1440].includes(vp.width)) {
          const safeRoute = route.replace(/\//g, '_') || 'home';
          await page.screenshot({
            path: path.join(outDir, `${safeRoute}_${vp.width}x${vp.height}.png`),
            fullPage: false,
          });
        }
      }

      await context.close();
    }
  } finally {
    await browser.close();
  }

  if (failures.length > 0) {
    console.error('Responsive audit failures:', JSON.stringify(failures, null, 2));
    process.exit(1);
  }
  console.log('Responsive audit passed across all viewports.');
}

run();
