import test from 'node:test';
import assert from 'node:assert/strict';
import { groupFields, isChipField, sentenceTitle } from '../src/utils/formLayout.js';

test('grouping keeps every field exactly once', () => {
    const fields = ['text', 'select', 'number', 'date', 'monthYear', 'file', 'objectList', 'textarea', undefined].map((type, i) => ({ type, key: `k${i}` }))
        .concat({ key: 'remarks' }, { key: 'academic_year', type: 'select' }, { accessor: 'doc', type: 'hyperlink', fileKey: 'doc' });
    const grouped = groupFields(fields).flatMap((g) => g.fields);
    assert.equal(grouped.length, fields.length);
    assert.equal(new Set(grouped).size, fields.length);
});

test('a saved value that is not in the list keeps the dropdown, so it stays visible', () => {
    const f = { type: 'select', key: 'mode', options: ['Online', 'Offline'] };
    assert.equal(isChipField(f, 'Online'), true);
    assert.equal(isChipField(f, 'Blended'), false);
});

test('capital titles become sentence case', () => {
    assert.equal(sentenceTitle('1.2. RESEARCH PAPERS IN JOURNALS'), '1.2. Research papers in journals');
    assert.equal(sentenceTitle('3. DETAILS OF PHD SUPERVISION'), '3. Details of PhD supervision');
    assert.equal(sentenceTitle('Already fine'), 'Already fine');
});
