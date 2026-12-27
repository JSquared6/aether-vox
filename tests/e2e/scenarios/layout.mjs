/** Every phone size: nothing cut off, covered or too small to tap. */
import { TOUR_STEPS } from '../../../src/content/tour.js';
import { APP_URL, button, dialog, newPhone, openUnit, SCREENS } from '../harness.mjs';

/** The walkthrough's buttons must be reachable on every screen, at every step. */
export async function tourFits(browser, check) {
  for (const { name, width, height } of SCREENS) {
    const page = await newPhone(browser, { width, height });
    await page.goto(APP_URL);
    const enter = await button(page, 'ENTER THE UNIT').boundingBox();
    check(enter.y + enter.height <= height, `${name}: ENTER THE UNIT is visible without scrolling`);
    await button(page, 'ENTER THE UNIT').tap();
    await button(page, 'NEXT').tap();
    await page.getByText(`2 of ${TOUR_STEPS.length}`).waitFor();
    await page.goBack();
    await page.getByText(`1 of ${TOUR_STEPS.length}`).waitFor(); // Back goes to the previous step, not out
    let steps = 0;
    const next = button(page, /^(NEXT|START)$/);
    let hidden = 0;
    let highlights = 0;
    while ((await dialog(page, 'Walkthrough').count()) > 0) {
      highlights += await page.locator('.tour-highlight').count();
      const card = await page.locator('.tour-card').boundingBox();
      const key = await next.boundingBox();
      if (key.y + key.height > Math.min(card.y + card.height, height)) hidden += 1;
      await next.tap({ timeout: 2000 });
      steps += 1;
    }
    const scrolled = await page.evaluate(() => document.querySelector('.unit-scroll').scrollTop);
    check(
      steps === TOUR_STEPS.length &&
        highlights === TOUR_STEPS.filter(({ sel }) => sel).length &&
        scrolled === 0 &&
        hidden === 0,
      `${name}: ${steps} steps, then the unit from the top`,
    );
    await page.context().close();
  }
}

const MIN_TAP_PX = 48;

/** Overlapping controls, sideways scrolling and small buttons on each kind of phone. */
export async function layouts(browser, check) {
  for (const { name, width, height } of SCREENS) {
    const page = await newPhone(browser, { width, height });
    await openUnit(page);
    const problems = await page.evaluate((minTap) => {
      const found = [];
      const unit = document.querySelector('.unit-scroll');
      if (document.documentElement.scrollWidth > window.innerWidth || unit.scrollWidth > unit.clientWidth)
        found.push('scrolls sideways');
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
      const rec = document.querySelector('[data-help="record"]').getBoundingClientRect();
      const visibleEnd = document.querySelector('.unit-scroll').getBoundingClientRect().bottom;
      if (rec.bottom > visibleEnd) found.push(`REC ends at ${rec.bottom}, below ${visibleEnd}`);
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
