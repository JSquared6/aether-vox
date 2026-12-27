/** Tapes, case files and backups. */
import { APP_URL, button, dialog, newPhone, openUnit, POWER } from '../harness.mjs';

export async function tapes(browser, check) {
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
  check((await page.getByLabel('Name', { exact: true }).inputValue()) === 'Tape 1', 'new tapes are numbered');
  await page.getByLabel('Name', { exact: true }).fill('Attic breath');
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

export async function cases(browser, check) {
  const page = await newPhone(browser);
  await openUnit(page);
  await button(page, 'CASES').tap();
  await page.getByLabel('Peak reading').fill('12,5');
  await page.getByLabel('Spirit name').fill('Ebenezer');
  await page.getByLabel('Field notes').fill('Cold stairs');
  await page.goBack();
  await page.waitForTimeout(400); // the save
  await page.reload();
  await button(page, 'CASES').tap();
  check(
    (await page.getByLabel('Field notes').inputValue()) === 'Cold stairs',
    'unfinished notes are kept, even when the app closes',
  );
  await page.getByLabel('Peak reading').fill('spooky');
  await button(page, 'FILE THIS CASE').tap();
  check((await page.locator('article').count()) === 0, 'a peak that is not a number is refused');
  await page.getByLabel('Peak reading').fill('12,5');
  await button(page, 'FILE THIS CASE').tap();
  check(await page.getByText('CASE FILED').last().isVisible(), 'says that the case is filed');
  await page.reload();
  await button(page, 'CASES').tap();
  await page.locator('article').getByText('Ebenezer').waitFor();
  check(await page.locator('article').getByText('12.5 mG').isVisible(), 'a case survives a reload');
}

/** Things that once looked like lost or wrong data. */
export async function everydayUse(browser, check) {
  const page = await newPhone(browser, { width: 320, height: 568 });
  await openUnit(page);
  await button(page, 'CASES').tap();
  await page.getByLabel('Field notes').fill('Cold stairs');
  await page.goBack();
  await page.getByRole('switch', POWER).tap();
  await page.waitForTimeout(1500);
  await button(page, 'CASES').tap();
  check(
    Number(await page.getByLabel('Peak reading').inputValue()) > 0,
    'an unfinished case shows the latest peak',
  );
  for (let i = 0; i < 3; i += 1) await button(page, 'FILE THIS CASE').tap();
  check((await page.locator('article').count()) === 1, 'tapping three times files one case');
  await button(page, 'EDIT').tap();
  await page.getByLabel('Spirit name').fill('WRONG');
  await button(page, 'CANCEL').tap();
  await button(page, 'EDIT').tap();
  check((await page.getByLabel('Spirit name').inputValue()) !== 'WRONG', 'CANCEL drops what was typed');
  await page.goBack();
  await dialog(page, 'Case Files').waitFor();
  check(true, 'Back from editing returns to the list');
  await button(page, 'EDIT').tap();
  await page.getByLabel('Spirit name').fill('Hannah');
  await button(page, 'SAVE CHANGES').tap();
  await page.locator('article').getByText('Hannah').waitFor();
  check((await page.locator('article').count()) === 1, 'a filed case can be corrected');
  await page.goBack();

  await button(page, 'MENU').tap();
  await page.getByRole('tab', { name: 'PROFILE' }).tap();
  await page.getByLabel('Investigator name').fill('Ada');
  await page.goBack();
  await page.getByText('SCANNING · ADA').waitFor();
  check(true, 'Back keeps a new name, and the status line says what the unit is doing');

  await page.getByRole('button', { name: 'Record', exact: true }).tap();
  await button(page, /TAPES \(1\)/).waitFor();
  await button(page, /TAPES/).tap();
  await page.getByRole('tab', { name: 'UNSORTED 1' }).tap();
  const card = page.locator('article');
  await card.getByRole('button').first().tap();
  await button(page, 'KNOCK').tap();
  await page.getByRole('tab', { name: 'KNOCK 1' }).waitFor();
  check((await card.count()) === 1, 'a tape stays in view after it is sorted elsewhere');
  await button(page, 'DELETE TAPE').tap();
  await button(page, 'TAP AGAIN TO DELETE').tap();
  await page.locator('.toast', { hasText: 'TAPE DELETED' }).waitFor();
  const focused = await page.evaluate(() => document.activeElement.getAttribute('role'));
  check(focused === 'dialog', 'deleting says so and keeps keyboard focus in the drawer');
}

export async function refusedMicrophone(browser, check) {
  const page = await newPhone(browser);
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('no', 'NotAllowedError'));
  });
  await openUnit(page);
  await page.getByRole('button', { name: 'Record', exact: true }).tap();
  await page.getByText(/The recorder needs your microphone/).waitFor();
  check(true, 'explains how to allow the microphone');
  await page.goBack();
  await page.getByText(/The recorder needs/).waitFor({ state: 'hidden' });
  check(page.url().startsWith(APP_URL), 'Back closes the explanation and stays in the app');

  await page.evaluate(() => {
    navigator.mediaDevices.getUserMedia = () => new Promise(() => {}); // the question is never answered
  });
  await page.getByRole('button', { name: 'Record', exact: true }).tap();
  await button(page, 'Cancel recording').tap();
  await page.getByText('CANCELLED').waitFor();
  check(
    await page.getByRole('button', { name: 'Record', exact: true }).isVisible(),
    'the wait can be cancelled',
  );
}

/** Restores a backup, checks its script reaches the Spirit Box drawer, and that Undo works. */
export async function backup(browser, check) {
  const page = await newPhone(browser);
  await openUnit(page);
  await button(page, 'CASES').tap();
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
  await page.getByLabel('Say next').fill('Hannah');
  await page.goBack();
  await dialog(page, 'Séance Script').waitFor({ state: 'hidden' });
  check(
    await page.getByText('SCRIPT READY · 1 LINE').isVisible(),
    'leaving with Back keeps a changed script',
  );
  await button(page, 'CASES').tap();
  await button(page, 'UNDO RESTORE').tap();
  await page.getByText('No cases yet').waitFor();
  check(true, 'a restore can be undone');
}
