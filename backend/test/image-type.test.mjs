// Run: npm test   (no database needed)
import test from 'node:test';
import assert from 'node:assert/strict';
import { detectImageType } from '../src/utils/image-type.util.js';

test('photos are recognised by content, not by name', () => {
  assert.equal(detectImageType(Buffer.from('89504e470d0a1a0a0000', 'hex')), 'image/png');
  assert.equal(detectImageType(Buffer.from('ffd8ffe000104a46', 'hex')), 'image/jpeg');
  assert.equal(detectImageType(Buffer.from('RIFF\x10\x00\x00\x00WEBPVP8 ', 'latin1')), 'image/webp');
  assert.equal(detectImageType(Buffer.from('just some text')), null);
  assert.equal(detectImageType(Buffer.from('RIFF\x10\x00\x00\x00WAVE', 'latin1')), null);
  assert.equal(detectImageType(Buffer.alloc(0)), null);
});
