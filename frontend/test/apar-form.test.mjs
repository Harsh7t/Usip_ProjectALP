// Run: npm test   (no browser or backend needed)
import test from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeNumberInput, sanitizeSerialNumber, isSerialNumberField } from '../src/utils/aparInput.util.js';
import { getReportOwner, isInternalExportField } from '../src/utils/exportRecord.util.js';
import { getCurrentAcademicYear } from '../src/utils/academicYears.js';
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

test('printed reports hide database IDs but keep IDs people use', () => {
  assert.ok(isInternalExportField('_id', 'x'));
  assert.ok(isInternalExportField('id', '6b2eb4cfafb260d3c11a71b8'));
  assert.ok(isInternalExportField('paper_id', '3f2504e0-4f89-41d3-9a0c-0305e82c3301'));
  assert.ok(isInternalExportField('visit_id', 'VIS-1766700000000-3f2504e0-4f89-41d3-9a0c-0305e82c3301'));
  for (const [key, value] of [['faculty_id', 'FAC_PAWAN'], ['department_id', 'CSE'], ['membership_id', 'IEEE-1234'], ['title', '6b2eb4cfafb260d3c11a71b8']]) {
    assert.equal(isInternalExportField(key, value), false, key);
  }
});

test('the academic year does not move on 1 January', () => {
  assert.equal(getCurrentAcademicYear(new Date('2027-01-05T06:00:00Z')), '2026-27');
  assert.equal(getCurrentAcademicYear(new Date('2027-07-01T06:00:00Z')), '2027-28');
});

test("an officer's export names the faculty member under review, not the officer", () => {
  const officer = { faculty_id: 'REV_OFFICER' };
  assert.deepEqual(getReportOwner({ faculty_id: 'FAC_PAWAN', ay: '2026-27' }, officer, '2025-26'), { facultyId: 'FAC_PAWAN', ay: '2026-27' });
  assert.deepEqual(getReportOwner(null, { teacherId: 'FAC_GUNJAN', id: 'x' }, '2026-27'), { facultyId: 'FAC_GUNJAN', ay: '2026-27' });
  assert.deepEqual(getReportOwner(null, null, ''), { facultyId: '', ay: '' });
});
