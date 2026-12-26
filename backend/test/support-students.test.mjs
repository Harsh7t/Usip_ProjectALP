import test from 'node:test';
import assert from 'node:assert/strict';
import { StudentActivity } from '../src/models/studentActivity.model.js';
import { toFormStudents, toStoredStudents } from '../src/data-access/student_financial_support_events.data-access.js';

test('student name and roll number survive saving and reading back', () => {
  const typed = [{ name: 'Aarav Mehta', roll_no: '2K26/01', amount: 500, pan_no: 'X' }];
  const saved = new StudentActivity({ students_supported: toStoredStudents(typed) }).toObject();
  const [shown] = toFormStudents(saved.students_supported);
  assert.equal(shown.name, 'Aarav Mehta');
  assert.equal(shown.roll_no, '2K26/01');
  assert.equal(shown.amount, 500);
  // Editing sends the shown row back with a new roll number.
  assert.equal(toStoredStudents([{ ...shown, roll_no: '2K26/02' }])[0].student_id, '2K26/02');
});
