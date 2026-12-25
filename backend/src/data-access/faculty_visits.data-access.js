import { FacultyActivity } from "../models/facultyActivity.model.js";
import { v4 as uuidv4 } from 'uuid';
import mongoose from 'mongoose';
import { triggerAparAutoSyncMultiple } from '../utils/apar-auto-sync.js';
import { normalizeFaculty, normalizeStudents, parseList } from '../utils/people.util.js';

/**
 * Faculty Visits Data Access Layer
 * Updated to use FacultyActivity collection with type='visit'
 */

const set = async (data, loggedInUser = null) => {
  try {
    const {
      faculty_id,
      department_id,
      organisation_name,
      title,
      visit_type,
      purpose,
      location,
      level,
      funding_agency,
      start_date,
      end_date,
      academic_year,
      outcome,
      remarks,
      link,
      same_institute_affiliation
    } = data;

    // The entry form calls these faculty_ids / student_ids.
    const faculty_participants = normalizeFaculty(data.faculty_participants || data.faculty_ids);
    const student_recipients = normalizeStudents(data.student_recipients || data.student_ids);
    const external_contributors = parseList(data.external_contributors);

    // Check for duplicates
    const existingVisit = await FacultyActivity.findOne({
      title: title,
      organisation_name: organisation_name,
      department_id: department_id,
      ...(faculty_id ? { faculty_id } : {}),
      start_date: start_date,
      type: 'visit'
    });

    if (existingVisit) {
      throw new Error(`Duplicate Entry: A visit titled "${title}" on ${start_date} already exists.`);
    }

    const visit_id = uuidv4();
    const userId = loggedInUser?.userId || loggedInUser?.id || null;

    const newActivity = new FacultyActivity({
      activity_id: visit_id,
      visit_id,
      faculty_id,
      department_id,
      type: 'visit',
      organisation_name,
      title,
      visit_type,
      purpose,
      location,
      level,
      funding_agency,
      start_date,
      end_date,
      academic_year,
      outcome,
      remarks,
      link,
      same_institute_affiliation,
      faculty_participants,
      student_recipients,
      external_contributors,
      metadata: {
        created_by: userId,
        change_log: [{
          action: 'created',
          user_id: userId,
          timestamp: new Date()
        }]
      }
    });

    const saved = await newActivity.save();

    // Trigger auto-sync
    const facultyIds = visitFacultyIds(saved);
    if (facultyIds.length > 0) {
      let ay = academic_year;
      if (!ay && start_date) {
        const y = new Date(start_date).getFullYear();
        ay = `${y}-${y + 1}`;
      }

      const entryData = { type: 'visit', ...saved.toObject() };
      triggerAparAutoSyncMultiple(facultyIds, ay, entryData).catch(err =>
        console.error('Auto-sync trigger failed:', err)
      );
    }

    return transformVisit(saved.toObject());

  } catch (error) {
    console.error("Error inserting data:", error);
    throw error;
  }
}

// Everyone whose APAR form should show this visit.
const visitFacultyIds = (activity) => [...new Set([
  activity.faculty_id,
  ...(activity.faculty_participants || []).map(f => f.faculty_id)
].filter(Boolean))];

const transformVisit = (activity) => ({
  visit_id: activity.visit_id || activity.activity_id,
  faculty_id: activity.faculty_id,
  department_id: activity.department_id,
  organisation_name: activity.organisation_name,
  title: activity.title,
  visit_type: activity.visit_type,
  purpose: activity.purpose,
  location: activity.location,
  level: activity.level,
  funding_agency: activity.funding_agency,
  start_date: activity.start_date,
  end_date: activity.end_date,
  academic_year: activity.academic_year,
  outcome: activity.outcome,
  remarks: activity.remarks,
  link: activity.link,
  same_institute_affiliation: activity.same_institute_affiliation,
  faculty_participants: activity.faculty_participants || [],
  student_recipients: activity.student_recipients || [],
  faculty_ids: activity.faculty_participants || [],
  student_ids: activity.student_recipients || [],
  external_contributors: activity.external_contributors || [],
  metadata: activity.metadata || {}
});

const get = async () => {
  try {
    const activities = await FacultyActivity.find({ type: 'visit' }).sort({ start_date: -1 });
    return activities.map(a => transformVisit(a.toObject()));
  } catch (error) {
    throw error;
  }
}

const getByVisitId = async (visit_id) => {
  try {
    const activity = await FacultyActivity.findOne({ visit_id, type: 'visit' });
    return activity ? transformVisit(activity.toObject()) : null;
  } catch (error) {
    throw error;
  }
}

const getByDepartmentId = async (department_id) => {
  try {
    const activities = await FacultyActivity.find({ department_id, type: 'visit' }).sort({ start_date: -1 });
    return activities.map(a => transformVisit(a.toObject()));
  } catch (error) {
    throw error;
  }
}

const getByFacultyId = async (faculty_id) => {
  try {
    const activities = await FacultyActivity.find({ faculty_id, type: 'visit' }).sort({ start_date: -1 });
    return activities.map(a => transformVisit(a.toObject()));
  } catch (error) {
    throw error;
  }
}

const update = async (visit_id, data, loggedInUser = null) => {
  try {
    const updateFields = {};
    if (data.department_id) updateFields.department_id = data.department_id;
    if (data.faculty_id) updateFields.faculty_id = data.faculty_id;
    if (data.organisation_name) updateFields.organisation_name = data.organisation_name;
    if (data.title) updateFields.title = data.title;
    if (data.visit_type) updateFields.visit_type = data.visit_type;
    if (data.purpose) updateFields.purpose = data.purpose;
    if (data.location) updateFields.location = data.location;
    if (data.level) updateFields.level = data.level;
    if (data.funding_agency) updateFields.funding_agency = data.funding_agency;
    if (data.start_date) updateFields.start_date = data.start_date;
    if (data.end_date) updateFields.end_date = data.end_date;
    if (data.academic_year) updateFields.academic_year = data.academic_year;
    if (data.outcome) updateFields.outcome = data.outcome;
    if (data.remarks) updateFields.remarks = data.remarks;
    if (data.link) updateFields.link = data.link;

    if (data.same_institute_affiliation !== undefined) updateFields.same_institute_affiliation = data.same_institute_affiliation;
    // The edit form sends faculty_ids / student_ids, so they win over an echoed copy.
    const facultyInput = data.faculty_ids || data.faculty_participants;
    if (facultyInput) updateFields.faculty_participants = normalizeFaculty(facultyInput);

    const studentInput = data.student_ids || data.student_recipients;
    if (studentInput) updateFields.student_recipients = normalizeStudents(studentInput);

    if (data.external_contributors) {
      let extCont = data.external_contributors;
      if (typeof extCont === 'string') {
        try { extCont = JSON.parse(extCont); } catch (e) { extCont = []; }
      }
      updateFields.external_contributors = extCont;
    }

    const userId = loggedInUser?.userId || loggedInUser?.id || null;
    updateFields['metadata.updated_at'] = new Date();

    const result = await FacultyActivity.findOneAndUpdate(
      { visit_id, type: 'visit' },
      {
        $set: updateFields,
        $push: {
          'metadata.change_log': {
            action: 'updated',
            user_id: userId,
            timestamp: new Date()
          }
        }
      },
      { new: true }
    );

    // Trigger auto-sync
    const facultyIds = result ? visitFacultyIds(result) : [];
    if (facultyIds.length > 0) {
      let ay = result.academic_year;
      if (!ay && result.start_date) {
        const y = new Date(result.start_date).getFullYear();
        ay = `${y}-${y + 1}`;
      }
      triggerAparAutoSyncMultiple(facultyIds, ay, {
        type: 'visit',
        action: 'updated',
        ...result.toObject()
      }).catch(err =>
        console.error('Auto-sync trigger failed:', err)
      );
    }

    return { modifiedCount: result ? 1 : 0 };
  } catch (error) {
    throw error;
  }
}

const deleteVisit = async (id) => {
  try {
    const query = { type: 'visit' };
    if (mongoose.Types.ObjectId.isValid(id)) {
      query.$or = [{ visit_id: id }, { activity_id: id }, { _id: id }];
    } else {
      query.$or = [{ visit_id: id }, { activity_id: id }];
    }

    const activity = await FacultyActivity.findOne(query);
    if (!activity) {
      console.warn(`[DELETE VISIT] Record not found for ID: ${id}`);
      throw new Error(`Faculty Visit record not found for ID: ${id}`);
    }

    let ay = activity.academic_year;
    if (!ay && activity.start_date) {
      const y = new Date(activity.start_date).getFullYear();
      ay = `${y}-${y + 1}`;
    }
    const entryData = { type: 'visit', action: 'deleted', ...activity.toObject() };

    await FacultyActivity.findOneAndDelete(query);

    const facultyIds = visitFacultyIds(activity);
    if (facultyIds.length > 0) {
      triggerAparAutoSyncMultiple(facultyIds, ay, entryData).catch(err =>
        console.error('Auto-sync delete trigger failed:', err)
      );
    }
  } catch (error) {
    throw error;
  }
}

export { set, get, getByVisitId, getByDepartmentId, getByFacultyId, update, deleteVisit }