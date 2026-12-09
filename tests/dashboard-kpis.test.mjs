import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const vite = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false } });
after(() => vite.close());
const info = await vite.ssrLoadModule('/src/presentation/dashboard/kpiInfo.ts');
const fmt = await vite.ssrLoadModule('/src/presentation/dashboard/kpiFormat.ts');
const schema = await vite.ssrLoadModule('/src/core/dashboard/interfaces/dashboard-stats.interface.ts');

const MONEY_CARDS = [
  'Facturación bruta',
  'Ganancia Transfer Black',
  'Dinero ingresado',
  'Ganancia cobrada',
  'Deuda de choferes',
  'Reembolsos del período',
];

test('hay texto de ayuda para cada tarjeta de dinero', () => {
  for (const title of MONEY_CARDS) {
    assert.ok(info.KPI_INFO[title] && info.KPI_INFO[title].length > 40, title);
  }
});

test('textos de ayuda exactos en los puntos clave', () => {
  assert.match(info.KPI_INFO['Facturación bruta'], /^Suma de la tarifa de todos los viajes completados/);
  assert.match(info.KPI_INFO['Deuda de choferes'], /no depende del período elegido\.$/);
  assert.match(info.KPI_INFO['Reembolsos del período'], /reclamos que todavía esperan una resolución\.$/);
});

test('los montos aproximados lo aclaran', () => {
  for (const title of ['Facturación bruta', 'Ganancia Transfer Black', 'Dinero ingresado', 'Ganancia cobrada']) {
    const text = info.KPI_INFO[title];
    assert.ok(/aproximado|No descuenta reembolsos ni comisiones de Mercado Pago/.test(text), title);
  }
  for (const title of ['Ganancia Transfer Black', 'Dinero ingresado', 'Ganancia cobrada']) {
    assert.match(info.KPI_INFO[title], /Monto aproximado/);
  }
});

test('un campo faltante se muestra como raya', () => {
  assert.equal(fmt.formatKpiMoney(undefined), '—');
  assert.equal(fmt.formatKpiMoney(null), '—');
  assert.equal(fmt.formatKpiMoney(Number.NaN), '—');
  assert.equal(fmt.formatKpiCount(undefined), '—');
  assert.match(fmt.formatKpiMoney(1234.5), /1\.234,50/);
  assert.match(fmt.formatKpiMoney(0), /0,00/);
});

test('desglose de dinero ingresado: reembolsos restan, el resto suma', () => {
  const rows = fmt.buildIngresoBreakdown({
    total: 100, mercadoPago: 150, reembolsos: 70, cobrosDeudaChoferes: 10, cargasEmpresas: 10,
  });
  assert.deepEqual(rows.map((r) => r.label), [
    'Mercado Pago', 'Reembolsos', 'Cobros de deuda de choferes', 'Cargas de empresas',
  ]);
  assert.deepEqual(rows.map((r) => r.sign), ['+', '−', '+', '+']);
  assert.match(rows[1].value, /70,00/);
  assert.doesNotMatch(rows[1].value, /-/);
});

test('desglose sin datos del backend viejo', () => {
  const rows = fmt.buildIngresoBreakdown(undefined);
  assert.equal(rows.length, 4);
  assert.ok(rows.every((r) => r.value === '—'));
});

test('el esquema tolera backend viejo y toma los campos nuevos', () => {
  const old = schema.DashboardStatsSchema.parse({ totalViajes: 1, facturacionBruta: 10 });
  assert.equal(old.dineroIngresado, undefined);
  assert.equal(old.gananciaCobrada, undefined);
  assert.equal(old.deudaChoferes, undefined);
  assert.equal(old.reembolsos, undefined);
  const fresh = schema.DashboardStatsSchema.parse({
    gananciaCobrada: 5,
    dineroIngresado: { total: 1, mercadoPago: 2, reembolsos: 3, cobrosDeudaChoferes: 4, cargasEmpresas: 5 },
    deudaChoferes: { total: 9, choferes: 2 },
    reembolsos: { cantidad: 1, monto: 3, reclamosPendientes: 4 },
  });
  assert.equal(fresh.gananciaCobrada, 5);
  assert.equal(fresh.dineroIngresado.total, 1);
  assert.equal(fresh.deudaChoferes.choferes, 2);
  assert.equal(fresh.reembolsos.reclamosPendientes, 4);
});

test('plurales de caption', () => {
  assert.equal(fmt.pluralize(1, 'chofer', 'choferes'), '1 chofer');
  assert.equal(fmt.pluralize(2, 'chofer', 'choferes'), '2 choferes');
  assert.equal(fmt.pluralize(undefined, 'chofer', 'choferes'), '—');
});
