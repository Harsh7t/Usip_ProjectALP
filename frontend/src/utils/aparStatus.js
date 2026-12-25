// Which status colour an APAR form or IQAC approval status is shown in.
export function getStatusTone(status) {
  const value = String(status || '').toLowerCase();
  if (value.includes('query') || value === 'pending') return 'warn';
  if (value === 'rejected' || value === 'failed') return 'bad';
  if (value.includes('forwarded') || value.includes('accepted') || ['verified', 'reviewed', 'approved'].includes(value)) return 'good';
  if (value === 'submitted' || value === 'submit') return 'info';
  return 'neutral';
}
