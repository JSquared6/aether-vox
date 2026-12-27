/**
 * Checks the built app in dist/ for mistakes that only show up offline or after publishing.
 * Run it with `npm run check`. It changes nothing and exits 1 when something is wrong.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { RELEASES } from '../src/content/changelog.js';

const DIST = fileURLToPath(new URL('../dist/', import.meta.url));
const PACKAGE = new URL('../package.json', import.meta.url);

/** Built files that are not needed offline. */
const NOT_NEEDED_OFFLINE = ['sw.js', '404.html', '.nojekyll'];

/** Addresses that appear as text in library code and are never loaded. */
const HARMLESS_ADDRESSES = [
  /^http:\/\/www\.w3\.org\//, // names of the SVG and XHTML formats
  /^https:\/\/react\.dev\/errors/, // in React's error messages
  /^https:\/\/bit\.ly\/wb-/, // in Workbox's error messages
];

let failures = 0;
function check(ok, rule, details = []) {
  console.log(`  ${ok ? '✓' : '✗'} ${rule}`);
  if (ok) return;
  failures += 1;
  details.forEach((detail) => console.log(`      ${detail}`));
}

if (!existsSync(`${DIST}sw.js`)) {
  console.log('dist/sw.js is missing: run `npm run build` first.');
  process.exit(1);
}
const read = (file) => readFileSync(DIST + file, 'utf8');
const matches = (text, pattern) => [...text.matchAll(pattern)].map((match) => match[1] ?? match[0]);

const builtFiles = readdirSync(DIST, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => `${entry.parentPath}/${entry.name}`.replace(/\/+/g, '/').slice(DIST.length));

console.log('\n1. Everything is available offline');
const serviceWorker = read('sw.js');
const offlineFiles = matches(serviceWorker, /["'`]?url["'`]?:\s*["'`]([^"'`]+)["'`]/g);
const forgotten = builtFiles.filter(
  (file) => !NOT_NEEDED_OFFLINE.includes(file) && !offlineFiles.includes(file),
);
const nonexistent = offlineFiles.filter((file) => !builtFiles.includes(file));
check(offlineFiles.length > 0, 'the service worker lists files to keep');
check(forgotten.length === 0, 'every built file is on the list', forgotten);
check(
  nonexistent.length === 0,
  'every listed file exists (one missing file blocks all updates)',
  nonexistent,
);
check(
  /prefix:\s*["'`]aethervox/.test(serviceWorker),
  'caches carry our name (other apps share this web address)',
);

console.log('\n2. It works inside a folder such as /aether-vox/');
const page = read('index.html');
const manifest = JSON.parse(read('manifest.webmanifest'));
const absolute = matches(page, /(?:src|href)="(\/[^"]*)"/g);
const manifestPaths = [
  manifest.id,
  manifest.start_url,
  manifest.scope,
  ...manifest.icons.map((icon) => icon.src),
];
check(absolute.length === 0, 'index.html has no paths starting with /', absolute);
check(!manifestPaths.some((path) => path.startsWith('/')), 'the manifest has no paths starting with /');
check(/http-equiv="refresh"/.test(read('404.html')), '404.html leads back to the app');

console.log('\n3. It can be installed');
const hasPng = (sizes) => manifest.icons.some((icon) => icon.sizes === sizes && icon.type === 'image/png');
check(hasPng('192x192') && hasPng('512x512'), 'PNG icons of 192 and 512 pixels');
check(
  manifest.icons.some((icon) => icon.purpose === 'maskable'),
  'a maskable icon for Android',
);

console.log('\n4. The security policy is strict');
const policy =
  matches(page, /http-equiv="Content-Security-Policy" content="([^"]+)"/g)[0]?.replaceAll('&#39;', "'") ?? '';
check(policy.includes("default-src 'self'"), 'only our own files may load');
check(policy !== '' && !policy.includes('unsafe-'), 'no unsafe- exceptions');
check(
  !/<script(?![^>]*\bsrc=)|<style|\sstyle="/.test(page),
  'no scripts or styles written inside index.html',
);

console.log('\n5. Nothing comes from another website');
const outside = builtFiles
  .filter((file) => /\.(js|css|html|svg|webmanifest)$/.test(file))
  .flatMap((file) => matches(read(file), /https?:\/\/[^\s'"`)<>\\]+/g).map((address) => ({ file, address })))
  .filter(({ address }) => !HARMLESS_ADDRESSES.some((pattern) => pattern.test(address)))
  .map(({ file, address }) => `${file}: ${address}`);
check(outside.length === 0, 'no outside addresses', outside);

console.log('\n6. Release notes');
const { version } = JSON.parse(readFileSync(PACKAGE, 'utf8'));
check(RELEASES[0].version === version, `src/content/changelog.js starts with version ${version}`);
check(
  RELEASES.every((release) => release.title && release.items.length > 0),
  'every release has a title and at least one item',
);

console.log(failures ? `\n${failures} CHECK(S) FAILED` : '\nALL CHECKS PASSED');
process.exit(failures ? 1 : 0);
