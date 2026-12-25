// Run: npm test   (no database needed)
import test from 'node:test';
import assert from 'node:assert/strict';
import { isbnMatcher, normalizeIsbn } from '../src/utils/isbn.util.js';

test('an ISBN matches with or without dashes', () => {
  assert.equal(normalizeIsbn('978-3-16-148410-X'), normalizeIsbn('978 316148410x'));
  assert.match('9783161484100', isbnMatcher('978-3-16-148410-0'));
  assert.match('978-3-16-148410-0', isbnMatcher('9783161484100'));
});

test('different or empty ISBNs do not match', () => {
  assert.doesNotMatch('97831614841001', isbnMatcher('978-3-16-148410-0'));
  assert.doesNotMatch('9783161484101', isbnMatcher('978-3-16-148410-0'));
  assert.equal(isbnMatcher('-'), undefined);
  assert.equal(isbnMatcher(''), undefined);
});
