/**
 * People attached to a record (faculty, students) arrive from forms either as an
 * ID or as typed details: external faculty have a name, students a name and roll
 * number. Keep both kinds; dropping rows without an ID silently loses co-authors.
 */

export const parseList = (value) => {
  let list = value;
  if (typeof list === 'string') {
    try { list = JSON.parse(list); } catch { return []; }
  }
  if (list === null || list === undefined) return [];
  return Array.isArray(list) ? list : [list];
};

const text = (value) => String(value ?? '').trim();

const isExternal = (person) => /^external/i.test(text(person.author_type || person.member_type));

const personKey = (person) => {
  const id = text(person.faculty_id || person.student_id);
  if (id) return `id:${id.toLowerCase()}`;
  const details = [person.name, person.emp_code, person.roll_no].map((v) => text(v).toLowerCase());
  return details.some(Boolean) ? `details:${details.join('|')}` : '';
};

const uniquePeople = (people, seen = new Set()) => people.filter((person) => {
  const key = personKey(person);
  if (!key || seen.has(key)) return false;
  seen.add(key);
  return true;
});

const normalizePeople = (value, idField, resolveId) => uniquePeople(parseList(value)
  .filter((item) => item !== null && item !== undefined)
  .map((item) => {
    if (typeof item !== 'object') return { [idField]: text(item) };
    const { [idField]: _id, ...person } = item;
    const id = text(resolveId(item));
    return id ? { ...person, [idField]: id } : person;
  }));

// An external person's emp_code is free text ("Details"), not an ID in this system.
export const normalizeFaculty = (value) => normalizePeople(value, 'faculty_id',
  (f) => f.faculty_id || f.id || (isExternal(f) ? '' : f.emp_code));

export const normalizeStudents = (value) => normalizePeople(value, 'student_id',
  (s) => s.student_id || s.id || s.roll_no);

/** People in `incoming` who are not already in `existing`. */
export const mergePeople = (existing, incoming) =>
  uniquePeople(incoming, new Set((existing || []).map(personKey).filter(Boolean)));
