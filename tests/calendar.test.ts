import test from 'node:test';
import assert from 'node:assert/strict';
import { gregorianDateFromNepali, shiftNepaliMonth, toNepali } from '../src/utils/calendar';

test('Nepali month start converts to the requested month and year', () => {
  const date = gregorianDateFromNepali(2083, 7, 1);
  assert.deepEqual(toNepali(date), { year: 2083, month: 7, day: 1 });
});

test('Nepali month navigation crosses the year boundary', () => {
  assert.deepEqual(shiftNepaliMonth(2083, 11, 1), { year: 2084, month: 0 });
  assert.deepEqual(shiftNepaliMonth(2084, 0, -1), { year: 2083, month: 11 });
});
