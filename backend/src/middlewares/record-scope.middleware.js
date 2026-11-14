// Record-level access for the IQAC data modules.
//
// The route guard (auth.middleware.js) only answers "may this role call this
// endpoint". This file answers "may this user touch THIS record":
//   - IQAC Head            -> everything
//   - Department HOD       -> only records of their own department
//   - anyone else (APAR    -> only the two dropdown lists the APAR form needs
//     sessions, faculty)      (students, courses); no record reads, no writes
import { ApiError } from '../utils/api-error.js';
import { normalizeRoleValue, ROLES } from '../config/roles.js';
import { getByProgrammeId as loadProgrammes } from '../data-access/programmes.data-access.js';
import { findById as loadFaculty } from '../data-access/faculty.data-access.js';
import { getByStudentId as loadStudents } from '../data-access/students.data-access.js';
import { getByCourseId as loadCourses } from '../data-access/courses.data-access.js';
import { getByProgrammeId as loadProgrammesWithFieldResearch } from '../data-access/programmes_with_field_research.data-access.js';
import { getByPublicationId as loadBooksChaptersPublished } from '../data-access/books_chapters_published.data-access.js';
import { getBySupportId as loadFinancialSupportEvents } from '../data-access/financial_support_events.data-access.js';
import { getByStockId as loadItInfrastructureStock } from '../data-access/it_infrastructure_stock.data-access.js';
import { getByIctId as loadTeachersUsingIct } from '../data-access/teachers_using_ict.data-access.js';
import { getByProgramId as loadFacultyDevelopmentPrograms } from '../data-access/faculty_development_programs.data-access.js';
import { getByVisitId as loadFacultyVisits } from '../data-access/faculty_visits.data-access.js';
import { getByAffiliationId as loadProfessionalAffiliations } from '../data-access/professional_affiliations.data-access.js';
import { getByMethodId as loadStudentCentricMethod } from '../data-access/student_centric_methods.data-access.js';
import { getByMentorRecordId as loadMentorsStressSupport } from '../data-access/mentors_stress_support.data-access.js';
import { getByAwardId as loadResearchInnovationAwards } from '../data-access/research_innovation_awards.data-access.js';
import { getBySchemeId as loadDeptProfessionalSchemes } from '../data-access/dept_professional_schemes.data-access.js';
import { getByFundingId as loadResearchFunding } from '../data-access/research_funding.data-access.js';
import { getByConsultancyId as loadRevenueFromConsultancy } from '../data-access/revenue_from_consultancy.data-access.js';
import { getByTrainingId as loadRevenueFromCorporateTraining } from '../data-access/revenue_from_corporate_training.data-access.js';
import { getByActivityId as loadCollaborativeActivities } from '../data-access/collaborative_activities.data-access.js';
import { getByCollaborationId as loadCollaborativeResearchExchange } from '../data-access/collaborative_research_exchange.data-access.js';
import { getByMouId as loadFunctionalMous } from '../data-access/functional_mous.data-access.js';
import { getByEcontentId as loadEContentDeveloped } from '../data-access/e_content_developed.data-access.js';
import { getBySchemeId as loadCapabilityEnhancementSchemes } from '../data-access/capability_enhancement_schemes.data-access.js';
import { getByRecordId as loadStudentsHigherEducation } from '../data-access/students_higher_education.data-access.js';
import { getByExamRecordId as loadStudentsCompetitiveExams } from '../data-access/students_competitive_exams.data-access.js';
import { getByPerformanceId as loadStudentPerformanceActivities } from '../data-access/student_performance_activities.data-access.js';
import { getBySupportId as loadStudentFinancialSupportEvents } from '../data-access/student_financial_support_events.data-access.js';
import { getByTrainingId as loadProfessionalTrainingStaff } from '../data-access/professional_training_staff.data-access.js';
import { getByTrainingId as loadStaffTraining } from '../data-access/staff_training.data-access.js';
import { getByActivityId as loadExtensionOutreachActivities } from '../data-access/extension_outreach_activities.data-access.js';
import { getByBookId as loadDeptLibraryBooks } from '../data-access/dept_library_books.data-access.js';
import { getByDefenceId as loadPhdDefence } from '../data-access/phd_defence.data-access.js';
import { getByPatentId as loadPatents } from '../data-access/patents.data-access.js';
import { getByPaperId as loadJournalResearchPapers } from '../data-access/journal_research_papers.data-access.js';
import { getByPaperId as loadConferenceResearchPapers } from '../data-access/conference_research_papers.data-access.js';

// Mount path -> "load one record by the :id in the URL". Every loader returns
// an object carrying department_id, or null when the record does not exist.
export const recordLoaders = {
  '/api/v1/programmes': loadProgrammes,
  '/api/v1/faculty': loadFaculty,
  '/api/v1/students': loadStudents,
  '/api/v1/courses': loadCourses,
  '/api/v1/programmes_with_field_research': loadProgrammesWithFieldResearch,
  '/api/v1/books_chapters_published': loadBooksChaptersPublished,
  '/api/v1/financial_support_events': loadFinancialSupportEvents,
  '/api/v1/it_infrastructure_stock': loadItInfrastructureStock,
  '/api/v1/teachers_using_ict': loadTeachersUsingIct,
  '/api/v1/faculty_development_programs': loadFacultyDevelopmentPrograms,
  '/api/v1/faculty_visits': loadFacultyVisits,
  '/api/v1/professional_affiliations': loadProfessionalAffiliations,
  '/api/v1/student_centric_method': loadStudentCentricMethod,
  '/api/v1/mentors_stress_support': loadMentorsStressSupport,
  '/api/v1/research_innovation_awards': loadResearchInnovationAwards,
  '/api/v1/dept_professional_schemes': loadDeptProfessionalSchemes,
  '/api/v1/research_funding': loadResearchFunding,
  '/api/v1/revenue_from_consultancy': loadRevenueFromConsultancy,
  '/api/v1/revenue_from_corporate_training': loadRevenueFromCorporateTraining,
  '/api/v1/collaborative_activities': loadCollaborativeActivities,
  '/api/v1/collaborative_research_exchange': loadCollaborativeResearchExchange,
  '/api/v1/functional_mous': loadFunctionalMous,
  '/api/v1/e_content_developed': loadEContentDeveloped,
  '/api/v1/capability_enhancement_schemes': loadCapabilityEnhancementSchemes,
  '/api/v1/students_higher_education': loadStudentsHigherEducation,
  '/api/v1/students_competitive_exams': loadStudentsCompetitiveExams,
  '/api/v1/student_performance_activities': loadStudentPerformanceActivities,
  '/api/v1/student_financial_support_events': loadStudentFinancialSupportEvents,
  '/api/v1/professional_training_staff': loadProfessionalTrainingStaff,
  '/api/v1/staff_training': loadStaffTraining,
  '/api/v1/extension_outreach_activities': loadExtensionOutreachActivities,
  '/api/v1/dept_library_books': loadDeptLibraryBooks,
  '/api/v1/phd_defence': loadPhdDefence,
  '/api/v1/patents': loadPatents,
  '/api/v1/journal_research_papers': loadJournalResearchPapers,
  '/api/v1/conference_research_papers': loadConferenceResearchPapers,
};

// Lists that non-admin sessions may read to fill dropdowns.
const DIRECTORY_PATHS = new Set(['/api/v1/students', '/api/v1/courses']);

const sameDepartment = (a, b) => String(a ?? '').trim() === String(b ?? '').trim();

// Only an IQAC-portal session carries an institutional role as its active role.
// HOD/IQAC powers deliberately do not apply inside an APAR session.
const activeRole = (req) => normalizeRoleValue(req.user?.role);

export const createRecordScopeGuard = (basePath, loadRecord = recordLoaders[basePath]) => {
  if (!loadRecord) {
    return (req, res, next) => next();
  }

  return async (req, res, next) => {
    try {
      const role = activeRole(req);
      if (role === ROLES.IQAC_HEAD) {
        return next();
      }

      // Express matches routes case-insensitively and ignores a trailing slash,
      // so normalise the same way before deciding what is being asked for.
      const path = req.path.replace(/\/+$/, '') || '/';
      const lowerPath = path.toLowerCase();

      if (role !== ROLES.DEPARTMENT_HOD) {
        if (req.method === 'GET' && lowerPath === '/get' && DIRECTORY_PATHS.has(basePath)) {
          return next();
        }
        throw new ApiError(403, 'You do not have permission to access this record');
      }

      const department = req.user?.departmentId;
      if (!department) {
        throw new ApiError(403, 'No department is assigned to your account');
      }

      // Lists are filtered by the controllers; creates are checked by
      // enforceOwnDepartment once the (possibly multipart) body is parsed.
      if (lowerPath === '/get' || lowerPath === '/set') {
        return next();
      }

      const match = /^\/(get|update|delete|department)\/([^/]+)$/i.exec(path);
      if (!match) {
        throw new ApiError(404, 'Not found');
      }

      let id;
      try {
        id = decodeURIComponent(match[2]);
      } catch {
        throw new ApiError(400, 'Invalid record id');
      }

      if (match[1].toLowerCase() === 'department') {
        if (!sameDepartment(id, department)) {
          throw new ApiError(403, 'You can only view your own department');
        }
        return next();
      }

      // Fail closed: a record we cannot load is never passed on to the handler.
      const record = await loadRecord(id);
      if (!record) {
        throw new ApiError(404, 'record not found');
      }
      if (!sameDepartment(record.department_id, department)) {
        throw new ApiError(403, 'This record belongs to another department');
      }

      return next();
    } catch (error) {
      return next(error);
    }
  };
};

// Runs inside each module router, after multer, so the body is available.
// An HOD may only create records in, or move records into, their own department.
export const enforceOwnDepartment = (req, res, next) => {
  if (activeRole(req) !== ROLES.DEPARTMENT_HOD) {
    return next();
  }

  const department = req.user?.departmentId;
  const requested = req.body?.department_id;

  if (requested === undefined || requested === null || requested === '') {
    if (req.method === 'POST') {
      req.body = { ...req.body, department_id: department };
    }
    return next();
  }

  if (!sameDepartment(requested, department)) {
    return next(new ApiError(403, 'You can only add or edit records in your own department'));
  }

  return next();
};
