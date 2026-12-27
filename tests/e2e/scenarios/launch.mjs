/** First visit, offline use and updates. */
import {
  APP_URL,
  button,
  dialog,
  newPhone,
  openUnit,
  POWER,
  release,
  waitForServiceWorker,
} from '../harness.mjs';

export async function firstOpen(browser, check) {
  const page = await newPhone(browser);
  await page.goto(APP_URL);
  await page.getByRole('heading', { name: 'What is this?' }).waitFor();
  check(
    await page.getByRole('heading', { name: /home screen/ }).isVisible(),
    'first page explains installing',
  );
  await button(page, 'ENTER THE UNIT').tap();
  await dialog(page, 'Walkthrough').waitFor();
  await page.goBack();
  await page.getByRole('heading', { name: 'What is this?' }).waitFor();
  check(true, 'Back from the walkthrough returns to the first page');
  await button(page, 'ENTER THE UNIT').tap();
  await page.getByLabel('Your name (optional)').fill('Ada Spooks');
  while ((await button(page, 'START').count()) === 0) await button(page, 'NEXT').tap();
  await button(page, 'START').tap();
  await page.getByText(/STANDING BY.*ADA SPOOKS/).waitFor();
  check(true, 'walkthrough finishes and the name shows on the unit');
  await page.reload();
  await page.getByText(/STANDING BY.*ADA SPOOKS/).waitFor();
  check((await page.getByRole('dialog').count()) === 0, 'neither page nor walkthrough comes back');
  check(page.trouble.length === 0, `no errors or outside requests ${page.trouble.join('; ')}`);
}

export async function offline(browser, check) {
  const page = await newPhone(browser);
  await openUnit(page);
  await waitForServiceWorker(page);
  await page.goto(`${APP_URL}api-docs/index.html`);
  check(
    await page.getByRole('heading', { name: 'Code reference' }).isVisible(),
    'the code reference opens beside the app',
  );
  await page.goto(APP_URL);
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

export async function update(browser, check) {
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
