import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { createServer } from 'vite';

Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: () => null } });
Object.defineProperty(globalThis, 'document', { configurable: true, value: { title: '' } });
const vite = await createServer({ server: { middlewareMode: true, hmr: false } });
after(() => vite.close());

test('the terms warn that declaring a false gender can lead to a suspension', async () => {
  const { default: TermsScreen } = await vite.ssrLoadModule('/src/presentation/legal/TermsScreen.tsx');
  const html = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(TermsScreen)));

  assert.match(html, /Preferencias de viaje y género/);
  assert.match(html, /chofer mujer/);
  assert.match(html, /suspensión de la cuenta/);
});
