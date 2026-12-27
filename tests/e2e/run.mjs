/** Real-browser tests of the built app. Run with: npm run test:e2e */
import {
  APP_URL,
  button,
  dialog,
  newPhone,
  openUnit,
  release,
  runTests,
  waitForServiceWorker,
} from './harness.mjs';

const POWER = { name: 'POWER' };
const SCREENS = [
  { name: 'small iPhone', width: 320, height: 568 },
  { name: 'small Android', width: 360, height: 640 },
  { name: 'iPhone', width: 390, height: 844 },
  { name: 'large Android', width: 412, height: 915 },
  { name: 'sideways', width: 844, height: 390 },
];
const MIN_TAP_PX = 48;

async function firstOpen(browser, check) {
  const page = await newPhone(browser);
  await page.goto(APP_URL);
  await page.getByRole('heading', { name: 'What is this?' }).waitFor();
  check(
    await page.getByRole('heading', { name: /home screen/ }).isVisible(),
    'first page explains installing',
  );
  await button(page, 'ENTER THE UNIT').tap();
  await page.getByLabel('Your name (optional)').fill('Ada Spooks');
  while ((await button(page, 'START').count()) === 0) await button(page, 'NEXT').tap();
  await button(page, 'START').tap();
  await page.getByText('STANDING BY · ADA SPOOKS').waitFor();
  check(true, 'walkthrough finishes and the name shows on the unit');
  await page.reload();
  await page.getByText('STANDING BY · ADA SPOOKS').waitFor();
  check((await page.getByRole('dialog').count()) === 0, 'neither page nor walkthrough comes back');
  check(page.trouble.length === 0, `no errors or outside requests ${page.trouble.join('; ')}`);
}

async function offline(browser, check) {
  const page = await newPhone(browser);
  await openUnit(page);
  await waitForServiceWorker(page);
  await page.context().setOffline(true);
  await page.reload();
  await page.getByRole('switch', POWER).waitFor();
  check(true, 'reloads with no network');
  await page.goto(`${APP_URL}no/such/page`);
  await page.getByRole('switch', POWER).waitFor();
  check(
    page.url().startsWith(APP_URL) && !page.url().includes('such'),
    'a wrong address leads back to the app',
  );
  check(page.trouble.length === 0, `no errors or outside requests ${page.trouble.join('; ')}`);
}

async function tapes(browser, check) {
  const page = await newPhone(browser);
  await openUnit(page);
  await page.getByRole('button', { name: 'Record', exact: true }).tap();
  await button(page, /TAPES \(1\)/).waitFor();
  check(true, 'a recording becomes a tape');
  await button(page, /TAPES/).tap();
  const card = page.locator('article');
  await card.getByRole('button').first().tap();
  await button(page, 'WHISPER').tap();
  await page.getByRole('button', { name: 'B', exact: true }).tap();
  check((await page.getByLabel('Name').inputValue()) === 'Tape 1', 'new tapes are numbered');
  await page.getByLabel('Name').fill('Attic breath');
  for (const mode of ['1×', '0.75×', 'REV', 'HALL']) {
    const play = page.getByRole('button', { name: `Play ${mode}`, exact: true });
    await play.tap();
    check((await play.getAttribute('aria-pressed')) === 'true', `plays ${mode}`);
  }
  await page.goBack(); // with the cursor still in the name box
  await dialog(page, 'Tapes').waitFor({ state: 'hidden' });
  await page.waitForTimeout(300);
  await page.reload();
  await button(page, /TAPES \(1\)/).tap();
  await card.getByText('Attic breath').waitFor();
  check(await card.getByText('CLASS B').isVisible(), 'name, category and class survive a reload');
  await page.getByRole('tab', { name: 'WHISPER 1' }).tap();
  check((await card.count()) === 1, 'the category filter finds it');
  check(page.trouble.length === 0, `no errors or outside requests ${page.trouble.join('; ')}`);
}

async function cases(browser, check) {
  const page = await newPhone(browser);
  await openUnit(page);
  await button(page, 'CASE FILES').tap();
  await page.getByLabel('Peak reading').fill('12,5');
  await page.getByLabel('Spirit name').fill('Ebenezer');
  await page.getByLabel('Field notes').fill('Cold stairs');
  await page.goBack();
  await button(page, 'CASE FILES').tap();
  check((await page.getByLabel('Field notes').inputValue()) === 'Cold stairs', 'unfinished notes are kept');
  await page.getByLabel('Peak reading').fill('spooky');
  await button(page, 'FILE THIS CASE').tap();
  check((await page.locator('article').count()) === 0, 'a peak that is not a number is refused');
  await page.getByLabel('Peak reading').fill('12,5');
  await button(page, 'FILE THIS CASE').tap();
  check(await page.getByText('CASE FILED').last().isVisible(), 'says that the case is filed');
  await page.reload();
  await button(page, 'CASE FILES').tap();
  await page.locator('article').getByText('Ebenezer').waitFor();
  check(await page.locator('article').getByText('12.5 mG').isVisible(), 'a case survives a reload');
}

async function backButton(browser, check) {
  const page = await newPhone(browser);
  await openUnit(page);
  for (const [opener, title] of [
    ['CASE FILES', 'Case Files'],
    [/TAPES/, 'Tapes'],
    ['MENU', 'Menu'],
  ]) {
    await button(page, opener).tap();
    await dialog(page, title).waitFor();
    await page.goBack();
    await dialog(page, title).waitFor({ state: 'hidden' });
    check(page.url().startsWith(APP_URL), `Back closes ${title}`);
  }
  await button(page, 'MENU').tap();
  await button(page, 'WALK-THROUGH').tap();
  await dialog(page, 'Walkthrough').waitFor();
  await page.goBack();
  await dialog(page, 'Walkthrough').waitFor({ state: 'hidden' });
  check(await dialog(page, 'Menu').isVisible(), 'Back from the walkthrough returns to the Menu');
  await page.goBack();
  await dialog(page, 'Menu').waitFor({ state: 'hidden' });
  await button(page, 'MENU').tap();
  await button(page, 'TAP A CONTROL').tap();
  await page.goBack();
  check(
    await dialog(page, 'Menu').isVisible(),
    'Back from help mode returns to the Menu, not out of the app',
  );
}

async function menu(browser, check) {
  const page = await newPhone(browser);
  await openUnit(page);
  await button(page, 'MENU').tap();
  await button(page, 'TAP A CONTROL').tap();
  await page.getByRole('switch', POWER).tap();
  check(
    await page.getByRole('heading', { name: 'Power' }).isVisible(),
    'help mode explains the tapped control',
  );
  check(
    (await page.getByRole('switch', POWER).getAttribute('aria-checked')) === 'false',
    '...without using it',
  );
  await button(page, 'DONE').tap();
  await button(page, 'MENU').tap();
  await page.getByRole('tab', { name: 'SHARE' }).tap();
  const sms = await page.getByRole('link', { name: 'TEXT THE LINK' }).getAttribute('href');
  check(
    sms.startsWith('sms:') && sms.includes(encodeURIComponent(APP_URL)),
    'the text message carries the link',
  );
  check(await page.getByRole('img', { name: `QR code for ${APP_URL}` }).isVisible(), 'the QR code is shown');
  await page.getByRole('tab', { name: 'PROFILE' }).tap();
  await page.getByLabel('Investigator name').fill('Ada');
  await button(page, 'SAVE NAME').tap();
  await page.getByRole('tab', { name: 'SETTINGS' }).tap();
  await button(page, /START OVER/).tap();
  await button(page, 'YES, ERASE').tap();
  await page.getByRole('heading', { name: 'What is this?' }).waitFor();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('aethervox-state') ?? '{}'));
  check(!saved.profile?.name && !saved.settings?.tourDone, 'erase starts over with nothing saved');
}

async function refusedMicrophone(browser, check) {
  const page = await newPhone(browser);
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('no', 'NotAllowedError'));
  });
  await openUnit(page);
  await page.getByRole('button', { name: 'Record', exact: true }).tap();
  await page.getByText(/The recorder needs your microphone/).waitFor();
  check(true, 'explains how to allow the microphone');
  await button(page, 'OK').tap();
}

/** Restores a backup, checks its script reaches the Spirit Box drawer, and that Undo works. */
async function backup(browser, check) {
  const page = await newPhone(browser);
  await openUnit(page);
  await button(page, 'CASE FILES').tap();
  const file = {
    app: 'aether-vox',
    schemaVersion: 1,
    data: { cases: [{ id: 'x', ts: 1, spirit: 'Hannah' }], seance: ['Come closer'] },
  };
  await page.locator('input[type=file]').setInputFiles({
    name: 'b.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(file)),
  });
  await page.locator('article').getByText('Hannah').waitFor();
  await page.goBack();
  await dialog(page, 'Case Files').waitFor({ state: 'hidden' });
  const plate = await page.locator('.nameplate').boundingBox();
  await page.mouse.move(plate.x + plate.width / 2, plate.y + plate.height / 2);
  await page.mouse.down();
  await dialog(page, 'Séance Script').waitFor();
  await page.mouse.up();
  check(
    (await page.getByLabel('Say next').inputValue()) === 'Come closer',
    'the restored script is ready to be spoken',
  );
  await page.goBack();
  await dialog(page, 'Séance Script').waitFor({ state: 'hidden' });
  await button(page, 'CASE FILES').tap();
  await button(page, 'UNDO RESTORE').tap();
  await page.getByText('No cases yet').waitFor();
  check(true, 'a restore can be undone');
}

/** The walkthrough's buttons must be reachable on every screen, at every step. */
async function tourFits(browser, check) {
  for (const { name, width, height } of SCREENS) {
    const page = await newPhone(browser, { width, height });
    await page.goto(APP_URL);
    await button(page, 'ENTER THE UNIT').tap();
    let steps = 0;
    while ((await dialog(page, 'Walkthrough').count()) > 0) {
      await button(page, /^(NEXT|START)$/).tap({ timeout: 2000 });
      steps += 1;
    }
    const scrolled = await page.evaluate(() => document.querySelector('.unit-scroll').scrollTop);
    check(steps === 10 && scrolled === 0, `${name}: ${steps} steps, then the unit from the top`);
    await page.context().close();
  }
}

async function update(browser, check) {
  release.newVersion = false;
  const page = await newPhone(browser);
  await openUnit(page);
  await page.getByText('STANDING BY').waitFor();
  await waitForServiceWorker(page);

  release.newVersion = true;
  await page.reload(); // "the next time they open the app"
  const notice = page.getByRole('alertdialog', { name: 'Update available' });
  await notice.waitFor();
  check(true, 'opening the app offers the new version');
  await button(page, 'LATER').tap();
  check((await notice.count()) === 0, 'Later puts it away');
  await page.reload();
  await notice.waitFor();
  check(true, '...until the next opening');

  // Pretend this phone last ran an older version.
  await page.evaluate(() => {
    const saved = JSON.parse(localStorage.getItem('aethervox-state'));
    const older = { ...saved, lastSeenVersion: '0.9.0', _saved: Date.now() + 1000 };
    localStorage.setItem('aethervox-state', JSON.stringify(older));
  });
  await button(page, 'UPDATE').tap();
  await dialog(page, "What's new").waitFor();
  check(true, 'after updating, "What\'s new" explains the changes');
  await button(page, 'GOT IT').tap();
  await page.reload();
  await page.getByText('STANDING BY').waitFor();
  check((await page.getByRole('dialog').count()) === 0, '"What\'s new" is shown only once');
  check((await notice.count()) === 0, 'no more update notice');
}

/** Overlapping controls, sideways scrolling and small buttons on each kind of phone. */
async function layouts(browser, check) {
  for (const { name, width, height } of SCREENS) {
    const page = await newPhone(browser, { width, height });
    await openUnit(page);
    const problems = await page.evaluate((minTap) => {
      const found = [];
      if (document.documentElement.scrollWidth > window.innerWidth) found.push('scrolls sideways');
      const parts = [...document.querySelector('.unit-scroll').children].map((el) =>
        el.getBoundingClientRect(),
      );
      parts.forEach((box, i) => {
        parts.slice(0, i).forEach((other, j) => {
          const across = Math.min(box.right, other.right) - Math.max(box.left, other.left);
          const down = Math.min(box.bottom, other.bottom) - Math.max(box.top, other.top);
          if (across > 1 && down > 1) found.push(`sections ${j} and ${i} overlap`);
        });
      });
      const dock = document.querySelector('nav').getBoundingClientRect();
      if (dock.bottom > window.innerHeight) found.push('dock is off screen');
      document.querySelectorAll('.unit button:not(.screw)').forEach((el) => {
        const box = el.getBoundingClientRect();
        const label = el.getAttribute('aria-label') ?? el.textContent;
        if (Math.min(box.width, box.height) < minTap) found.push(`"${label}" is ${box.width}x${box.height}`);
        if (el.scrollWidth > el.clientWidth + 1) found.push(`"${label}" text is cut off`);
      });
      document.querySelectorAll('.unit .dymo, .unit .paper-label').forEach((el) => {
        if (el.getBoundingClientRect().right > window.innerWidth - 6)
          found.push(`"${el.textContent}" is cut off`);
      });
      const meter = document.querySelector('.meter');
      if (meter.scrollHeight > meter.clientHeight + 1) found.push('meter content spills out');
      return found;
    }, MIN_TAP_PX);
    check(problems.length === 0, `${name} ${width}x${height} ${problems.join('; ')}`);
    await page.context().close();
  }
}

await runTests(
  [
    ['Tapes', tapes],
    ['First open', firstOpen],
    ['Offline', offline],
    ['Case files', cases],
    ['Back button', backButton],
    ['Menu', menu],
    ['Refused microphone', refusedMicrophone],
    ['Backup', backup],
    ['Walkthrough on every screen', tourFits],
    ['Screen sizes', layouts],
  ],
  [['Update and "What\'s new"', update]],
);
