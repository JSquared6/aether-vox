import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { useLayer } from '../../src/hooks/useLayer.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
let nav; // what useLayer() returned last
let root;

function Probe() {
  nav = useLayer();
  return null;
}
beforeEach(() => {
  root = createRoot(document.createElement('div'));
  act(() => root.render(createElement(Probe)));
});
afterEach(() => act(() => root.unmount()));

const now = (action) => act(action);
/** For actions that go through the browser's history, which answers a moment later. */
const thenBack = (action) =>
  act(
    () =>
      new Promise((resolve) => {
        window.addEventListener('popstate', () => setTimeout(resolve), { once: true });
        action();
      }),
  );
const where = () => [nav.layer, nav.step];

it('Back returns to what was there before', async () => {
  now(() => nav.open('menu'));
  now(() => nav.open('whatsnew'));
  expect(where()).toEqual(['whatsnew', 0]);
  await thenBack(() => history.back());
  expect(where()).toEqual(['menu', 0]);
  await thenBack(() => nav.back());
  expect(where()).toEqual([null, 0]);
});

it('close() leaves a layer from any of its pages', async () => {
  now(() => nav.open('menu'));
  now(() => nav.open('tour'));
  now(() => nav.nextStep());
  now(() => nav.nextStep());
  expect(where()).toEqual(['tour', 2]);
  await thenBack(() => nav.close());
  expect(where()).toEqual(['menu', 0]);
  await thenBack(() => nav.close());
});

it('closeAll() goes to the unit, and on to another layer when asked', async () => {
  now(() => nav.open('menu'));
  now(() => nav.open('tour'));
  await thenBack(() => nav.closeAll('hunt'));
  expect(where()).toEqual(['hunt', 0]);
  await thenBack(() => nav.closeAll());
  expect(where()).toEqual([null, 0]);
});

it('a layer shown at launch closes to the unit without leaving the page', () => {
  now(() => nav.start('landing'));
  expect(where()).toEqual(['landing', 0]);
  now(() => nav.close());
  expect(where()).toEqual([null, 0]);
});
