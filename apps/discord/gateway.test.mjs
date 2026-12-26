import test from 'node:test';
import assert from 'node:assert/strict';
import { gatewayReconnectDelay } from './gateway.mjs';

test('uses bounded exponential gateway reconnect delays with jitter', () => {
  assert.equal(gatewayReconnectDelay(0, () => 0), 750);
  assert.equal(gatewayReconnectDelay(1, () => 0), 1500);
  assert.equal(gatewayReconnectDelay(6, () => 0), 45_000);
  assert.equal(gatewayReconnectDelay(99, () => 1), 75_000);
});
