/** The Hunt, played from start to finish. */
import { ENCOUNTERS } from '../../../src/content/hunt/encounters.js';
import { GHOSTS } from '../../../src/content/hunt/ghosts.js';
import { PLACES } from '../../../src/content/hunt/places.js';
import { begin, ENDINGS_TO_FIND, testOf } from '../../../src/hunt/engine.js';
import { button, dialog, newPhone, openUnit } from '../harness.mjs';

/** Every word the Spirit Box may say in a listening task. */
const SPOKEN = new RegExp(
  `^(${ENCOUNTERS.flatMap(({ test }) => test?.words ?? [])
    .map(({ said }) => said)
    .join('|')})$`,
);

/** What is left of a phone's screen while the keyboard is up. */
const KEYBOARD_OPEN_PX = 364;

/** Plays a whole hunt, answering from the same list the app uses. */
export async function hunt(browser, check) {
  const page = await newPhone(browser);
  await openUnit(page);
  await button(page, 'HUNT').tap();
  await button(page, 'START THE HUNT').tap();
  const sheet = dialog(page, /The Hunt/);
  await sheet.locator('.choice').first().tap();

  const answer = page.getByLabel('I am at the...');
  await page.setViewportSize({ width: 390, height: KEYBOARD_OPEN_PX });
  for (let i = 0; i < 2; i += 1) {
    await answer.fill('zzzzzzzz');
    await button(page, 'I FOUND IT').tap();
  }
  const hintBox = await page.getByText('Hint:').locator('..').boundingBox();
  check(
    hintBox.y >= 0 && hintBox.y + hintBox.height <= KEYBOARD_OPEN_PX,
    'two wrong answers bring a hint, visible above the keyboard',
  );
  await page.setViewportSize({ width: 390, height: 844 });
  const riddle = await sheet.locator('.riddle').textContent();
  await page.goBack();
  await sheet.waitFor({ state: 'hidden' });
  await page.waitForTimeout(400); // the save
  await page.reload();
  await button(page, 'HUNT (1/6)').waitFor();
  check(true, 'the dock shows how far the hunt is');
  await button(page, 'HUNT').tap();
  check((await sheet.locator('.riddle').textContent()) === riddle, 'the hunt is still there after a restart');

  let heldOn = false;
  while ((await button(page, 'SAY THE NAME').count()) === 0) {
    const plate = button(page, 'HOLD HERE');
    if (await answer.isVisible()) {
      const text = await sheet.locator('.riddle').textContent();
      await answer.fill(PLACES.find((place) => place.riddle === text).answers[0]);
      await button(page, 'I FOUND IT').tap();
    } else if (await plate.isVisible()) {
      await plate.scrollIntoViewIfNeeded();
      const box = await plate.boundingBox();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      await page.getByText('seems impressed').waitFor();
      await page.mouse.up();
      heldOn = true;
    } else if (await button(page, 'LISTEN').isVisible()) {
      await button(page, 'LISTEN').tap();
      await button(page, SPOKEN).tap();
    } else if (await page.getByLabel('What does it say?').isVisible()) {
      const message = await sheet.locator('.scratched').textContent();
      await page.getByLabel('What does it say?').fill([...message].reverse().join(''));
      await button(page, 'ANSWER').tap();
    } else if (await button(page, 'GO ON').isVisible()) await button(page, 'GO ON').tap();
    else await sheet.locator('.choice').first().tap();
  }
  check(true, `six riddles and encounters lead to the name${heldOn ? ', holding the plate too' : ''}`);
  const about = await sheet.locator('.notice').textContent();
  await page.getByLabel('Its name is...').fill(GHOSTS.find((ghost) => ghost.about === about).name);
  await button(page, 'SAY THE NAME').tap();
  await button(page, 'Order it to leave this house').tap();
  await page.locator('.red-vignette').waitFor({ timeout: 9000 });
  check((await page.getByText('Banished').count()) === 0, 'the finale haunts before the ending is told');
  await sheet.getByRole('heading', { name: 'Banished' }).waitFor();
  check((await page.locator('.red-vignette').count()) === 0, '...and is over when it is');
  check(
    await page.getByText(`Endings found: 1 of ${ENDINGS_TO_FIND}`).isVisible(),
    'the right name banishes it',
  );
  await button(page, 'GHOSTS AND ENDINGS').tap();
  check(await button(page, 'START THE HUNT').isVisible(), 'the list of endings is one tap away');
  await page.goBack();
  await button(page, 'CASES').tap();
  check(
    await page.locator('article').getByText('THE HUNT: Banished').isVisible(),
    'it is written up as a case',
  );
  check(page.trouble.length === 0, `no errors or outside requests ${page.trouble.join('; ')}`);
}

/** Each kind of task, done well and done badly, from a hunt that is saved just before it. */
export async function huntTasks(browser, check) {
  const page = await newPhone(browser);
  await openUnit(page);
  const goTo = async (kind) => {
    const { id } = ENCOUNTERS.find(({ test }) => test?.kind === kind);
    const saved = {
      ...begin(),
      phase: 'encounter',
      place: 'fridge',
      visited: ['fridge'],
      encounter: id,
      met: [id],
    };
    await page.waitForTimeout(400); // the app's own save
    await page.evaluate((hunt) => {
      const state = JSON.parse(localStorage.getItem('aethervox-state'));
      localStorage.setItem('aethervox-state', JSON.stringify({ ...state, hunt, _saved: Date.now() + 1000 }));
    }, saved);
    await page.reload();
    await button(page, 'HUNT').tap();
    return testOf(saved);
  };
  const result = async (passed, what) => {
    await page.getByText(passed ? 'seems impressed' : 'is not pleased').waitFor();
    check(await page.locator('.choice').last().isVisible(), what);
  };

  await goTo('hold');
  await button(page, 'HOLD HERE').tap();
  await result(false, 'letting go early fails');
  await goTo('hold');
  await button(page, 'HOLD HERE').scrollIntoViewIfNeeded();
  await page.waitForTimeout(500); // the drawer slides in
  const box = await button(page, 'HOLD HERE').boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await result(true, 'holding on passes');
  await page.mouse.up();

  const { said, others } = await goTo('hear');
  await button(page, 'LISTEN').tap();
  await page.getByRole('button', { name: others[0], exact: true }).tap();
  await result(false, 'the wrong word fails');
  await goTo('hear');
  await button(page, 'LISTEN').tap();
  check(said.length > 0 && (await button(page, SPOKEN).count()) > 0, 'the spoken word is among the answers');

  const { text } = await goTo('backwards');
  await page.getByLabel('What does it say?').fill('nonsense');
  await button(page, 'ANSWER').tap();
  await button(page, 'I CANNOT READ IT').tap();
  await result(false, 'giving up on the message fails');
  const again = await goTo('backwards');
  await page.getByLabel('What does it say?').fill(again.text.toLowerCase());
  await button(page, 'ANSWER').tap();
  await result(text.length > 0, 'reading the message passes');
}
