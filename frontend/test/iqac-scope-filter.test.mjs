import test from 'node:test';
import assert from 'node:assert/strict';
import { filterRecordsByScope, matchesAcademicYear, matchesDepartment } from '../src/utils/iqacScopeFilter.js';

test('a stated session wins over the date the record was entered', () => {
  const record = { academic_year: '2026-27', year: '2026', metadata: { created_at: '2026-12-26' } };
  assert.equal(matchesAcademicYear(record, '2026-27'), true);
  assert.equal(matchesAcademicYear(record, '2025-26'), false);
  assert.equal(matchesAcademicYear({ academic_year: '2026-2027' }, '2026-27'), true);
});

test('records without a session still fall back to their dates', () => {
  assert.equal(matchesAcademicYear({ start_date: '2026-09-05' }, '2026-27'), true);
  assert.equal(matchesAcademicYear({ department_id: 'CSE' }, '2026-27'), true);
});

test('faculty profiles are matched by their department', () => {
  const profile = { faculty_id: 'F1', professional_info: { department: 'CSE' } };
  assert.equal(matchesDepartment(profile, 'CSE'), true);
  assert.equal(matchesDepartment(profile, 'ECE'), false);
  assert.equal(filterRecordsByScope([profile], { departmentId: 'CSE', academicYear: 'All' }).length, 1);
});
