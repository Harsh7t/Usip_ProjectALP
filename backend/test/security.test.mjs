// Security regression checks. Run: npm test   (no database needed)
// Boots the real Express app + Socket.IO on a random port and asserts that the
// endpoints which used to be reachable without a session are now closed, plus
// the pure authorization helpers.
process.env.JWT_SECRET ||= 'test-only-secret-test-only-secret-test-only';
process.env.CSRF_SECRET ||= 'test-only-csrf-test-only-csrf-test-only-csrf';
process.env.ORIGIN = 'http://localhost:3000';

import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { io as ioClient } from 'socket.io-client';

const { app } = await import('../src/app.js');
const { initializeSocket } = await import('../src/config/socket.js');
const { hasAnyRole } = await import('../src/middlewares/auth.middleware.js');
const { assertOwnRecord, assertAssignedOfficer } = await import('../src/utils/apar-access.js');

const server = createServer(app);
initializeSocket(server);
await new Promise((resolve) => server.listen(0, resolve));
const base = `http://localhost:${server.address().port}`;
test.after(() => server.close());

// Get a CSRF token + cookie so that write requests reach the auth layer.
const csrfRes = await fetch(`${base}/api/v1/csrf-token`);
const csrfToken = (await csrfRes.json()).data.csrfToken;
const csrfCookie = csrfRes.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
const write = (method, path, body = {}) => fetch(base + path, {
  method,
  headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken, Cookie: csrfCookie },
  body: JSON.stringify(body)
});

test('department routes require a session (were fully open)', async () => {
  assert.equal((await fetch(`${base}/api/v1/departments/get`)).status, 401);
  assert.equal((await fetch(`${base}/api/v1/departments/get/CSE`)).status, 401);
  assert.equal((await write('POST', '/api/v1/departments/set', { department_id: 'X' })).status, 401);
  assert.equal((await write('PUT', '/api/v1/departments/update/CSE', { department_name: 'x' })).status, 401);
  assert.equal((await write('DELETE', '/api/v1/departments/delete/CSE')).status, 401);
});

test('uploaded files are not served anonymously', async () => {
  assert.equal((await fetch(`${base}/uploads/anything.pdf`)).status, 401);
  assert.equal((await fetch(`${base}/temp/anything.pdf`)).status, 404);
});

test('upload endpoint is behind CSRF and auth', async () => {
  const noCsrf = await fetch(`${base}/api/v1/upload`, { method: 'POST' });
  assert.equal(noCsrf.status, 403);
  assert.equal((await write('POST', '/api/v1/upload')).status, 401);
});

test('sensitive APAR endpoints reject anonymous callers', async () => {
  for (const path of ['/api/v1/apar/profile/all', '/api/v1/apar/mongo/document?path=document/a/b/c.pdf', '/api/v1/apar/mongo/list?ay=2025-26']) {
    assert.equal((await fetch(base + path)).status, 401, path);
  }
  assert.equal((await write('DELETE', '/api/v1/apar/profile/FAC001')).status, 401);
  assert.equal((await write('POST', '/api/v1/apar/mongo/check-duplicate', {})).status, 401);
});

test('user provisioning needs the provision token', async () => {
  const res = await write('POST', '/api/v1/auth/register', { userId: 'FAC001', role: 'IQAC Head', password: 'Whatever12345' });
  assert.equal(res.status, 403);
});

test('CORS does not echo unknown origins', async () => {
  const res = await fetch(`${base}/api/v1/csrf-token`, { headers: { Origin: 'https://evil.example' } });
  assert.equal(res.headers.get('access-control-allow-origin'), null);
});

test('Socket.IO refuses connections without a session', async () => {
  const socket = ioClient(base, { transports: ['websocket'], reconnection: false });
  const outcome = await new Promise((resolve) => {
    socket.on('connect', () => resolve('connected'));
    socket.on('connect_error', (err) => resolve(err.message));
  });
  socket.close();
  assert.equal(outcome, 'Authentication required');
});

test('cookies are Secure only when the deployment is HTTPS', async () => {
  const { useSecureCookies } = await import('../src/utils/jwt.js');
  assert.equal(useSecureCookies({ NODE_ENV: 'production', ORIGIN: 'https://app.example.edu' }), true);
  assert.equal(useSecureCookies({ NODE_ENV: 'production' }), true);
  assert.equal(useSecureCookies({ NODE_ENV: 'production', ORIGIN: 'https://app.example.edu, http://localhost:3000' }), true);
  assert.equal(useSecureCookies({ NODE_ENV: 'production', ORIGIN: 'http://localhost:3000' }), false);
  assert.equal(useSecureCookies({ ORIGIN: 'https://app.example.edu' }), false);
});

test('role helper checks active and system role', () => {
  assert.equal(hasAnyRole({ role: 'Officer (Graded)', systemRole: 'IQAC Head' }, ['IQAC Head']), true);
  assert.equal(hasAnyRole({ role: 'Officer (Graded)', systemRole: 'Faculty Member' }, ['IQAC Head', 'Department HOD']), false);
  assert.equal(hasAnyRole(undefined, ['IQAC Head']), false);
});

test('APAR writes are limited to the caller\'s own record', () => {
  const user = { id: '65f0aa', userId: 'FAC_001', role: 'Reporting Officer' };
  assert.doesNotThrow(() => assertOwnRecord(user, 'fac_001'));
  assert.throws(() => assertOwnRecord(user, 'FAC_002'), /only modify your own/);
  assert.throws(() => assertOwnRecord(user, { $ne: null }), /only modify your own/);
});

test('assessment needs the matching officer role and cannot be self-issued', async () => {
  await assert.rejects(assertAssignedOfficer({ userId: 'FAC_001', role: 'Officer (Graded)' }, 'FAC_002', 'reporting'), /Only a Reporting Officer/);
  await assert.rejects(assertAssignedOfficer({ userId: 'FAC_001', role: 'Reporting Officer' }, 'FAC_002', 'reviewing'), /Only a Reviewing Officer/);
  await assert.rejects(assertAssignedOfficer({ userId: 'FAC_001', role: 'Reporting Officer' }, 'fac_001', 'reporting'), /cannot assess your own/);
});

// ---------------------------------------------------------------------------
// Record-level access in the IQAC modules
// ---------------------------------------------------------------------------
const { createRecordScopeGuard, enforceOwnDepartment, recordLoaders } = await import('../src/middlewares/record-scope.middleware.js');
const { routePermissions } = await import('../src/config/permissions.js');

// Runs a middleware and reports 'next' or the HTTP status it failed with.
const run = (middleware, req) => new Promise((resolve) => {
  middleware(req, {}, (err) => resolve(err ? err.statusCode : 'next'));
});
const fakeRecords = { own: { department_id: 'CSE' }, other: { department_id: 'ECE' } };
const loadFake = async (id) => fakeRecords[id] ?? null;
const journalGuard = createRecordScopeGuard('/api/v1/journal_research_papers', loadFake);
const studentGuard = createRecordScopeGuard('/api/v1/students', loadFake);
const hod = { role: 'Department HOD', systemRole: 'Department HOD', departmentId: 'CSE' };
const iqacHead = { role: 'IQAC Head', systemRole: 'IQAC Head' };
const hodInAparSession = { role: 'Officer (Graded)', systemRole: 'Department HOD', departmentId: 'CSE' };
const facultyInAparSession = { role: 'Officer (Graded)', systemRole: 'Faculty Member', departmentId: 'CSE' };

test('IQAC Head reaches every record', async () => {
  assert.equal(await run(journalGuard, { user: iqacHead, method: 'PUT', path: '/update/other' }), 'next');
});

test('HOD reaches own-department records only', async () => {
  assert.equal(await run(journalGuard, { user: hod, method: 'GET', path: '/get' }), 'next');
  assert.equal(await run(journalGuard, { user: hod, method: 'GET', path: '/get/own' }), 'next');
  assert.equal(await run(journalGuard, { user: hod, method: 'PUT', path: '/update/own' }), 'next');
  assert.equal(await run(journalGuard, { user: hod, method: 'GET', path: '/get/other' }), 403);
  assert.equal(await run(journalGuard, { user: hod, method: 'PUT', path: '/update/other' }), 403);
  assert.equal(await run(journalGuard, { user: hod, method: 'GET', path: '/department/ECE' }), 403);
  assert.equal(await run(journalGuard, { user: hod, method: 'GET', path: '/department/CSE' }), 'next');
});

test('HOD guard fails closed on odd paths, unknown records and missing department', async () => {
  // Express would still route these to /update/:id
  assert.equal(await run(journalGuard, { user: hod, method: 'PUT', path: '/UPDATE/other' }), 403);
  assert.equal(await run(journalGuard, { user: hod, method: 'PUT', path: '/update/other/' }), 403);
  assert.equal(await run(journalGuard, { user: hod, method: 'PUT', path: '/update/missing' }), 404);
  assert.equal(await run(journalGuard, { user: hod, method: 'GET', path: '/something/else' }), 404);
  assert.equal(await run(journalGuard, { user: { ...hod, departmentId: null }, method: 'GET', path: '/get' }), 403);
});

test('APAR sessions get the dropdown lists and nothing else', async () => {
  for (const user of [facultyInAparSession, hodInAparSession]) {
    assert.equal(await run(studentGuard, { user, method: 'GET', path: '/get' }), 'next');
    assert.equal(await run(studentGuard, { user, method: 'GET', path: '/get/own' }), 403);
    assert.equal(await run(journalGuard, { user, method: 'GET', path: '/get' }), 403);
    assert.equal(await run(journalGuard, { user, method: 'PUT', path: '/update/own' }), 403);
    assert.equal(await run(journalGuard, { user, method: 'POST', path: '/set' }), 403);
  }
});

test('HOD cannot create in, or move a record to, another department', async () => {
  assert.equal(await run(enforceOwnDepartment, { user: hod, method: 'POST', body: { department_id: 'ECE' } }), 403);
  assert.equal(await run(enforceOwnDepartment, { user: hod, method: 'PUT', body: { department_id: ['CSE', 'ECE'] } }), 403);
  assert.equal(await run(enforceOwnDepartment, { user: hod, method: 'PUT', body: { department_id: 'CSE' } }), 'next');
  assert.equal(await run(enforceOwnDepartment, { user: iqacHead, method: 'POST', body: { department_id: 'ECE' } }), 'next');

  const created = { user: hod, method: 'POST', body: { title: 't' } };
  assert.equal(await run(enforceOwnDepartment, created), 'next');
  assert.equal(created.body.department_id, 'CSE');
});

test('every IQAC module has a record loader and no faculty write access', () => {
  const modulePaths = Object.keys(routePermissions)
    .filter((path) => !['/api/v1/departments', '/api/v1/auth/admin/users'].includes(path));
  assert.equal(modulePaths.length, 36);
  for (const path of modulePaths) {
    assert.equal(typeof recordLoaders[path], 'function', `no loader for ${path}`);
    for (const method of ['POST', 'PUT', 'PATCH', 'DELETE']) {
      assert.ok(!routePermissions[path][method].includes('Faculty Member'), `${method} ${path}`);
    }
  }
  assert.ok(!routePermissions['/api/v1/faculty'].GET.includes('Faculty Member'));
});

// --- the same rules through the real HTTP stack, with the database stubbed ---
const { User } = await import('../src/models/user.model.js');
const { Publication } = await import('../src/models/publication.model.js');
const { Student } = await import('../src/models/student.model.js');
const { signAccessToken } = await import('../src/utils/jwt.js');

const sessions = new Map();
User.findById = async (id) => sessions.get(String(id)) ?? null;

let storedPaper = null;
let lastListQuery = null;
let updates = 0;
Publication.findOne = async () => (storedPaper ? { toObject: () => storedPaper } : null);
Publication.find = (query) => ({ sort: async () => { lastListQuery = query; return []; } });
Publication.findOneAndUpdate = async () => { updates += 1; return null; };
Student.find = () => ({
  sort: async () => [{ toObject: () => ({ student_id: 'S1', name: 'A Student', enrollment_no: 'E1', department_id: 'ECE', email: 's1@x.test', phone: '999', date_of_birth: '2000-01-01' }) }]
});

// Opens a session the way login does and returns request helpers bound to it.
const signIn = async ({ id, systemRole, activeRole = systemRole, departmentId }) => {
  const token = signAccessToken({ sub: id, role: activeRole });
  sessions.set(id, {
    _id: id, user_id: id, email: `${id}@x.test`, role: systemRole, department_id: departmentId,
    session_token: token, session_expires_at: new Date(Date.now() + 60_000)
  });
  const authCookie = `access_token=${token}`;
  const res = await fetch(`${base}/api/v1/csrf-token`, { headers: { Cookie: authCookie } });
  const token2 = (await res.json()).data.csrfToken;
  const cookie = [authCookie, ...res.headers.getSetCookie().map((c) => c.split(';')[0])].join('; ');
  return {
    get: (path) => fetch(base + path, { headers: { Cookie: cookie } }),
    send: (method, path, body) => fetch(base + path, {
      method,
      headers: { Cookie: cookie, 'X-CSRF-Token': token2, ...(body instanceof FormData ? {} : { 'Content-Type': 'application/json' }) },
      body: body instanceof FormData ? body : JSON.stringify(body)
    })
  };
};

test('over HTTP: HOD is confined to their department', async () => {
  const cseHod = await signIn({ id: 'hod-cse', systemRole: 'Department HOD', departmentId: 'CSE' });
  const paper = (department_id) => ({ paper_id: 'P1', department_id, title: 't', faculty_members: [], students: [] });

  storedPaper = paper('ECE');
  assert.equal((await cseHod.get('/api/v1/journal_research_papers/get/P1')).status, 403);
  assert.equal((await cseHod.send('PUT', '/api/v1/journal_research_papers/update/P1', { title: 'changed' })).status, 403);
  assert.equal((await cseHod.send('PUT', '/api/v1/journal_research_papers/UPDATE/P1', { title: 'changed' })).status, 403);
  assert.equal(updates, 0);

  storedPaper = paper('CSE');
  assert.equal((await cseHod.get('/api/v1/journal_research_papers/get/P1')).status, 200);
  assert.equal((await cseHod.send('PUT', '/api/v1/journal_research_papers/update/P1', { title: 'changed' })).status, 200);
  assert.equal(updates, 1);

  // moving an own record to another department: JSON and multipart bodies
  assert.equal((await cseHod.send('PUT', '/api/v1/journal_research_papers/update/P1', { department_id: 'ECE' })).status, 403);
  const form = new FormData();
  form.append('department_id', 'ECE');
  assert.equal((await cseHod.send('PUT', '/api/v1/journal_research_papers/update/P1', form)).status, 403);
  assert.equal((await cseHod.send('POST', '/api/v1/journal_research_papers/set', { department_id: 'ECE', title: 't' })).status, 403);
  assert.equal(updates, 1);

  // the list is filtered to the HOD's department
  assert.equal((await cseHod.get('/api/v1/journal_research_papers/get')).status, 200);
  assert.equal(lastListQuery.department_id, 'CSE');
});

test('over HTTP: IQAC Head is not restricted', async () => {
  const head = await signIn({ id: 'iqac-head', systemRole: 'IQAC Head' });
  storedPaper = { paper_id: 'P1', department_id: 'ECE', title: 't', faculty_members: [], students: [] };
  assert.equal((await head.get('/api/v1/journal_research_papers/get/P1')).status, 200);
  assert.equal((await head.send('PUT', '/api/v1/journal_research_papers/update/P1', { title: 'x' })).status, 200);
});

test('over HTTP: an APAR session cannot read or change IQAC records', async () => {
  const sessionsToTry = [
    await signIn({ id: 'fac-1', systemRole: 'Faculty Member', activeRole: 'Officer (Graded)', departmentId: 'CSE' }),
    await signIn({ id: 'hod-apar', systemRole: 'Department HOD', activeRole: 'Reporting Officer', departmentId: 'CSE' })
  ];
  storedPaper = { paper_id: 'P1', department_id: 'CSE', title: 't', faculty_members: [], students: [] };
  const before = updates;

  for (const session of sessionsToTry) {
    assert.equal((await session.get('/api/v1/journal_research_papers/get')).status, 403);
    assert.equal((await session.get('/api/v1/journal_research_papers/get/P1')).status, 403);
    assert.equal((await session.send('PUT', '/api/v1/journal_research_papers/update/P1', { title: 'x' })).status, 403);
    assert.equal((await session.send('POST', '/api/v1/journal_research_papers/set', { title: 'x' })).status, 403);
    assert.equal((await session.get('/api/v1/faculty/get')).status, 403);

    // the student dropdown still works, without contact details
    const res = await session.get('/api/v1/students/get');
    assert.equal(res.status, 200);
    const [student] = (await res.json()).data;
    assert.equal(student.name, 'A Student');
    assert.equal(student.enrollment_no, 'E1');
    for (const field of ['email', 'phone', 'date_of_birth']) {
      assert.ok(!(field in student), `student list leaked ${field}`);
    }
  }
  assert.equal(updates, before);
});
