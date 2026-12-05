import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateSettlement } from '../src/domain/settlement';

const members = [
  { id: 1, name: 'Sumit' }, { id: 2, name: 'Prabhat' },
  { id: 3, name: 'Kiran' }, { id: 4, name: 'Sagar' },
];

function sum(values: number[]) { return values.reduce((sum, value) => sum + value, 0); }

test('four members with different contributions', () => {
  const result = calculateSettlement(members, { 1: 1000000, 2: 200000, 3: 600000, 4: 200000 }, 2000000);
  assert.equal(result.totalExpensePaisa, 2000000);
  assert.equal(sum(result.balances.map((balance) => balance.balancePaisa)), 0);
  assert.equal(sum(result.transfers.map((transfer) => transfer.amountPaisa)), 600000);
});

test('equal contributions produce no transfers', () => {
  const result = calculateSettlement(members, { 1: 250000, 2: 250000, 3: 250000, 4: 250000 }, 1000000);
  assert.deepEqual(result.transfers, []);
  assert.equal(result.balances.every((balance) => balance.balancePaisa === 0), true);
});

test('one member pays everything', () => {
  const result = calculateSettlement(members, { 1: 100000, 2: 0, 3: 0, 4: 0 }, 100000);
  assert.equal(result.transfers.length, 3);
  assert.equal(sum(result.transfers.map((transfer) => transfer.amountPaisa)), 75000);
});

test('unequal division allocates every paisa', () => {
  const result = calculateSettlement(members, { 1: 101, 2: 0, 3: 0, 4: 0 }, 101);
  assert.equal(sum(result.balances.map((balance) => balance.fairSharePaisa)), 101);
  assert.equal(sum(result.balances.map((balance) => balance.balancePaisa)), 0);
});

test('decimal paisa-style contributions remain exact', () => {
  const result = calculateSettlement(members, { 1: 125105, 2: 125105, 3: 125105, 4: 125105 }, 500420);
  assert.equal(result.equalSharePaisa, 125105);
  assert.equal(result.transfers.length, 0);
});

test('zero-expense month has no transfers', () => {
  const result = calculateSettlement(members, {}, 0);
  assert.equal(result.totalExpensePaisa, 0);
  assert.deepEqual(result.transfers, []);
  assert.equal(result.balances.every((balance) => balance.fairSharePaisa === 0), true);
});
