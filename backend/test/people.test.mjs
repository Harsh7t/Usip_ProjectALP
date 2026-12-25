// Run: npm test   (no database needed)
import test from 'node:test';
import assert from 'node:assert/strict';
import { mergePeople, normalizeFaculty, normalizeStudents, parseList } from '../src/utils/people.util.js';

test('external faculty are kept, without passing their details off as a faculty ID', () => {
  assert.deepEqual(
    normalizeFaculty([
      { author_type: 'Internal', faculty_id: 'FAC_1' },
      { member_type: 'External', name: 'A. Guest', emp_code: 'IIT Delhi' }
    ]),
    [
      { author_type: 'Internal', faculty_id: 'FAC_1' },
      { member_type: 'External', name: 'A. Guest', emp_code: 'IIT Delhi' }
    ]
  );
});

test('students entered by name and roll number are kept', () => {
  assert.deepEqual(normalizeStudents('[{"name":"Riya","roll_no":"2K22/1"}]'), [
    { name: 'Riya', roll_no: '2K22/1', student_id: '2K22/1' }
  ]);
});

test('plain IDs, duplicates and blank rows are handled', () => {
  assert.deepEqual(normalizeFaculty(['FAC_1', { faculty_id: 'FAC_1' }, {}, null, { name: ' ' }]), [{ faculty_id: 'FAC_1' }]);
  assert.deepEqual(parseList('not json'), []);
  assert.deepEqual(parseList(undefined), []);
});

test('two external people with the same name but different details both stay', () => {
  const people = [
    { author_type: 'External', name: 'R. Kumar', emp_code: 'IIT' },
    { author_type: 'External', name: 'R. Kumar', emp_code: 'NIT' }
  ];
  assert.equal(normalizeFaculty(people).length, 2);
});

test('merging adds only people who are not already listed', () => {
  const existing = [{ faculty_id: 'FAC_1' }, { author_type: 'External', name: 'A. Guest' }];
  const incoming = [{ faculty_id: 'FAC_1' }, { author_type: 'External', name: 'a. guest' }, { faculty_id: 'FAC_2' }];
  assert.deepEqual(mergePeople(existing, incoming), [{ faculty_id: 'FAC_2' }]);
});
