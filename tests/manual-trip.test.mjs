import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createServer } from 'vite';

// Load the actual action and intercept Axios before it can make a network request.
const vite = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false } });
after(() => vite.close());
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: () => null } });
const { createManualTrip } = await vite.ssrLoadModule('/src/core/trips/actions/createManualTrip.action.ts');
const { adminApi } = await vite.ssrLoadModule('/src/core/api/adminApi.ts');
let request;
const result = { trip_id: 'trip-1', public_code: 'TEST' };
adminApi.defaults.adapter = async (config) => {
  request = { url: config.url, method: config.method, body: JSON.parse(config.data) };
  return { data: { data: result }, status: 201, config, headers: {} };
};

const origin = { address: 'Origin', place_id: 'origin', lat: -31.4, lng: -64.1 };
const first = { address: 'First stop', place_id: 'first', lat: -31.5, lng: -64.2 };
const second = { address: 'Manual stop', lat: -31.6, lng: -64.3 };
const destination = { address: 'Destination', place_id: 'destination', lat: -31.7, lng: -64.4 };
const input = { passengerUserId: 'passenger-1', origin, destination };
const directBody = {
  passenger_user_id: input.passengerUserId,
  origin: { address_text: 'Origin', place_id: 'origin', latitude: -31.4, longitude: -64.1 },
  destination: { address_text: 'Destination', place_id: 'destination', latitude: -31.7, longitude: -64.4 },
};

test('a direct trip keeps the existing request and response', async () => {
  assert.deepEqual(await createManualTrip(input), result);
  assert.deepEqual(request, { url: '/admin/trips', method: 'post', body: directBody });
});

test('a manual trip sends intermediate stops in travel order', async () => {
  assert.deepEqual(await createManualTrip({ ...input, stops: [second, first] }), result);
  assert.deepEqual(request, {
    url: '/admin/trips', method: 'post', body: {
      ...directBody,
      stops: [
        { address_text: 'Manual stop', place_id: 'manual:-31.6,-64.3', latitude: -31.6, longitude: -64.3 },
        { address_text: 'First stop', place_id: 'first', latitude: -31.5, longitude: -64.2 },
      ],
    },
  });
});

test('a manual trip forwards service_type_code when selected', async () => {
  assert.deepEqual(await createManualTrip({ ...input, serviceTypeCode: 'standard' }), result);
  assert.deepEqual(request, {
    url: '/admin/trips',
    method: 'post',
    body: {
      ...directBody,
      service_type_code: 'standard',
    },
  });
});
