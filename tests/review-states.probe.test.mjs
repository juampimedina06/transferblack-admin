import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createServer } from 'vite';

Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: () => null } });
const vite = await createServer({ server: { middlewareMode: true, hmr: false } });
after(() => vite.close());

test('renders pending, error, empty and ordered review states', async () => {
  const { DriverReviewsCard } = await vite.ssrLoadModule('/src/presentation/drivers/components/DriverDetail/DriverReviewsCard.tsx');
  const driverId = 'driver-probe';
  const queryKey = ['driver-reviews', driverId, 1];
  const client = new QueryClient({ defaultOptions: { queries: { retryOnMount: false } } });
  const render = () => renderToStaticMarkup(createElement(QueryClientProvider, { client }, createElement(DriverReviewsCard, { driverId })));
  assert.match(render(), /role="status">Cargando reseñas/);
  client.getQueryCache().find({ queryKey }).setState({ status: 'error', error: new Error('internal detail') });
  const error = render();
  assert.match(error, /role="alert">No se pudieron cargar las reseñas/);
  assert.match(error, /Reintentar/);
  assert.doesNotMatch(error, /internal detail/);
  client.setQueryData(queryKey, { data: [], pagination: { page: 1, totalCount: 0, totalPages: 0 } });
  const empty = render();
  assert.match(empty, /todavía no recibió reseñas/);
  assert.doesNotMatch(empty, /Paginación de reseñas/);
  client.setQueryData(queryKey, {
    data: [
      { id: 'latest', rating: 1, comment: 'Newest & punctuation', tags: ['new_tag'], createdAt: '2026-11-02T00:00:00Z' },
      { id: 'older', rating: 5, comment: null, tags: [], createdAt: '2026-11-01T00:00:00Z' },
    ],
    pagination: { page: 1, totalCount: 11, totalPages: 2 },
  });
  const list = render();
  assert.match(list, /1 de 5 estrellas[\s\S]*Newest &amp; punctuation[\s\S]*new_tag[\s\S]*5 de 5 estrellas/);
  assert.match(list, /disabled=""[^>]*><span>Anterior/);
  assert.match(list, /Página 1 de 2/);
});
