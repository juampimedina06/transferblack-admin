import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createServer } from 'vite';

Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: () => null } });
const vite = await createServer({ server: { middlewareMode: true, hmr: false } });
after(() => vite.close());

test('shows stars, saved comments, and tags for the selected driver only', async () => {
  const { DriverReviewsCard } = await vite.ssrLoadModule('/src/presentation/drivers/components/DriverDetail/DriverReviewsCard.tsx');
  const queryClient = new QueryClient();
  const date = '2026-10-23T12:00:00Z';
  queryClient.setQueryData(['driver-reviews', 'driver-a', 1], {
    data: [
      { id: 'a', rating: 5, comment: '<b>Buen viaje</b>', tags: ['punctuality'], createdAt: date },
      { id: 'b', rating: 4, comment: null, tags: [], createdAt: date },
    ],
    pagination: { page: 1, pageSize: 10, totalCount: 11, totalPages: 2 },
  });
  queryClient.setQueryData(['driver-reviews', 'driver-b', 1], {
    data: [{ id: 'c', rating: 1, comment: 'Comentario de otro chofer', tags: [], createdAt: date }],
    pagination: { page: 1, pageSize: 10, totalCount: 1, totalPages: 1 },
  });
  const html = renderToStaticMarkup(createElement(QueryClientProvider, { client: queryClient },
    createElement(DriverReviewsCard, { driverId: 'driver-a' }),
  ));
  assert.match(html, /5 de 5 estrellas/);
  assert.match(html, /4 de 5 estrellas/);
  assert.match(html, /&lt;b&gt;Buen viaje&lt;\/b&gt;/);
  assert.match(html, /Puntualidad/);
  assert.match(html, /Página 1 de 2/);
  assert.doesNotMatch(html, /Comentario de otro chofer/);
});
