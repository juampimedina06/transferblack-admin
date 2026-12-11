import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { createServer } from 'vite';

Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: () => null } });
const vite = await createServer({ server: { middlewareMode: true, hmr: false } });
after(() => vite.close());

const queueDriver = {
  driver_id: 'driver-1',
  full_name: 'Ana Pérez',
  gender: 'FEMENINO',
  approval_status: 'pending',
  created_at: '2026-10-23T12:00:00Z',
  dni: { document_id: 'doc-1', file_url: 'https://cdn.example.com/dni.jpg?sig=abc', status: 'pending' },
};

const renderCard = async (driver) => {
  const { GenderQueueCard } = await vite.ssrLoadModule('/src/presentation/genderVerification/components/GenderQueueCard.tsx');
  return renderToStaticMarkup(createElement(MemoryRouter, null,
    createElement(GenderQueueCard, { driver, onValidate: () => {}, onSkip: () => {} }),
  ));
};

const stubPatch = async (response) => {
  const { adminApi } = await vite.ssrLoadModule('/src/core/api/adminApi.ts');
  const calls = [];
  const original = adminApi.patch;
  adminApi.patch = async (url, body) => {
    calls.push({ url, body });
    return { data: { data: response } };
  };
  return { calls, restore: () => { adminApi.patch = original; } };
};

test('queue card shows the declared gender, the DNI and the one-click buttons', async () => {
  const html = await renderCard(queueDriver);
  assert.match(html, /Ana Pérez/);
  assert.match(html, /Femenino/);
  assert.match(html, /https:\/\/cdn\.example\.com\/dni\.jpg/);
  assert.match(html, /Coincide/);
  assert.match(html, /No coincide/);
  assert.match(html, /href="\/conductores\/driver-1"/);
});

test('queue card cannot validate a driver without DNI', async () => {
  const html = await renderCard({ ...queueDriver, dni: null });
  assert.match(html, /todavía no subió el DNI/);
  assert.match(html, /<button[^>]*disabled[^>]*>.*?Coincide/s);
});

test('validating sends the displayed gender; removing sends only verified:false', async () => {
  const { setDriverGenderVerification } = await vite.ssrLoadModule('/src/core/drivers/actions/setDriverGenderVerification.action.ts');
  const stub = await stubPatch({ driver_id: 'driver-1', gender: 'FEMENINO', gender_verified_at: null, gender_verified_by: null });
  try {
    await setDriverGenderVerification('driver-1', { verified: true, gender: 'FEMENINO' });
    await setDriverGenderVerification('driver-1', { verified: false });
  } finally {
    stub.restore();
  }
  assert.deepEqual(stub.calls, [
    { url: '/admin/drivers/driver-1/gender-verification', body: { verified: true, gender: 'FEMENINO' } },
    { url: '/admin/drivers/driver-1/gender-verification', body: { verified: false } },
  ]);
});

test('suspending a passenger sends the reason; reactivating sends only the status', async () => {
  const { updatePassengerStatus } = await vite.ssrLoadModule('/src/core/passengers/actions/updatePassengerStatus.action.ts');
  const stub = await stubPatch({ passenger_id: 'p-1', status: 'blocked', suspension: null });
  try {
    const result = await updatePassengerStatus('p-1', { status: 'blocked', reason: 'Reportes reiterados' });
    assert.equal(result.passenger_id, 'p-1');
    await updatePassengerStatus('p-1', { status: 'active' });
  } finally {
    stub.restore();
  }
  assert.deepEqual(stub.calls, [
    { url: '/admin/passengers/p-1/status', body: { status: 'blocked', reason: 'Reportes reiterados' } },
    { url: '/admin/passengers/p-1/status', body: { status: 'active' } },
  ]);
});

const renderSuspendModal = async (activeTrip) => {
  const { SuspendPassengerModal } = await vite.ssrLoadModule('/src/presentation/passengers/components/SuspendPassengerModal.tsx');
  return renderToStaticMarkup(createElement(SuspendPassengerModal, {
    isOpen: true,
    passengerName: 'Ana Pérez',
    activeTrip,
    onClose: () => {},
    onSubmit: () => {},
  }));
};

test('the suspend modal warns when the passenger has a trip in progress', async () => {
  const html = await renderSuspendModal({ id: 'trip-1', status: 'in_progress' });

  assert.match(html, /Tiene un viaje en curso/);
  assert.match(html, /En viaje/);
  assert.match(html, /no cancela el viaje/);
});

test('the suspend modal shows no trip warning without a trip in progress', async () => {
  const html = await renderSuspendModal(null);

  assert.doesNotMatch(html, /Tiene un viaje en curso/);
});
