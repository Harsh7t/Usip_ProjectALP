// Input rules shared by the APAR tables and the APAR form state, so a value is
// cleaned the same way while typing and when the row is saved.

const DECIMAL_KEY = /amount|monetary_value|impact_factor|revenue_generated|duration_hours/;
const SERIAL_NUMBER_KEY = /^(issn|isbn|isbn_number)$/;

export const isDecimalField = (key) => DECIMAL_KEY.test(String(key || '').toLowerCase());

export const isSerialNumberField = (key) => SERIAL_NUMBER_KEY.test(String(key || '').toLowerCase());

// Digits only, plus one decimal point where the field allows it. Whole-number
// fields drop the fraction: "4.2" must never turn into "42".
export const sanitizeNumberInput = (key, value) => {
  const [whole, ...fraction] = String(value ?? '').replace(/[^0-9.]+/g, '').split('.');
  if (!fraction.length || !isDecimalField(key)) return whole;
  return `${whole}.${fraction.join('')}`;
};

// ISSN/ISBN are written with dashes (1234-5678).
export const sanitizeSerialNumber = (value) => String(value ?? '').replace(/[^A-Za-z0-9 -]+/g, '');
