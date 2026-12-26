// The current form step survives a refresh, but only for the same user, role and
// academic year: roles have different step counts (5, 6 or 7).

export const getStepStorageKey = (userId, role, academicYear) =>
  `apar_current_step:${userId || ''}:${role || ''}:${academicYear || ''}`;

export const parseSavedStep = (savedStep, totalSteps) => {
  const step = Number.parseInt(savedStep, 10);
  return step >= 1 && step <= totalSteps ? step : 1;
};
