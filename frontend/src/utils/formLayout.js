// How a list of field settings is laid out in the entry forms of both portals.
// IQAC fields use accessor/header, APAR fields use key/label.
const keyOf = (f) => f.key || f.accessor || '';
export const optionValue = (o) => (o && typeof o === 'object' ? o.value : o);
export const optionLabel = (o) => (o && typeof o === 'object' ? o.label ?? o.value : o);

const isDate = (f) => ['date', 'month', 'monthYear', 'year'].includes(f.type) || keyOf(f) === 'academic_year';
const isProof = (f) => f.type === 'file' || Boolean(f.fileKey) || keyOf(f) === 'remarks';
const GROUPS = [
    ['Details', (f) => !isDate(f) && !isProof(f) && f.type !== 'objectList'],
    ['Dates', isDate],
    ['People', (f) => f.type === 'objectList'],
    ['Proof and remarks', isProof],
];

// Long forms are split into groups; short ones stay in one piece.
export const groupFields = (fields) =>
    fields.length < 9
        ? [{ title: 'Details', fields }]
        : GROUPS.map(([title, match]) => ({ title, fields: fields.filter(match) })).filter((g) => g.fields.length);

// Short lists of choices are shown as buttons instead of a dropdown.
export const isChipField = (f, value) => {
    const options = Array.isArray(f.options) ? f.options : [];
    return f.type === 'select'
        && keyOf(f) !== 'academic_year'
        && options.length > 1
        && options.length <= 8
        && options.map(optionLabel).join('').length < 90
        && (!value || options.map(optionValue).includes(value));
};

const SMALL = /^(volume|issue|issn|isbn|isbn_number|page_numbers|course_code|impact_factor)$/;

// Width on a six-column grid, so a volume number is not as wide as a title.
export const fieldSpan = (f) => {
    const key = keyOf(f);
    if (f.fullWidth || ['objectList', 'list', 'textarea', 'file'].includes(f.type) || f.fileKey || isChipField(f) || /title/i.test(key)) return 'col-span-6';
    if (f.type === 'number' || isDate(f) || SMALL.test(key)) return 'col-span-6 min-[420px]:col-span-3 sm:col-span-2';
    return 'col-span-6 sm:col-span-3';
};

export const isRequired = (f, item) => Boolean(f.required) || (typeof f.requiredIf === 'function' && Boolean(f.requiredIf(item)));
export const isFilled = (v) => v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && v.length === 0);

const WORDS = { PHD: 'PhD', PG: 'PG', UG: 'UG', 'U.G.': 'UG', 'P.G.': 'PG', ICT: 'ICT', MOUS: 'MoUs', FDPS: 'FDPs', 'N.S.S': 'NSS', 'E-CONTENT': 'E-content' };
// "1.2. RESEARCH PAPERS IN JOURNALS" becomes "1.2. Research papers in journals".
export const sentenceTitle = (title) => {
    const [, number, text] = String(title).match(/^((?:\d+\.)+(?:\d+\.?)?\s*)?(.*)$/);
    if (text !== text.toUpperCase()) return title;
    const lower = text.split(/(\s+|[/()])/).map((w) => WORDS[w] ?? w.toLowerCase()).join('');
    return `${number || ''}${lower.charAt(0).toUpperCase()}${lower.slice(1)}`;
};
