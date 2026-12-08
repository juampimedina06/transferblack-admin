import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const vite = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false } });
after(() => vite.close());
const range = await vite.ssrLoadModule('/src/presentation/trips/periodSummary/periodRange.ts');
const fmt = await vite.ssrLoadModule('/src/presentation/trips/periodSummary/periodSummaryFormat.ts');

test('el mes por defecto es el anterior', () => {
  assert.deepEqual(range.defaultMonth(new Date(2026, 11, 8)), { month: 11, year: 2026 });
  assert.deepEqual(range.defaultMonth(new Date(2026, 0, 15)), { month: 12, year: 2025 });
});

test('rango de un mes, incluido febrero bisiesto', () => {
  assert.deepEqual(range.monthRange(11, 2026), { from: '2026-11-01', to: '2026-11-30' });
  assert.deepEqual(range.monthRange(2, 2024), { from: '2024-02-01', to: '2024-02-29' });
  assert.deepEqual(range.monthRange(2, 2026), { from: '2026-02-01', to: '2026-02-28' });
  assert.deepEqual(range.monthRange(12, 2026), { from: '2026-12-01', to: '2026-12-31' });
});

test('semana de lunes a domingo', () => {
  assert.deepEqual(range.weekRange('2026-12-09'), { from: '2026-12-07', to: '2026-12-13' }); // miercoles
  assert.deepEqual(range.weekRange('2026-12-07'), { from: '2026-12-07', to: '2026-12-13' }); // lunes
  assert.deepEqual(range.weekRange('2026-12-13'), { from: '2026-12-07', to: '2026-12-13' }); // domingo
});

test('la semana cruza mes y anio', () => {
  assert.deepEqual(range.weekRange('2026-12-31'), { from: '2026-12-28', to: '2027-01-03' });
  assert.deepEqual(range.weekRange('2026-03-01'), { from: '2026-02-23', to: '2026-03-01' });
  assert.deepEqual(range.weekRange('2024-03-01'), { from: '2024-02-26', to: '2024-03-03' });
});

test('validacion del rango personalizado', () => {
  assert.equal(range.validateRange('2026-11-01', '2026-11-30'), null);
  assert.equal(range.validateRange('2026-01-01', '2026-12-31'), null); // 365 dias
  assert.equal(range.validateRange('2024-01-01', '2024-12-31'), null); // 366 dias
  assert.match(range.validateRange('', '2026-11-30'), /fechas/i);
  assert.match(range.validateRange('2026-11-30', '2026-11-01'), /anterior|posterior|desde/i);
  assert.match(range.validateRange('2025-01-01', '2026-01-02'), /366/);
});

test('etiquetas de medio de pago', () => {
  assert.equal(fmt.paymentMethodLabel('account_money'), 'Mercado Pago');
  assert.equal(fmt.paymentMethodLabel('cash'), 'Efectivo');
  assert.equal(fmt.paymentMethodLabel('voucher'), 'Voucher');
  assert.equal(fmt.paymentMethodLabel('corporate'), 'Empresa (saldo prepago)');
  assert.equal(fmt.paymentMethodLabel(null), 'Sin pago');
});

test('dinero es-AR con 2 decimales', () => {
  assert.equal(fmt.formatMoney('1234.5'), '$ 1.234,50');
  assert.equal(fmt.formatMoney('0.00'), '$ 0,00');
  assert.equal(fmt.formatMoney('1234567.891'), '$ 1.234.567,89');
});
