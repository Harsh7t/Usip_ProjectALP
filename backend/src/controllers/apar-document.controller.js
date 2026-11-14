import path from 'node:path';
import { asyncHandler } from '../utils/async-handler.js';
import { ApiError } from '../utils/api-error.js';
import { ApiResponse } from '../utils/api-response.js';
import { deleteObject, getObject, isAparObjectPath } from '../services/minio.service.js';
import { discardTemporaryDocument, getTemporaryDocument, recordPendingTemporaryDocument } from '../services/apar-temp-document.service.js';
import { AparForm } from '../models/aparForm.model.js';
import { FacultyProfile } from '../models/facultyProfile.model.js';
import { resolveToReadableId } from '../utils/apar-helpers.js';
import { getCurrentFacultyId, getOfficerAccessQuery } from '../utils/apar-access.js';

const escapeRegex = (value) => String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const safeFacultySegment = (value) => String(value).replace(/[^a-zA-Z0-9-]/g, '_');

const clearDocumentReference = (value, documentPath) => {
    if (Array.isArray(value)) return value.map(item => clearDocumentReference(item, documentPath));
    if (!value || typeof value !== 'object') return value;
    // Keep Date/ObjectId and other non-plain values intact while walking the
    // APAR research object; only regular nested objects contain field values.
    if (value.constructor !== Object) return value;

    const result = {};
    for (const [key, child] of Object.entries(value)) {
        result[key] = child === documentPath ? '' : clearDocumentReference(child, documentPath);
    }
    return result;
};

const containsDocumentPath = (value, documentPath) => {
    if (value === documentPath) return true;
    if (Array.isArray(value)) return value.some(item => containsDocumentPath(item, documentPath));
    if (value && typeof value === 'object') return Object.values(value).some(item => containsDocumentPath(item, documentPath));
    return false;
};

// A stored document may be read by: IQAC/Dean (same rule as assertFacultyAccess),
// the faculty member it belongs to, and that member's reporting/reviewing
// officers. Ownership is established by the path being referenced from an APAR
// form or profile the caller can access. Avatars are visible to any session.
const assertDocumentAccess = async (user, objectPath) => {
    if (objectPath.startsWith('profilepicture/')) return;

    const role = String(user?.role || '').toLowerCase();
    if (role.includes('iqac') || role.includes('dean')) return;

    const selfId = await resolveToReadableId(getCurrentFacultyId(user));

    // Direct uploads embed the uploader's ID in the path, so the owner can
    // preview a file before the entry that references it is saved.
    if (/^(part3|optionaldocuments)\//.test(objectPath)
        && selfId && objectPath.split('/').includes(safeFacultySegment(selfId))) {
        return;
    }

    const ids = [
        selfId,
        ...await getOfficerAccessQuery(user, 'reporting'),
        ...await getOfficerAccessQuery(user, 'reviewing')
    ].filter(Boolean);
    const idQuery = { $in: ids.map((id) => new RegExp(`^${escapeRegex(id)}$`, 'i')) };

    const [forms, profiles] = await Promise.all([
        AparForm.find({ faculty_id: idQuery }).lean(),
        FacultyProfile.find({ faculty_id: idQuery }).lean()
    ]);

    if (![...forms, ...profiles].some((doc) => containsDocumentPath(doc, objectPath))) {
        throw new ApiError(403, 'You do not have permission to access this document');
    }
};

export const uploadTemporaryDocument = asyncHandler(async (req, res) => {
    const file = req.file;
    if (!file?.filename) throw new ApiError(400, 'A PDF file is required');
    
    const facultyId = await resolveToReadableId(req.user?.userId || req.user?.faculty_id || req.user?.id);
    console.log(`[UPLOAD TEMP] Resolving user ${req.user?.id} to facultyId: ${facultyId} for tempId: ${file.filename}`);
    recordPendingTemporaryDocument(file.filename, facultyId);

    return res.status(201).json(new ApiResponse(201, {
        tempId: file.filename,
        originalName: path.basename(file.originalname),
        mimeType: file.mimetype,
        size: file.size
    }, 'PDF saved temporarily. It will be uploaded when the entry is saved.'));
});

import fs from 'node:fs';
import { uploadLocalFile } from '../services/minio.service.js';

export const uploadDirectMinioDocument = asyncHandler(async (req, res) => {
    const file = req.file;
    if (!file?.filename) throw new ApiError(400, 'A PDF file is required');
    
    const facultyId = await resolveToReadableId(req.user?.userId || req.user?.faculty_id || req.user?.id);
    let academicYear = req.body.ay || req.body.academic_year || req.query.ay || req.user?.academicYear || 'unknown_ay';
    
    const safeAy = String(academicYear).replace(/[^a-zA-Z0-9-]/g, '_');
    const safeFac = safeFacultySegment(facultyId);
    const basename = path.basename(file.originalname, path.extname(file.originalname)).replace(/[^a-zA-Z0-9.-]/g, '_');
    const safeName = `${basename}-${Date.now()}${path.extname(file.originalname)}`;
    
    // The client may only choose between the two known folders; anything else
    // would let a user write into arbitrary bucket prefixes.
    const folder = req.body.folder === 'part3' ? 'part3' : `optionaldocuments/${safeAy}`;
    
    const minioPath = `${folder}/${safeFac}/${safeName}`;
    
    await uploadLocalFile({ 
        filePath: file.path, 
        objectPath: minioPath, 
        contentType: file.mimetype 
    });
    
    try {
        fs.unlinkSync(file.path);
    } catch (e) {}

    return res.status(201).json(new ApiResponse(201, {
        url: minioPath,
        originalName: path.basename(file.originalname)
    }, 'File uploaded directly to MinIO successfully.'));
});

export const deleteTemporaryDocument = asyncHandler(async (req, res) => {
    const tempId = String(req.query.tempId || '');
    const facultyId = await resolveToReadableId(req.user?.userId || req.user?.faculty_id || req.user?.id);
    
    if (!getTemporaryDocument(tempId, facultyId)) {
        throw new ApiError(404, 'Temporary PDF was not found');
    }
    await discardTemporaryDocument(tempId);
    return res.status(204).end();
});

// Removes a saved APAR PDF and clears its database reference together. This is
// deliberately separate from temporary-upload cleanup so a click on the trash
// icon cannot leave an orphan file behind while the user is editing a row.
export const deleteSavedDocument = asyncHandler(async (req, res) => {
    const documentPath = String(req.query.path || '');
    if (!isAparObjectPath(documentPath)) throw new ApiError(400, 'Invalid document path');

    const facultyId = await resolveToReadableId(req.user?.userId || req.user?.faculty_id || req.user?.id);
    
    // First, check AparForm
    const forms = await AparForm.find({ faculty_id: facultyId });
    const form = forms.find(candidate => {
        const plainCandidate = candidate.toObject?.() || candidate;
        return containsDocumentPath(plainCandidate.research, documentPath) || 
               containsDocumentPath(plainCandidate.teaching, documentPath);
    });

    if (form) {
        const plainForm = form.toObject?.() || form;
        if (containsDocumentPath(plainForm.research, documentPath)) {
            form.research = clearDocumentReference(plainForm.research, documentPath);
        }
        if (containsDocumentPath(plainForm.teaching, documentPath)) {
            form.teaching = clearDocumentReference(plainForm.teaching, documentPath);
        }
        await form.save();
    } else {
        // If not found in AparForm, check FacultyProfile
        const profile = await FacultyProfile.findOne({ faculty_id: facultyId });
        if (profile) {
            const plainProfile = profile.toObject?.() || profile;
            if (containsDocumentPath(plainProfile, documentPath)) {
                // We use clearDocumentReference on the whole profile and manually assign modified paths
                // Because Mongoose subdocuments behave differently, it's safer to just lean, clear, and update
                const cleanProfile = clearDocumentReference(plainProfile, documentPath);
                await FacultyProfile.replaceOne({ faculty_id: facultyId }, cleanProfile);
                await deleteObject(documentPath);
                return res.status(204).end();
            }
        }
        throw new ApiError(404, 'PDF was not found in your APAR form or Profile');
    }

    await deleteObject(documentPath);
    return res.status(204).end();
});

export const streamDocument = asyncHandler(async (req, res) => {
    const objectPath = String(req.query.path || '');
    if (!isAparObjectPath(objectPath)) throw new ApiError(400, 'Invalid document path');
    await assertDocumentAccess(req.user, objectPath);

    const stream = await getObject(objectPath);
    const extension = path.extname(objectPath).toLowerCase();
    const contentTypes = {
        '.pdf': 'application/pdf',
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.png': 'image/png',
        '.webp': 'image/webp'
    };
    res.setHeader('Content-Type', contentTypes[extension] || 'application/octet-stream');
    res.setHeader('Content-Disposition', `inline; filename="${path.basename(objectPath).replace(/[^a-zA-Z0-9._ -]/g, '_')}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, no-store');
    stream.on('error', (error) => res.destroy(error));
    stream.pipe(res);
});
