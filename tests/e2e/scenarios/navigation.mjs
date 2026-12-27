/** Back, the Menu and the secret haunting. */
import { APP_URL, button, dialog, newPhone, openUnit, POWER } from '../harness.mjs';

export async function backButton(browser, check) {
  const first = await newPhone(browser);
  await first.goto(APP_URL);
  await button(first, 'ENTER THE UNIT').tap();
  while ((await button(first, 'START').count()) === 0) await button(first, 'NEXT').tap();
  await button(first, 'GO ON YOUR FIRST HUNT').tap();
  await button(first, 'START THE HUNT').waitFor();
  await first.goBack();
  await dialog(first, 'The Hunt').waitFor({ state: 'hidden' });
  check((await first.getByRole('dialog').count()) === 0, 'Back from the first hunt shows the unit');
  await first.context().close();

  const page = await newPhone(browser);
  await openUnit(page);
  for (const [opener, title] of [
    ['HUNT', 'The Hunt'],
    ['CASES', 'Case Files'],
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

export async function menu(browser, check) {
  const page = await newPhone(browser);
  await openUnit(page);
  await button(page, 'Brass nameplate').focus();
  await page.keyboard.down('Enter');
  await dialog(page, 'Séance Script').waitFor();
  await page.keyboard.up('Enter');
  check(true, 'the nameplate can be held with a keyboard');
  await page.goBack();
  await dialog(page, 'Séance Script').waitFor({ state: 'hidden' });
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

/** The secret haunting runs its course, and ends the moment a screen opens. */
export async function haunting(browser, check) {
  const page = await newPhone(browser);
  await openUnit(page);
  const screw = button(page, 'Brass corner screw');
  const start = async () => {
    await screw.click();
    await screw.click();
    await page.locator('.red-vignette').waitFor({ timeout: 9000 });
  };
  await start();
  await page.locator('.red-vignette').waitFor({ state: 'detached' });
  check(true, 'reaches stage 3 and ends by itself');
  await start();
  await button(page, 'MENU').tap();
  await page.locator('.red-vignette').waitFor({ state: 'detached', timeout: 500 });
  check((await page.locator('.flash-overlay.on').count()) === 0, 'opening the Menu ends it at once');
}
