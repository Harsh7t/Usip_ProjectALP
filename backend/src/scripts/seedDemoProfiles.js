/**
 * Demo profile seeder: gives every demo user a complete (fake) APAR profile so the
 * profile form passes validation. Only blank fields are filled, so re-running is safe
 * and real data is never overwritten. Run seedUser.js first (users must exist).
 *
 *   node src/scripts/seedDemoProfiles.js
 *
 * All values (Aadhaar, PAN, phones, addresses) are fake demo data.
 */
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { User } from '../models/user.model.js';
import { FacultyProfile } from '../models/facultyProfile.model.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

// g=gender dob=birth join=joining date grade yrs=experience spec=specializations phd=institute
const DEMO = {
  IQAC001: { g: 'Male', dob: '1975-06-15', join: '2005-07-18', grade: 'Level 14', yrs: 21, spec: ['Quality Assurance', 'Higher Education Management'], phd: 'IIT Delhi' },
  DEAN_ACAD: { g: 'Female', dob: '1968-03-22', join: '1996-08-01', grade: 'Level 15', yrs: 30, spec: ['Academic Administration', 'Curriculum Design'], phd: 'IIT Kanpur' },
  HOD_CSE: { g: 'Male', dob: '1974-09-10', join: '2004-07-12', grade: 'Level 14', yrs: 22, spec: ['Software Engineering', 'Data Mining'], phd: 'IIT Delhi' },
  REV_OFFICER: { g: 'Male', dob: '1972-12-05', join: '2002-01-15', grade: 'Level 14', yrs: 24, spec: ['Operating Systems', 'Cloud Computing'], phd: 'IIIT Delhi' },
  FAC_PAWAN: { g: 'Male', dob: '1987-11-26', join: '2020-12-24', grade: 'Level 10', yrs: 12, spec: ['Machine Learning', 'Internet of Things'], phd: 'NIT Kurukshetra' },
  FAC_ANURAG: { g: 'Male', dob: '1984-04-18', join: '2012-07-02', grade: 'Level 11', yrs: 14, spec: ['Computer Networks', 'Cyber Security'], phd: 'IIT Roorkee' },
  FAC_GUNJAN: { g: 'Female', dob: '1986-08-30', join: '2013-08-05', grade: 'Level 11', yrs: 13, spec: ['Database Systems', 'Big Data Analytics'], phd: 'JNU' },
  FAC_ADITI_ZEAR: { g: 'Female', dob: '1990-01-01', join: '2020-07-01', grade: 'Level 10', yrs: 6, spec: ['Computer Science', 'Algorithms'], phd: 'IIIT Delhi' },
  FAC_PRAMA_BISHNOI: { g: 'Female', dob: '1991-01-01', join: '2020-07-01', grade: 'Level 10', yrs: 6, spec: ['Information Technology', 'Web Technologies'], phd: 'IIIT Delhi' },
  FAC_BINDU_VERMA: { g: 'Female', dob: '1992-01-01', join: '2020-07-01', grade: 'Level 10', yrs: 6, spec: ['Data Analytics', 'Computer Vision'], phd: 'IIIT Delhi' }
};

const isBlank = (v) =>
  v == null || v === '' || (Array.isArray(v) && !v.length) || (v instanceof Date && v.getFullYear() < 1950);
const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v) && !(v instanceof Date);

// Keep existing non-blank values, fall back to the demo value.
const fillBlanks = (cur = {}, def) =>
  Object.fromEntries(Object.entries(def).map(([k, d]) => [k, isObj(d) ? fillBlanks(cur?.[k], d) : isBlank(cur?.[k]) ? d : cur[k]]));

const buildDefaults = (u, p, n) => ({
  basic_info: {
    // The profile form only allows letters/spaces in the name, so no "Dr." dots.
    full_name: (u.name || u.user_id).replace(/\./g, ''),
    aadhaar_card: String(300000000000 + n * 1111111111).slice(0, 12),
    caste_category: 'General', gender: p.g, date_of_birth: new Date(p.dob),
    nationality: 'Indian', marital_status: 'Married', pan_card: `DEMOP${1000 + n}Q`
  },
  contact_info: {
    mobile_number: `98100${10000 + n}`, alternate_mobile_number: `98100${20000 + n}`, email_address: u.email,
    current_address: `Faculty Residence ${10 + n}, Delhi Technological University, Bawana Road`,
    city: 'Delhi', state: 'Delhi', postal_code: '110042',
    permanent_address: `H-${20 + n}, Sector 7, Dwarka`, permanent_city: 'Delhi', permanent_state: 'Delhi', permanent_postal_code: '110075',
    emergency_contact_name: 'Demo Contact', emergency_contact_number: `98100${30000 + n}`
  },
  professional_info: {
    faculty_staff_id: `DTU/${u.department_id}/${100 + n}`, designation: u.designation, department: u.department_id,
    specialization: p.spec, date_of_joining: new Date(p.join), date_of_continuous_employment: new Date(p.join),
    employment_type: 'Permanent', present_grade: p.grade, years_of_experience: p.yrs,
    office_location: `${u.department_id} Department, Room ${200 + n}`, office_contact_number: `011278710${10 + n}`
  }
});

const qualifications = (p) => [
  { degree: 'Ph.D.', course: 'Ph.D.', field_of_study: 'Computer Science', institution_name: p.phd, university_board: p.phd, year_of_passing: 2012, status: 'Completed', percentage_cgpa: '8.8' },
  { degree: 'M.Tech', course: 'M.Tech', field_of_study: 'Computer Engineering', institution_name: 'Delhi College of Engineering', university_board: 'University of Delhi', year_of_passing: 2008, status: 'Completed', percentage_cgpa: '8.4' }
];

const baseUri = (process.env.MONGODB_URI || '').replace(/\/+$/, '');
await mongoose.connect(baseUri ? `${baseUri}/apar` : 'mongodb://localhost:27017/apar');

let n = 0;
for (const [id, p] of Object.entries(DEMO)) {
  n += 1;
  const u = await User.findOne({ user_id: id }).lean();
  if (!u) { console.log(`skip ${id} (user not found, run seedUser.js first)`); continue; }
  const cur = (await FacultyProfile.findOne({ faculty_id: id }).lean()) || {};
  const set = fillBlanks(cur, buildDefaults(u, p, n));
  set.educational_qualifications = cur.educational_qualifications?.length ? cur.educational_qualifications : qualifications(p);
  await FacultyProfile.updateOne({ faculty_id: id }, { $set: set }, { upsert: true });
  console.log(`profile ready: ${id}`);
}
await mongoose.disconnect();
