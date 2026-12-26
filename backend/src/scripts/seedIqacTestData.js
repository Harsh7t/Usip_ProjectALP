/**
 * Made-up records for trying out the IQAC portal: 5 per table (3 CSE and 1 ECE for 2026-27,
 * 1 CSE for 2025-26). Everything is tagged metadata.created_by = 'TEST_DATA', and only
 * tagged records are ever deleted, so real records are safe. Re-running replaces the set.
 *
 *   node src/scripts/seedIqacTestData.js            add (or reset) the test data
 *   node src/scripts/seedIqacTestData.js --remove   delete it
 *
 * Writes straight to the models, so no approvals, notifications or APAR syncs are triggered.
 */
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { Publication } from '../models/publication.model.js';
import { Collaboration } from '../models/collaboration.model.js';
import { DepartmentResource } from '../models/departmentResource.model.js';
import { FacultyActivity } from '../models/facultyActivity.model.js';
import { Training } from '../models/training.model.js';
import { StudentActivity } from '../models/studentActivity.model.js';
import { ResearchProject } from '../models/researchProject.model.js';
import { Programme } from '../models/programme.model.js';
import { Course } from '../models/course.model.js';
import { Teaching } from '../models/teaching.model.js';
import { Patent } from '../models/patent.model.js';
import { PhdDefence } from '../models/phdDefence.model.js';
import { Student } from '../models/student.model.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const TAG = 'TEST_DATA';
const ROWS = [
  { fid: 'FAC_ANURAG', fname: 'Dr. Anurag Goel', dept: 'CSE', y: 2026, sname: 'Aarav Mehta', gender: 'Male', topic: 'Intrusion Detection in Campus Networks', course: 'Network Security', code: 'CO-T401' },
  { fid: 'FAC_GUNJAN', fname: 'Dr. Gunjan Chugh', dept: 'CSE', y: 2026, sname: 'Ishita Kapoor', gender: 'Female', topic: 'Query Optimisation for Large Databases', course: 'Big Data Analytics', code: 'CO-T402' },
  { fid: 'FAC_BINDU_VERMA', fname: 'Bindu Verma', dept: 'CSE', y: 2026, sname: 'Kabir Nair', gender: 'Male', topic: 'Gesture Recognition with Vision Transformers', course: 'Computer Vision', code: 'CO-T403' },
  { fid: 'FAC_UNICODE', fname: 'Aditi Verma', dept: 'ECE', y: 2026, sname: 'Meera Joshi', gender: 'Female', topic: 'Low-Power VLSI Design for Wearables', course: 'VLSI Design', code: 'EC-T404' },
  { fid: 'FAC_ANURAG', fname: 'Dr. Anurag Goel', dept: 'CSE', y: 2025, sname: 'Rohan Bhatia', gender: 'Male', topic: 'Trust Models for Edge Computing', course: 'Cloud Computing', code: 'CO-T405' }
];

const link = 'https://example.invalid/test-data';
const at = (list, i) => list[i % list.length];
const span = (y, m, days) => ({ start_date: new Date(Date.UTC(y, m - 1, 5)), end_date: new Date(Date.UTC(y, m - 1, 4 + days)) });
const remarks = 'Test record';

// Fields every row can use: r = row, i = index.
const ctx = (r, i) => ({
  ...r, i,
  ay: `${r.y}-${String(r.y + 1).slice(-2)}`,
  sid: `TEST/${r.y}/${r.dept}/0${i + 1}`,
  prog: r.dept === 'CSE' ? 'B.Tech Computer Science' : 'B.Tech Electronics',
  author: [{ author_type: 'Internal Author', faculty_id: r.fid, name: r.fname, emp_code: r.fid, role: 'Author' }],
  member: [{ member_type: 'Internal', faculty_id: r.fid, name: r.fname, emp_code: r.fid }],
  lead: [{ faculty_id: r.fid, role: 'Coordinator' }],
  stu: [{ name: r.sname, roll_no: `TEST/${r.y}/${r.dept}/0${i + 1}` }],
  ext: [{ name: 'Dr. Neha Rao', email: 'neha.rao@example.invalid', affiliation: 'IIT Delhi', role: 'Other' }]
});

// [model, id prefix, id field, table's own id field, type, fields]
const TABLES = [
  [Student, 'STU', 'student_id', null, null, (c) => ({
    student_id: c.sid, enrollment_no: c.sid, programme_id: 'B.Tech', name: c.sname, gender: c.gender,
    level: at(['UG', 'UG', 'PG', 'UG', 'PHD'], c.i), date_of_birth: new Date(Date.UTC(2007, c.i, 12)),
    email: `test.student${c.i + 1}@example.invalid`, phone: `981000000${c.i + 1}`, year_of_admission: c.y, current_semester: c.y === 2026 ? 1 : 3
  })],
  [Programme, 'PRG', 'programme_id', null, 'standard', (c) => ({
    programme_name: at(['B.Tech Data Science', 'M.Tech Cyber Security', 'B.Tech Software Engineering', 'M.Tech VLSI Design', 'M.Tech Artificial Intelligence'], c.i),
    programme_code: `TP0${c.i + 1}`, level: at(['UG', 'PG', 'UG', 'PG', 'PG'], c.i), duration_years: at([4, 2, 4, 2, 2], c.i),
    intake_capacity: at([120, 30, 60, 30, 30], c.i), academic_year: c.ay
  })],
  [Programme, 'PFR', 'programme_id', null, 'field_research', (c) => ({
    programme_name: `${c.prog} - Field Research`, programme_code: `TF0${c.i + 1}`, level: 'UG', duration_years: 4, intake_capacity: 60,
    academic_year: c.ay, has_field_research_component: true,
    component_name: at(['Smart Village Survey', 'Rural Data Collection', 'Traffic Video Study', 'Sensor Field Trials', 'Digital Literacy Survey'], c.i),
    course_code_of_component: `FR-T0${c.i + 1}`, number_of_students_undertaking: 18 + c.i * 5, link
  })],
  [Course, 'CRS', 'course_id', null, null, (c) => ({
    programme_id: 'B.Tech', course_name: c.course, course_code: c.code, credits: 4, semester_offered: c.i + 3,
    type: at(['Core', 'Elective'], c.i), year_of_introduction: c.y, focus_on_employability: true,
    focus_on_entrepreneurship: c.i % 2 === 0, focus_on_skill_development: true
  })],
  [Teaching, 'TM', 'method_id', null, null, (c) => ({
    course_id: `TEST-CRS-${c.i + 1}`, programme_id: 'B.Tech', faculty_id: c.fid, academic_year: c.ay, semester: String(c.i + 3), level: 'UG',
    method_type: at(['Experiential Learning', 'Flipped Classroom', 'Problem Solving', 'Participative Learning', 'Collaborative Learning'], c.i),
    course_name: c.course, course_code: c.code, programme_name: c.prog,
    details_of_methods: `Group tasks and hands-on labs for ${c.course}.`, assessment_method: 'Lab work and viva',
    outcome: 'Better scores in practical work', remarks, evidence_link: link
  })],
  [Publication, 'JRN', 'publication_id', 'paper_id', 'journal', (c) => ({
    title: c.topic, author_names: `${c.fname}, ${c.sname}`, name_of_journal: at(['IEEE Access', 'Expert Systems with Applications', 'Multimedia Tools and Applications', 'Microelectronics Journal', 'Future Internet'], c.i),
    publisher: at(['IEEE', 'Elsevier', 'Springer', 'Elsevier', 'MDPI'], c.i), other_publisher: '-', volume: String(12 + c.i), issue: String(c.i + 1), issn: `0000-000${c.i + 1}`,
    page_numbers: String(10 + c.i), year_of_publication: `0${c.i + 5}-${c.y}`, academic_year: c.ay, doi: `10.0000/test.j.${c.i + 1}`,
    indexing: at(['SCIE', 'SCI', 'Scopus', 'SCIE', 'Scopus'], c.i), impact_factor: String(3.4 + c.i), citation_count: 4 * c.i, is_ugc_care_listed: true,
    link_to_paper: link, faculty_members: c.author, students: c.stu
  })],
  [Publication, 'CNF', 'publication_id', 'paper_id', 'conference', (c) => ({
    title: `A Study of ${c.topic}`, name_of_conference: at(['Conference on Smart Computing', 'Data Engineering Symposium', 'Computer Vision Meet', 'VLSI Systems Conference', 'Cloud and Edge Workshop'], c.i),
    conference_level: at(['International', 'National'], c.i), organizer: at(['IEEE Delhi Section', 'NIT Kurukshetra', 'IIT Roorkee'], c.i), venue: at(['New Delhi', 'Kurukshetra', 'Roorkee'], c.i),
    publisher: at(['IEEE', 'Springer'], c.i), other_publisher: '-', issn: `0000-010${c.i + 1}`, isbn: `978-0-0000-000${c.i + 1}-0`, volume: String(c.i + 1),
    year_of_publication: `09-${c.y}`, academic_year: c.ay, doi: `10.0000/test.c.${c.i + 1}`, indexing: 'Scopus', paper_status: 'Published',
    award_received: String(c.i % 2 === 0), faculty_members: c.author, students: c.stu, external_contributors: c.ext
  })],
  [Publication, 'BOK', 'publication_id', null, 'book', (c) => ({
    publication_type: at(['Chapter', 'Book'], c.i), title_of_book: `Advances in ${c.course}`, title_of_chapter: c.topic, role: at(['Author', 'Co-Author', 'Editor'], c.i),
    year: `08-${c.y}`, academic_year: c.ay, isbn_number: `978-0-0000-010${c.i + 1}-0`, name_of_publisher: at(['Springer', 'CRC Press', 'PHI Learning'], c.i),
    publisher_type: at(['International', 'International', 'National'], c.i), doi: `10.0000/test.b.${c.i + 1}`, indexing: 'Scopus',
    faculty_members: c.author, faculty_ids: [c.fid], students: c.stu, external_contributors: c.ext
  })],
  [Patent, 'PAT', 'patent_id', null, null, (c) => ({
    patent_title: `System and Method for ${c.topic}`, author_names: c.fname, application_number: `TEST-APP-00${c.i + 1}`, patent_number: `TEST-PAT-00${c.i + 1}`,
    status: at(['Granted', 'Published', 'Filed', 'Granted', 'Published'], c.i), country: 'India', centres: 'Delhi', date_of_filing: new Date(Date.UTC(c.y, 6, 10 + c.i)),
    date_of_award: new Date(Date.UTC(c.y, 10, 10 + c.i)), patent_awarding_agency: 'Indian Patent Office', academic_year: c.ay, link_to_patent: link,
    faculty_members: c.member, students: c.stu
  })],
  [PhdDefence, 'PHD', 'defence_id', null, null, (c) => ({
    enrollment_no: `TEST/PHD/0${c.i + 1}`, student_name: at(['Nidhi Arora', 'Varun Sethi', 'Pooja Menon', 'Arjun Das', 'Simran Gill'], c.i), thesis_title: c.topic, thesis_type: 'PhD',
    supervisor_id: c.fid, supervisor_name: c.fname, supervision_location: 'DTU, Delhi', date_of_registration: new Date(Date.UTC(c.y - 5, 7, 1)),
    date_of_defence: new Date(Date.UTC(c.y, 8, 14 + c.i)), date_of_result_notification: new Date(Date.UTC(c.y, 9, 5 + c.i)), result_outcome: 'Accepted', academic_year: c.ay,
    co_supervisors: [{ affiliation_type: 'External', external_name: 'Dr. Neha Rao', external_affiliation: 'IIT Delhi' }],
    committee_members: [{ name: 'Dr. Manoj Kumar', role: 'Chairperson' }]
  })],
  [FacultyActivity, 'FDP', 'activity_id', 'program_id', 'fdp', (c) => ({
    faculty_id: c.fid, program_title: `Teaching ${c.course} with Modern Tools`, type_of_program: at(['FDP', 'Workshop', 'Seminar'], c.i), level: at(['National', 'International', 'Institutional'], c.i),
    mode: at(['Offline', 'Online', 'Hybrid'], c.i), duration_days: 5, organising_body: 'DTU', funding_agency: 'AICTE', venue: 'DTU Campus', ...span(c.y, 9, 5),
    outcome: 'Certificate received', academic_year: c.ay, faculty_participants: c.member
  })],
  [FacultyActivity, 'VIS', 'activity_id', 'visit_id', 'visit', (c) => ({
    faculty_id: c.fid, organisation_name: at(['IIT Delhi', 'CDAC Noida', 'IIIT Hyderabad', 'Texas Instruments', 'IIT Kanpur'], c.i), title: `Visit on ${c.topic}`,
    visit_type: at(['Academic', 'Industry', 'Research'], c.i), purpose: 'Joint discussion and lab tour', location: at(['New Delhi', 'Noida', 'Hyderabad', 'Bengaluru', 'Kanpur'], c.i),
    ...span(c.y, 10, 2), same_institute_affiliation: false, academic_year: c.ay, faculty_participants: c.member, student_recipients: c.stu
  })],
  [FacultyActivity, 'AFF', 'activity_id', 'affiliation_id', 'affiliation', (c) => ({
    faculty_id: c.fid, professional_body_name: at(['IEEE', 'ACM', 'CSI', 'IETE', 'ISTE'], c.i), membership_id: `TEST-MEM-0${c.i + 1}`, type_of_membership: at(['Annual', 'Life'], c.i),
    position_held: 'Member', level: at(['International', 'International', 'National'], c.i), area_of_support: c.course, start_date: new Date(Date.UTC(c.y, 6, 1)), end_date: new Date(Date.UTC(c.y + 1, 5, 30)),
    status: at(['Active', 'Lifetime'], c.i), academic_year: c.ay, remarks, link
  })],
  [FacultyActivity, 'ICT', 'activity_id', 'ict_id', 'ict', (c) => ({
    faculty_id: c.fid, faculty_name: c.fname, course_name: c.course, academic_year: c.ay, semester: String(c.i + 3), ict_mode: at(['Blended', 'Smart Class', 'Flipped Classroom'], c.i),
    ict_tools_used: ['Moodle', 'Google Classroom'], e_resources_and_techniques_used: 'NPTEL videos and online quizzes', no_of_ict_enabled_classrooms: c.i + 2,
    ict_classroom_rooms: [`${c.dept}-10${c.i + 1}`, `${c.dept}-20${c.i + 1}`], impact: 'Higher attendance', remarks, evidence_link: link
  })],
  [FacultyActivity, 'AWD', 'activity_id', 'award_id', 'award', (c) => ({
    faculty_id: c.fid, name_of_award: at(['Best Researcher Award', 'Excellence in Teaching Award', 'Young Innovator Award', 'Best Project Guide Award', 'Research Excellence Award'], c.i),
    type_of_award: at(['University', 'National', 'State'], c.i), category_of_award: at(['Research', 'Teaching', 'Innovation'], c.i), name_of_organisation: 'DTU', awarding_agency: 'DTU', agency_type: 'Government',
    date_of_award: new Date(Date.UTC(c.y, 8, 5 + c.i)), monetary_value: 25000 + c.i * 5000, year: String(c.y), academic_year: c.ay, faculty_recipients: c.member, student_recipients: c.stu
  })],
  [FacultyActivity, 'ECO', 'activity_id', 'econtent_id', 'econtent', (c) => ({
    faculty_id: c.fid, name_of_module: `Introduction to ${c.course}`, type_of_content: at(['Video', 'Interactive', 'Text'], c.i), platform: at(['SWAYAM', 'DTU Moodle'], c.i), platform_type: at(['National', 'Institutional'], c.i),
    date_of_launching: new Date(Date.UTC(c.y, 7, 16)), target_audience: 'UG', duration_hours: 6 + c.i, learning_outcome: `Understand the basics of ${c.course}`,
    course_id: `TEST-CRS-${c.i + 1}`, course_name: c.course, course_code: c.code, link, academic_year: c.ay
  })],
  [FacultyActivity, 'FFS', 'activity_id', 'support_id', 'financial_support', (c) => ({
    faculty_id: c.fid, title_of_event: `Conference on ${c.course}`, event_type: at(['Conference', 'Workshop', 'STTP'], c.i), level: at(['National', 'International'], c.i), funding_agency: 'DTU', host_institution: at(['NIT Trichy', 'IIT Bombay', 'IIIT Delhi'], c.i),
    location: at(['Trichy', 'Mumbai', 'New Delhi'], c.i), purpose: 'Paper presentation', amount: 15000 + c.i * 4000, date_start: span(c.y, 11, 3).start_date, date_end: span(c.y, 11, 3).end_date,
    academic_year: c.ay, outcome: 'Paper presented', link, faculty_participants: [{ faculty_id: c.fid, role: 'Recipient' }], external_contributors: c.ext
  })],
  [ResearchProject, 'FND', 'project_id', 'funding_id', 'funding', (c) => ({
    title: c.topic, title_research: c.topic, role: at(['PI', 'Co-PI'], c.i), type_of_project: at(['Sponsored Research', 'Internal Project'], c.i), funding_agency_name: at(['DST', 'DTU', 'SERB', 'MeitY', 'AICTE'], c.i),
    funding_type: 'Government', sanction_number: `TEST/SAN/00${c.i + 1}`, year_of_sanction: String(c.y), amount: 800000 + c.i * 350000, total_amount_sanctioned: 800000 + c.i * 350000, total_amount_used_this_year: 200000 + c.i * 50000,
    start_date: new Date(Date.UTC(c.y, 6, 15)), end_date: new Date(Date.UTC(c.y + 2, 6, 14)), status: 'Ongoing', academic_year: c.ay, remarks, faculty_involved: c.member, students_involved: c.stu,
    manpower_details: [{ name: 'Rakesh Singh', role: 'JRF', name_of_post: 'JRF', number_of_posts: 1 }]
  })],
  [ResearchProject, 'CON', 'project_id', 'consultancy_id', 'consultancy', (c) => ({
    title: `${c.course} Advisory`, name_of_project: `${c.course} Advisory`, agency_name: at(['BSNL', 'Delhi Metro', 'Infosys', 'BEL', 'NIC'], c.i), type_of_agency: at(['Government', 'Government', 'Non-Government'], c.i),
    consultancy_type: at(['Technical', 'Management'], c.i), grant_amount: 300000 + c.i * 60000, revenue_generated: 250000 + c.i * 50000, ...span(c.y, 8, 90), duration_start_date: span(c.y, 8, 90).start_date, status: 'Completed',
    year_of_consultancy: String(c.y), academic_year: c.ay, remarks, faculty_involved: c.member, students_involved: c.stu
  })],
  [ResearchProject, 'COR', 'project_id', 'training_id', 'corporate_training', (c) => ({
    title: `${c.course} for Professionals`, name_of_program: `${c.course} for Professionals`, agency_name: at(['TCS', 'HCL', 'Wipro', 'BHEL', 'Tech Mahindra'], c.i), agency_contact_details: 'training@example.invalid', number_of_faculties: 2,
    number_of_students: 4 + c.i, number_of_external_trainees: 25 + c.i * 5, no_of_participants: 30 + c.i * 5, type_of_agency: at(['Private', 'Industry', 'Private', 'Government'], c.i), duration_start_date: span(c.y, 10, 5).start_date, ...span(c.y, 10, 5),
    year_of_training: String(c.y), academic_year: c.ay, revenue_generated: 120000 + c.i * 30000, mode_of_training: at(['Offline', 'Online', 'Hybrid'], c.i), outcome: 'All participants certified', remarks, link,
    faculty_involved: c.lead, students_involved: [{ student_id: c.sid, role: 'Assistant' }], external_trainers: c.ext
  })],
  [Collaboration, 'ACT', 'collaboration_id', 'activity_id', 'activity', (c) => ({
    title: `Joint Workshop on ${c.course}`, title_of_activity: `Joint Workshop on ${c.course}`, name_of_collaborative_agency: at(['Nokia', 'IBM India', 'IIIT Delhi', 'Intel', 'Microsoft'], c.i), type_of_activity: at(['Industry', 'Research', 'Student Exchange'], c.i),
    nature_of_activity: 'Hands-on workshop', number_of_participants: 40 + c.i * 10, source_of_financial_support: 'Industry partner', funding_amount: 80000 + c.i * 10000, duration: '3 days', level: at(['National', 'International'], c.i),
    ...span(c.y, 9, 3), year: String(c.y), academic_year: c.ay, faculty_associations: c.member, student_associations: c.stu
  })],
  [Collaboration, 'EXC', 'collaboration_id', 'activity_id', 'exchange', (c) => ({
    title: `Exchange on ${c.topic}`, type_of_activity: at(['Faculty Exchange', 'Research Collaboration', 'Joint Project', 'Student Exchange'], c.i), name_of_institution: at(['NUS Singapore', 'IIT Bombay', 'TU Munich', 'IISc Bengaluru', 'University of Leeds'], c.i),
    level: at(['International', 'National'], c.i), ...span(c.y, 8, 60), number_of_participants: 3 + c.i, funding_agency: 'DTU', funding_amount: 200000 + c.i * 25000, academic_year: c.ay, year: String(c.y), nature_of_collaboration: 'Joint research and seminars',
    outcome: 'Joint paper in progress', remarks, link, faculty_associations: [{ faculty_id: c.fid, role: 'Lead' }], student_associations: [{ student_id: c.sid, role: 'Researcher' }], external_contributors: c.ext
  })],
  [Collaboration, 'MOU', 'collaboration_id', 'mou_id', 'mou', (c) => ({
    organisation_name: at(['TCS Research', 'IIT Delhi', 'CDAC', 'Bharat Electronics', 'Red Hat'], c.i), title: `MoU on ${c.course}`, type_of_mou: at(['Industry', 'Academic', 'Research'], c.i), purpose: 'Joint projects and internships',
    activities_under_mou: [{ activity_title: 'Internships' }, { activity_title: 'Guest lectures' }], level: 'National', start_date: new Date(Date.UTC(c.y, 7, 1)), end_date: new Date(Date.UTC(c.y + 3, 6, 31)), year_of_signing: String(c.y), year: String(c.y), academic_year: c.ay,
    faculty_associations: c.member, student_associations: c.stu
  })],
  [Collaboration, 'OUT', 'collaboration_id', 'activity_id', 'outreach', (c) => ({
    title: at(['Digital Literacy Camp', 'Tree Plantation Drive', 'Coding for Schools', 'Electronics for Beginners', 'Cyber Safety Camp'], c.i), title_of_activity: at(['Digital Literacy Camp', 'Tree Plantation Drive', 'Coding for Schools', 'Electronics for Beginners', 'Cyber Safety Camp'], c.i),
    type_of_activity: at(['Awareness Camp', 'Environmental', 'Educational Program', 'Community Service'], c.i), ...span(c.y, 11, 2), location: at(['Bawana', 'Rohini', 'Narela'], c.i), geo_tag_location_link: link, academic_year: c.ay,
    no_of_participants: 60 + c.i * 15, target_beneficiaries: 'School students', sponsoring_agency: 'NSS', outcome: 'Good local response', remarks, link,
    faculty_associations: c.lead, student_associations: [{ student_id: c.sid, role: 'Volunteer' }], external_contributors: c.ext
  })],
  [Training, 'STF', 'training_id', 'training_record_id', 'staff', (c) => ({
    title: 'Office Software Training', name_of_official: at(['Ramesh Kumar', 'Sunil Yadav', 'Kavita Sharma', 'Deepak Gupta', 'Anita Rawat'], c.i), program_name: at(['Office Software Training', 'e-Office Workshop', 'Lab Safety Course', 'Accounts and Records', 'Digital Filing'], c.i),
    type_of_training: at(['Workshop', 'Short-term Course', 'Seminar'], c.i), mode: at(['Offline', 'Online', 'Hybrid'], c.i), ...span(c.y, 9, 3), academic_year: c.ay, organising_agency: 'DTU', funding_details: 'Institute fund', outcome: 'Completed', remarks, link,
    participants: c.lead, external_participants: c.ext
  })],
  [Training, 'PRO', 'training_id', 'training_record_id', 'professional', (c) => ({
    title: `${c.course} Lab Skills`, title_of_event: `${c.course} Lab Skills`, type_of_training: at(['FDP', 'Workshop', 'Seminar'], c.i), mode: at(['Offline', 'Online', 'Hybrid'], c.i), year_of_training: String(c.y), academic_year: c.ay, ...span(c.y, 10, 5),
    number_of_participants: 25 + c.i * 5, sponsoring_agencies: 'AICTE', outcome: 'Certificates issued', remarks, link, faculty_participants: c.lead, student_participants: [{ student_id: c.sid, role: 'Support' }], external_contributors: c.ext
  })],
  [Training, 'MEN', 'training_id', 'mentor_record_id', 'mentoring', (c) => ({
    title: 'Student Wellbeing Session', faculty_id: c.fid, activity_type: at(['Mentorship', 'Stress Management Workshop', 'Counselling Session', 'Motivational Talk'], c.i), academic_year: c.ay, semester: String(c.i + 3), mentor_mentee_ratio: '1:20', number_of_participants: 20 + c.i,
    target_group: 'Students', mode: at(['Group', 'Individual'], c.i), date_of_activity: new Date(Date.UTC(c.y, 8, 12 + c.i)), duration_hours: 2, organizer_name: 'Counselling Cell', mentor_name: c.fname, student_details: '20 UG students', outcome: 'Students felt supported',
    feedback_summary: 'Positive', remarks, evidence_link: link
  })],
  [Training, 'CAP', 'training_id', 'scheme_id', 'capability', (c) => ({
    title: at(['Spoken English', 'Interview Skills', 'Python Basics', 'Remedial Maths', 'Presentation Skills'], c.i), name_of_scheme: at(['Spoken English', 'Interview Skills', 'Python Basics', 'Remedial Maths', 'Presentation Skills'], c.i),
    type_of_scheme: at(['Language', 'Soft Skills', 'ICT Tools', 'Remedial Classes', 'Soft Skills'], c.i), academic_year: c.ay, semester: String(c.i + 1), ...span(c.y, 8, 30), no_of_students_enrolled: 45 + c.i * 5, name_of_agencies_involved: 'DTU Training Cell', mode: at(['Offline', 'Online', 'Hybrid'], c.i),
    outcome: 'Course completed', remarks, link, faculty_ids: c.lead, students: [{ ...c.stu[0], role: 'Participant' }], external_contributors: c.ext
  })],
  [StudentActivity, 'EXM', 'activity_id', 'exam_record_id', 'exam', (c) => ({
    student_id: c.sid, student_name: c.sname, name_of_exam: at(['GATE', 'GRE', 'UPSC ESE', 'GATE', 'ISRO Scientist Exam'], c.i), type_of_exam: at(['GATE', 'GRE', 'Government', 'GATE', 'PSU'], c.i), level_of_exam: at(['National', 'International', 'National'], c.i),
    year_of_qualifying: String(c.y), academic_year: c.ay, rank_or_score: at(['412', '325', '88', '640', '57'], c.i), attempt_number: 1, programme_applied_for: 'M.Tech', result_status: at(['Qualified', 'Passed', 'Not Qualified', 'Qualified', 'Qualified'], c.i), remarks, link
  })],
  [StudentActivity, 'HED', 'activity_id', 'record_id', 'higher_ed', (c) => ({
    student_id: c.sid, student_name: c.sname, institution_joined: at(['IIT Bombay', 'Infosys', 'TU Munich', 'Texas Instruments', 'IISc Bengaluru'], c.i), country: at(['India', 'India', 'Germany', 'India', 'India'], c.i), level_of_study: 'PG', programme_type: 'Full-time',
    details_of_programme: at(['M.Tech Computer Science', 'Graduate Engineer', 'MSc Informatics', 'VLSI Engineer', 'M.Tech AI'], c.i), mentor_name: c.fname, academic_year: c.ay, year_of_joining: String(c.y), current_status: at(['Ongoing', 'Placed'], c.i), remarks, link
  })],
  [StudentActivity, 'PRF', 'activity_id', 'performance_id', 'performance', (c) => ({
    student_id: c.sid, student_name: c.sname, academic_year: c.ay, year: String(c.y), name_of_award: at(['Smart India Hackathon', 'Inter-College Debate', 'Startup Idea Contest', 'Robotics Challenge', 'Inter-University Football'], c.i), type_of_activity: at(['Innovation', 'Cultural', 'Innovation', 'Academic', 'Sports'], c.i),
    level_of_award: at(['National', 'State', 'Institutional'], c.i), category: at(['Team', 'Individual'], c.i), position_or_rank: String((c.i % 3) + 1), organizing_body: 'Test Organising Body', outcome: 'Winner', remarks, link,
    students: [{ ...c.stu[0], student_aadhar: '0000-0000-0000', role: 'Winner' }], external_participants: [{ name: 'Tara Singh', role: 'Participant', affiliation: 'NSUT' }]
  })],
  [StudentActivity, 'SFS', 'activity_id', 'support_id', 'financial_support', (c) => ({
    student_id: c.sid, student_name: c.sname, date_of_event: new Date(Date.UTC(c.y, 9, 8 + c.i)), name_of_event: at(['Merit Scholarship', 'Conference Travel Support', 'Research Fellowship'], c.i), type_of_support: at(['Scholarship', 'Travel Grant', 'Fellowship'], c.i), funding_agency: 'DTU',
    academic_year: c.ay, amount_of_support: 20000 + c.i * 5000, outcome: 'Amount released', remarks, link, students_supported: [{ student_id: c.sid, student_name: c.sname, amount: 20000 + c.i * 5000, pan_no: 'TESTP0000T' }], external_recipients: [{ name: 'Tara Singh', amount: 5000, pan_no: 'TESTP0001T' }]
  })],
  [DepartmentResource, 'LIB', 'resource_id', 'book_id', 'library', (c) => ({
    title_of_book: `${c.course}: Concepts and Practice`, author: at(['S. Iyer', 'R. Malhotra', 'P. Banerjee'], c.i), publisher: at(['Pearson', 'McGraw Hill', 'PHI Learning'], c.i), year_of_publication: String(c.y), academic_year: c.ay, isbn_number: `978-0-0000-020${c.i + 1}-0`, edition: `${c.i + 4}th`,
    type_of_book: at(['Textbook', 'Reference', 'eBook'], c.i), no_of_copies: 10 + c.i * 3, no_of_students_using: 60 + c.i * 12, remarks, link
  })],
  [DepartmentResource, 'ITS', 'resource_id', 'stock_id', 'it_stock', (c) => ({
    lab_name: `${c.course} Lab`, faculty_id: c.fid, no_of_desktops: 30 + c.i * 5, no_of_servers: 1 + c.i, no_of_workstations: 4 + c.i, no_of_hpcs: 1, total_storage_tb: String(20 + c.i * 8), internet_bandwidth_mbps: '1000', software_list: 'Python, MATLAB, VS Code', total_cost: 2500000 + c.i * 300000,
    funding_source: 'Institute fund', year_of_installation: String(c.y), year_of_purchase: String(c.y), academic_year: c.ay, condition_status: at(['Working', 'Working', 'Under Maintenance'], c.i), usage_purpose: at(['Teaching', 'Research', 'Mixed'], c.i), remarks
  })],
  [DepartmentResource, 'SCH', 'resource_id', 'scheme_id', 'scheme', (c) => ({
    name_of_scheme: at(['DST-FIST Support', 'AICTE Training Scheme', 'Innovation Grant', 'Chips to Startup', 'MODROBS Lab Upgrade'], c.i), type_of_scheme: at(['Research Project', 'FDP', 'Innovation', 'Training'], c.i), name_of_organisation: at(['DST', 'AICTE', 'DTU', 'MeitY', 'AICTE'], c.i), funding_agency: at(['DST', 'AICTE', 'DTU', 'MeitY', 'AICTE'], c.i),
    sanction_number: `TEST/SCH/00${c.i + 1}`, principal_investigator: c.fname, co_investigators: 'Dr. Manoj Kumar', year_of_sanction: String(c.y), academic_year: c.ay, funds_amount: 900000 + c.i * 200000, duration_start_date: new Date(Date.UTC(c.y, 7, 1)), end_date: new Date(Date.UTC(c.y + 2, 6, 31)),
    status: at(['Ongoing', 'Submitted', 'Completed'], c.i), outcome: 'New equipment added', remarks, link
  })]
];

const baseUri = (process.env.MONGODB_URI || '').replace(/\/+$/, '');
await mongoose.connect(baseUri ? `${baseUri}/apar` : 'mongodb://localhost:27017/apar');
try {
  const metadata = () => ({ created_by: TAG, change_log: [{ action: 'created', user_id: TAG }] });
  const docs = TABLES.flatMap(([Model, prefix, idField, ownId, type, fields]) => ROWS.map((r, i) => {
    const id = `TEST-${prefix}-${i + 1}`;
    return new Model({ [idField]: id, ...(ownId && { [ownId]: id }), ...(type && { type }), department_id: r.dept, ...fields(ctx(r, i)), metadata: metadata() });
  }));
  // Check everything before touching the database.
  for (const doc of docs) await doc.validate();

  let removed = 0;
  for (const Model of new Set(TABLES.map(([M]) => M))) removed += (await Model.deleteMany({ 'metadata.created_by': TAG })).deletedCount;
  console.log(`Removed ${removed} old test records`);

  if (!process.argv.includes('--remove')) {
    for (const doc of docs) await doc.save();
    console.log(`Added ${docs.length} test records`);
  }
} finally {
  await mongoose.disconnect();
}
