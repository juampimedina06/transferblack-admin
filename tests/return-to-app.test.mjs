import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

function loadReturnToAppUtils() {
  const filePath = path.resolve('src/presentation/payments/returnToApp.utils.ts');
  const source = fs.readFileSync(filePath, 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  });
  const mod = { exports: {} };
  const fn = new Function('exports', 'module', outputText);
  fn(mod.exports, mod);
  return mod.exports;
}

const { buildReturnToAppTarget } = loadReturnToAppUtils();

test('app=driver builds transferblackconductor://wallet preserving all query params', () => {
  const params = new URLSearchParams(
    'app=driver&flow=debt-payment&collection_status=approved&payment_id=123456&external_reference=debt-ref-1&status=approved',
  );
  const result = buildReturnToAppTarget(params);

  assert.equal(result.isDriverApp, true);
  assert.equal(result.buttonLabel, 'Volver a TransferBlack Conductor');
  assert.equal(result.outcome, 'approved');
  assert.ok(result.deepLink.startsWith('transferblackconductor://wallet?'));

  const parsedQuery = new URLSearchParams(result.deepLink.split('?')[1]);
  assert.equal(parsedQuery.get('app'), 'driver');
  assert.equal(parsedQuery.get('flow'), 'debt-payment');
  assert.equal(parsedQuery.get('collection_status'), 'approved');
  assert.equal(parsedQuery.get('payment_id'), '123456');
  assert.equal(parsedQuery.get('external_reference'), 'debt-ref-1');
  assert.equal(parsedQuery.get('status'), 'approved');
});

test('without app param keeps passenger deep link transferblack-passenger://payment-return', () => {
  const params = new URLSearchParams(
    'trip_id=trip-99&collection_status=pending&payment_id=777&ignored_param=foo',
  );
  const result = buildReturnToAppTarget(params);

  assert.equal(result.isDriverApp, false);
  assert.equal(result.buttonLabel, 'Abrir la app');
  assert.equal(result.outcome, 'pending');
  assert.ok(result.deepLink.startsWith('transferblack-passenger://payment-return?'));

  const parsedQuery = new URLSearchParams(result.deepLink.split('?')[1]);
  assert.equal(parsedQuery.get('trip_id'), 'trip-99');
  assert.equal(parsedQuery.get('collection_status'), 'pending');
  assert.equal(parsedQuery.get('payment_id'), '777');
  assert.equal(parsedQuery.get('ignored_param'), null);
});
