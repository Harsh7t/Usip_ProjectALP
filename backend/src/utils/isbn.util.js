// The same ISBN is stored both with dashes (978-3-16-148410-0) and without, so
// comparisons ignore dashes, spaces and letter case.
export const normalizeIsbn = (value) => String(value ?? '').replace(/[^A-Za-z0-9]+/g, '').toLowerCase();

// Matches a stored ISBN however it was punctuated. Undefined for an empty ISBN.
export const isbnMatcher = (value) => {
  const normalized = normalizeIsbn(value);
  return normalized ? new RegExp(`^[^A-Za-z0-9]*${normalized.split('').join('[^A-Za-z0-9]*')}[^A-Za-z0-9]*$`, 'i') : undefined;
};
