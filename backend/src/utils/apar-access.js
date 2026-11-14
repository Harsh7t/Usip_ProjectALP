import { ApiError } from './api-error.js';
import { User } from '../models/user.model.js';
import { normalizeRoleValue, ROLES } from '../config/aparRoles.js';

const normalizeId = (value) => value ? String(value).trim() : null;

export const getCurrentFacultyId = (user) => normalizeId(user?.userId || user?.faculty_id || user?.id);

import { AparForm } from '../models/aparForm.model.js';

export const getOfficerAccessQuery = async (user, type) => {
  const officerId = getCurrentFacultyId(user);
  if (!officerId) {
    return [];
  }

  const possibleOfficerIds = [officerId];
  if (user?.id && !possibleOfficerIds.includes(user.id)) possibleOfficerIds.push(user.id);
  if (user?.sub && !possibleOfficerIds.includes(user.sub)) possibleOfficerIds.push(user.sub);

  const field = type === 'reviewing' ? 'reviewing_officer_id' : 'reporting_officer_id';
  
  const assignedUsers = await User.find({ [field]: { $in: possibleOfficerIds } }).select('user_id').lean();
  const assignedForms = await AparForm.find({ [field]: { $in: possibleOfficerIds } }).select('faculty_id').lean();
  
  const allIds = new Set([
      ...assignedUsers.map((u) => String(u.user_id).toLowerCase()),
      ...assignedForms.map((f) => String(f.faculty_id).toLowerCase())
  ]);
  
  return Array.from(allIds).filter(Boolean);
};

export const assertFacultyAccess = async (user, facultyId) => {
  const normalizedFacultyId = normalizeId(facultyId);
  if (!normalizedFacultyId) {
    throw new ApiError(400, 'Faculty ID is required');
  }

  const currentFacultyId = getCurrentFacultyId(user);
  
  // Allow IQAC users to access any faculty profile
  const normalizedRole = String(user?.role || '').toLowerCase();
  if (normalizedRole.includes('iqac') || normalizedRole.includes('dean')) {
    return true;
  }

  // Always allow users to access their own record regardless of role
  if (currentFacultyId && currentFacultyId.toLowerCase() === normalizedFacultyId.toLowerCase()) {
    return true;
  }

  const reportingFacultyIds = await getOfficerAccessQuery(user, 'reporting');
  if (reportingFacultyIds.includes(normalizedFacultyId.toLowerCase())) {
    return true;
  }

  const reviewingFacultyIds = await getOfficerAccessQuery(user, 'reviewing');
  if (reviewingFacultyIds.includes(normalizedFacultyId.toLowerCase())) {
    return true;
  }

  throw new ApiError(403, 'You do not have permission to access this APAR record');
};

export const resolveFacultyIdForRequest = async (req, requestedFacultyId) => {
  const facultyId = normalizeId(requestedFacultyId || req.user?.userId || req.user?.faculty_id || req.user?.id);
  await assertFacultyAccess(req.user, facultyId);
  return facultyId;
};

export const buildListFormsQuery = async (user, ay) => {
  const role = normalizeRoleValue(user?.role);
  const currentFacultyId = getCurrentFacultyId(user);
  const query = { ay };

  if (role === ROLES.OFFICER) {
    query.faculty_id = currentFacultyId;
    return query;
  }

  if (role === ROLES.REPORTING_OFFICER) {
    const assigned = await getOfficerAccessQuery(user, 'reporting');
    query.faculty_id = { $in: assigned };
    return query;
  }

  if (role === ROLES.REVIEWING_OFFICER) {
    const assigned = await getOfficerAccessQuery(user, 'reviewing');
    query.faculty_id = { $in: assigned };
    return query;
  }

  query.faculty_id = currentFacultyId;
  return query;
};

// Writes to an APAR form (save / submit / delete) are only ever valid on the
// caller's own record. Read access for officers is assertFacultyAccess.
export const assertOwnRecord = (user, facultyId) => {
  const target = normalizeId(facultyId)?.toLowerCase();
  const own = [user?.userId, user?.id].filter(Boolean).map((v) => String(v).trim().toLowerCase());
  if (!target || !own.includes(target)) {
    throw new ApiError(403, 'You can only modify your own APAR form');
  }
};

// Reporting / reviewing decisions: caller must be logged in with that role, be
// assigned to the faculty member, and not be assessing themselves.
export const assertAssignedOfficer = async (user, facultyId, type) => {
  const target = normalizeId(facultyId)?.toLowerCase();
  if (!target) {
    throw new ApiError(400, 'Faculty ID is required');
  }

  const expectedRole = type === 'reviewing' ? ROLES.REVIEWING_OFFICER : ROLES.REPORTING_OFFICER;
  if (normalizeRoleValue(user?.role) !== expectedRole) {
    throw new ApiError(403, `Only a ${expectedRole} can perform this action`);
  }

  if (target === getCurrentFacultyId(user)?.toLowerCase()) {
    throw new ApiError(403, 'You cannot assess your own APAR');
  }

  const assigned = await getOfficerAccessQuery(user, type);
  if (!assigned.includes(target)) {
    throw new ApiError(403, 'This faculty member is not assigned to you');
  }
};
