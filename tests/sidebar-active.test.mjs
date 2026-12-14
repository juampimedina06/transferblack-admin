import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { createServer } from 'vite';

Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: () => null } });
const vite = await createServer({ server: { middlewareMode: true, hmr: false } });
after(() => vite.close());

/** Etiquetas de los items del menu marcados como pagina actual en esa ruta. */
const activeItems = async (path) => {
  const { Sidebar } = await vite.ssrLoadModule('/src/presentation/components/layout/Sidebar.tsx');
  const html = renderToStaticMarkup(
    createElement(QueryClientProvider, { client: new QueryClient() },
      createElement(MemoryRouter, { initialEntries: [path] },
        createElement(Sidebar, { isOpen: true, onClose: () => {} }))),
  );
  return [...html.matchAll(/<a [^>]*aria-current="page"[^>]*>[\s\S]*?<span class="truncate">([^<]+)<\/span>/g)].map((m) => m[1]);
};

test('validar genero marks only its own item, not Conductores', async () => {
  assert.deepEqual(await activeItems('/conductores/validar-genero'), ['Validar género']);
});

test('reportes de genero marks only its own item, not Pasajeros', async () => {
  assert.deepEqual(await activeItems('/pasajeros/reportes-genero'), ['Reportes de género']);
});

test('a driver or passenger detail still marks its list item', async () => {
  assert.deepEqual(await activeItems('/conductores/abc-123'), ['Conductores']);
  assert.deepEqual(await activeItems('/pasajeros/abc-123'), ['Pasajeros']);
  assert.deepEqual(await activeItems('/conductores'), ['Conductores']);
});
