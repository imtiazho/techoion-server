import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateCompatibility } from '../src/services/compatibility.js';

const rules = [{ leftType: 'cpu', rightType: 'motherboard', leftKey: 'Socket', rightKey: 'Socket', label: 'Sockets must match.' }];
test('matching sockets are compatible', () => {
  const parts = [{ componentType: 'cpu', specifications: { Socket: 'AM5' } }, { componentType: 'motherboard', specifications: { Socket: 'am5' } }];
  assert.deepEqual(evaluateCompatibility(parts, rules), []);
});
test('different sockets produce an issue', () => {
  const parts = [{ componentType: 'cpu', specifications: { Socket: 'AM5' } }, { componentType: 'motherboard', specifications: { Socket: 'LGA1700' } }];
  assert.equal(evaluateCompatibility(parts, rules)[0].message, 'Sockets must match.');
});
test('missing parts do not trigger a rule', () => {
  assert.deepEqual(evaluateCompatibility([], rules), []);
});
