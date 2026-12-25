// Run: npm test   (no browser or backend needed)
import test from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeNumberInput, sanitizeSerialNumber, isSerialNumberField } from '../src/utils/aparInput.util.js';
import { getStepStorageKey, parseSavedStep } from '../src/utils/aparStep.util.js';

test('decimal fields keep their decimal point', () => {
  assert.equal(sanitizeNumberInput('impact_factor', '4.2'), '4.2');
  for (const key of ['total_amount_sanctioned', 'total_amount_used_this_year', 'grant_amount', 'amount_for_funding', 'revenue_generated', 'monetary_value']) {
    assert.equal(sanitizeNumberInput(key, '1500.50'), '1500.50', key);
  }
  assert.equal(sanitizeNumberInput('impact_factor', '4.2.1'), '4.21');
  assert.equal(sanitizeNumberInput('grant_amount', '1,50,000'), '150000');
});

test('whole-number fields never merge the fraction into the number', () => {
  assert.equal(sanitizeNumberInput('volume', '4.2'), '4');
  assert.equal(sanitizeNumberInput('number_of_posts', '12'), '12');
});

test('ISSN and ISBN keep their dashes', () => {
  assert.equal(sanitizeSerialNumber('1234-567X'), '1234-567X');
  assert.ok(isSerialNumberField('isbn_number'));
  assert.ok(!isSerialNumberField('sanction_number'));
});

test('a saved step is not shared between users, roles or years', () => {
  const key = getStepStorageKey('a', 'Officer (Graded)', '2026-27');
  assert.notEqual(key, getStepStorageKey('b', 'Officer (Graded)', '2026-27'));
  assert.notEqual(key, getStepStorageKey('a', 'Reporting Officer', '2026-27'));
  assert.notEqual(key, getStepStorageKey('a', 'Officer (Graded)', '2025-26'));
});

test('an out-of-range or missing step falls back to step 1', () => {
  assert.equal(parseSavedStep('3', 5), 3);
  for (const bad of ['6', '0', null, 'x']) assert.equal(parseSavedStep(bad, 5), 1);
});
