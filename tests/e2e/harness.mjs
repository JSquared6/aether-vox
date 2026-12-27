/**
 * Shared by the browser tests: serves dist/ under /aether-vox/ with a 404.html, like GitHub Pages, and starts Chrome.
 * Set CHROME=/path/to/chrome when Chrome is not in its usual place.
 */
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIST = fileURLToPath(new URL('../../dist/', import.meta.url));
const BASE = '/aether-vox/';
const PORT = Number(process.env.PORT ?? 4174);
const ORIGIN = `http://localhost:${PORT}`;
export const APP_URL = ORIGIN + BASE;

const MIME = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
};

/** Set to true to make the server offer a "new version" of the service worker. */
export const release = { newVersion: false };

function answer(request, response) {
  const { pathname } = new URL(request.url, ORIGIN);
  if (pathname === `${BASE}api-docs/index.html`) {
    // The code reference is only added when publishing (.github/workflows/deploy.yml); this page stands in for it.
    response.writeHead(200, { 'content-type': 'text/html' });
    response.end('<!doctype html><h1>Code reference</h1>');
    return;
  }
  const file = join(DIST, pathname.startsWith(BASE) ? pathname.slice(BASE.length) || 'index.html' : 'none');
  if (!existsSync(file) || statSync(file).isDirectory()) {
    response.writeHead(404, { 'content-type': 'text/html' });
    response.end(readFileSync(`${DIST}404.html`));
    return;
  }
  response.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream' });
  response.write(readFileSync(file));
  // Browsers treat any changed byte in sw.js as a new version.
  response.end(release.newVersion && pathname.endsWith('/sw.js') ? '\n// new version' : '');
}

const AT_ONCE = 4; // more would strain an ordinary laptop

/** Runs one test and returns its report: { title, lines, failures }. */
async function runTest([title, test], browser) {
  const report = { title, lines: [], failures: 0 };
  const check = (ok, message) => {
    report.lines.push(`  ${ok ? '✓' : '✗'} ${message}`);
    if (!ok) report.failures += 1;
  };
  try {
    await test(browser, check);
  } catch (error) {
    check(false, error.message.split('\n').slice(0, 12).join(' | '));
  }
  return report;
}

function print({ title, lines }) {
  console.log([title, ...lines].join('\n'));
}

/**
 * Runs `[title, async (browser, check) => {}]` tests, a few at a time, each on its own fresh phone.
 * `last` holds tests that change the server and so must run alone. Exits 1 if anything failed.
 */
export async function runTests(tests, last) {
  const server = createServer(answer).listen(PORT);
  const browser = await chromium.launch({
    ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }),
    args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'],
  });
  const queue = [...tests];
  let failures = 0;
  const work = async (waiting) => {
    while (waiting.length > 0) {
      const report = await runTest(waiting.shift(), browser);
      failures += report.failures;
      print(report);
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, () => work(queue)));
  await work([...last]);
  await browser.close();
  server.close();
  console.log(failures ? `\n${failures} CHECK(S) FAILED` : '\nALL BROWSER TESTS PASSED');
  process.exit(failures ? 1 : 0);
}

/** A fresh phone: no saved data. `page.trouble` collects errors and requests to other sites. */
export async function newPhone(browser, { width = 390, height = 844 } = {}) {
  const context = await browser.newContext({
    viewport: { width, height },
    hasTouch: true,
    isMobile: true,
    permissions: ['microphone'],
  });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  page.trouble = [];
  page.on('request', (request) => {
    if (/^https?:/.test(request.url()) && !request.url().startsWith(ORIGIN))
      page.trouble.push(`external request: ${request.url()}`);
  });
  page.on('pageerror', (error) => page.trouble.push(error.message));
  page.on('console', (message) => {
    const expected = /Failed to load resource/.test(message.text()); // the offline and 404 steps cause these
    if (['error', 'warning'].includes(message.type()) && !expected) page.trouble.push(message.text());
  });
  return page;
}

export const button = (page, name) => page.getByRole('button', { name });
export const dialog = (page, name) => page.getByRole('dialog', { name });

/** The Power switch, for getByRole('switch', POWER). */
export const POWER = { name: 'POWER' };
/** The phones every layout must fit. */
export const SCREENS = [
  { name: 'small iPhone', width: 320, height: 568 },
  { name: 'small Android', width: 360, height: 640 },
  { name: 'iPhone', width: 390, height: 844 },
  { name: 'large Android', width: 412, height: 915 },
  { name: 'sideways', width: 844, height: 390 },
];

/** Opens the app and gets past the first page and the walkthrough. */
export async function openUnit(page) {
  await page.goto(APP_URL);
  await button(page, 'ENTER THE UNIT').tap();
  await button(page, 'SKIP').tap();
  await dialog(page, 'Walkthrough').waitFor({ state: 'hidden' });
}

/** Reloads until the service worker is in charge of the page. */
export async function waitForServiceWorker(page) {
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
}
