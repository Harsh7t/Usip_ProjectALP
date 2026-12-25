const HIDDEN_KEYS = new Set(['_id', 'id', '__v', 'metadata']);
// MongoDB ObjectIds, UUIDs and the generated PREFIX-... record numbers.
const GENERATED_ID = /^([0-9a-f]{24}|([a-z]+-\d+-)?[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12})$/i;

/**
 * Database bookkeeping that means nothing to a reader of the printed report.
 * IDs people use (faculty, department, membership number, ...) stay visible.
 */
export const isInternalExportField = (key, value) => HIDDEN_KEYS.has(key)
    || (/_id$/i.test(key) && GENERATED_ID.test(String(value ?? '').trim()));

/** Whose report is being exported: the person an officer is reviewing, else the signed-in user. */
export const getReportOwner = (selectedFaculty, user, ay) => ({
    facultyId: selectedFaculty?.faculty_id || user?.teacherId || user?.faculty_id || user?.userId || user?.user_id || user?.id || '',
    ay: selectedFaculty?.ay || ay || ''
});
