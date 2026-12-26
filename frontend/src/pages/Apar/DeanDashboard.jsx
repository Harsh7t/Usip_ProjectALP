import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { signOutToHome } from '../../utils/signOut.js';
import { useSelector } from 'react-redux';
import { aparFormReportingService } from '../../services/apar_form_reporting.service.js';
import { DepartmentService } from '../../services/department.services.js';
import PageHeader from '../../components/atelier/PageHeader.jsx';
import StatusTag from '../../components/atelier/StatusTag.jsx';
import { getCurrentAcademicYear, getLastAcademicYears } from '../../utils/academicYears.js';

const normalizeAY = (value) => String(value || '').replace(/\s+/g, '').replace(/\//g, '-').trim();

const formatDate = (value) => {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleDateString();
};

export default function DeanDashboard() {
  const { user } = useSelector((state) => state.aparAuth);
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState({ totalFaculty: 0, submittedCount: 0, notSubmittedCount: 0 });
  const [currentAY, setCurrentAY] = useState(getCurrentAcademicYear());
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [logoutLoading, setLogoutLoading] = useState(false);
  const [error, setError] = useState('');
  const [departments, setDepartments] = useState([]);
  const [selectedDepartment, setSelectedDepartment] = useState('all');
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [selectedFaculty, setSelectedFaculty] = useState(null);
  const [facultyHistory, setFacultyHistory] = useState(null);
  const [historyLoading, setHistoryLoading] = useState(false);

  const availableYears = useMemo(() => getLastAcademicYears(10), []);

  const loadDepartments = useCallback(async () => {
    try {
      const response = await DepartmentService.getDepartmentList();
      setDepartments(Array.isArray(response) ? response : []);
    } catch (err) {
      console.error('failed to load departments', err);
    }
  }, []);

  const loadRows = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await aparFormReportingService.getDeanStatus(normalizeAY(currentAY), selectedDepartment);
      setRows(Array.isArray(response?.rows) ? response.rows : []);
      setSummary({
        totalFaculty: response?.totalFaculty || 0,
        submittedCount: response?.submittedCount || 0,
        notSubmittedCount: response?.notSubmittedCount || 0
      });
    } catch (err) {
      console.error('failed to load dean apar status', err);
      setError(err?.response?.data?.message || 'Failed to load APAR status');
      setRows([]);
      setSummary({ totalFaculty: 0, submittedCount: 0, notSubmittedCount: 0 });
    } finally {
      setLoading(false);
    }
  }, [currentAY, selectedDepartment]);

  useEffect(() => {
    loadDepartments();
  }, [loadDepartments]);

  useEffect(() => {
    loadRows();
  }, [loadRows]);

  const filteredRows = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    if (!query) return rows;
    return rows.filter((row) => [
      row.name,
      row.faculty_id,
      row.email,
      row.designation,
      row.status
    ].filter(Boolean).some((value) => String(value).toLowerCase().includes(query)));
  }, [rows, searchTerm]);

  const handleLogout = async () => {
    try {
      setLogoutLoading(true);
      await signOutToHome();
    } finally {
      setLogoutLoading(false);
    }
  };

  const loadFacultyHistory = useCallback(async (facultyId, ay) => {
    setHistoryLoading(true);
    try {
      const response = await aparFormReportingService.getFacultyHistoryByDean(facultyId, ay);
      setFacultyHistory(Array.isArray(response) ? response : []);
    } catch (err) {
      console.error('failed to load faculty history', err);
      setFacultyHistory([]);
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  const handleStatusClick = useCallback(async (row) => {
    setSelectedFaculty(row);
    setStatusModalOpen(true);
    await loadFacultyHistory(row.faculty_id, row.ay);
  }, [loadFacultyHistory]);

  return (
    <div className="min-h-screen px-5 py-6 md:px-10">
      <div className="mx-auto max-w-7xl">
        <PageHeader
          title="Dean APAR Dashboard"
          subtitle="See who has submitted their appraisal, by department and year."
          backTo="/"
          actions={
            <button type="button" onClick={handleLogout} disabled={logoutLoading} className="at-btn">
              {logoutLoading ? 'Signing out…' : 'Sign Out'}
            </button>
          }
        />

        <dl className="mb-8 grid grid-cols-3 border-y border-ink/20">
          {[
            ['Faculty', summary.totalFaculty],
            ['Submitted', summary.submittedCount],
            ['Not submitted', summary.notSubmittedCount],
          ].map(([label, value]) => (
            <div key={label} className="border-l border-ink/20 py-4 pl-4 first:border-l-0 first:pl-0 sm:pl-6">
              <dt className="text-sm text-ink/75">{label}</dt>
              <dd className="at-title text-headline">{value}</dd>
            </div>
          ))}
        </dl>

        <div className="mb-6 grid gap-4 sm:grid-cols-[auto_auto_minmax(0,1fr)] sm:items-end">
          <label className="text-sm">
            <span className="mb-1.5 block font-medium">Academic year</span>
            <select value={currentAY} onChange={(event) => setCurrentAY(event.target.value)} className="w-full py-2.5 pl-4">
              {availableYears.map((year) => (
                <option key={year} value={year}>{year}</option>
              ))}
            </select>
          </label>
          <label className="text-sm">
            <span className="mb-1.5 block font-medium">Department</span>
            <select value={selectedDepartment} onChange={(event) => setSelectedDepartment(event.target.value)} className="w-full py-2.5 pl-4">
              <option value="all">All Departments</option>
              {departments.map((dept) => (
                <option key={dept.department_id} value={dept.department_id}>{dept.department_name}</option>
              ))}
            </select>
          </label>
          <label className="text-sm sm:justify-self-end">
            <span className="mb-1.5 block font-medium">Search</span>
            <input
              type="search"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Name, ID, email or status"
              className="w-full px-4 py-2.5 sm:w-72"
            />
          </label>
        </div>

        {loading ? (
          <p role="status" className="py-12 text-ink/75">Loading APAR status…</p>
        ) : error ? (
          <p role="alert" className="border-l-2 border-status-bad py-1 pl-4 font-medium text-status-bad">{error}</p>
        ) : filteredRows.length === 0 ? (
          <p className="py-12 text-ink/80">
            {rows.length === 0 ? 'No faculty records found for this selection.' : 'No matching faculty records found.'}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="at-table min-w-[48rem]">
              <thead>
                <tr>
                  <th scope="col">Faculty member</th>
                  <th scope="col">Designation</th>
                  <th scope="col">Submitted</th>
                  <th scope="col">APAR status</th>
                  <th scope="col">Last updated</th>
                </tr>
              </thead>
              <tbody>
                {filteredRows.map((row) => (
                  <tr key={row.faculty_id}>
                    <td>
                      <div className="font-medium">{row.name}</div>
                      <div className="text-label text-ink/70">{row.faculty_id}{row.email && <>, {row.email}</>}</div>
                    </td>
                    <td>{row.designation || '–'}</td>
                    <td>{row.hasSubmitted ? 'Yes' : 'No'}</td>
                    <td>
                      <button
                        type="button"
                        onClick={() => handleStatusClick(row)}
                        title="See status history"
                        className="at-link cursor-pointer text-left"
                      >
                        <StatusTag status={row.status || 'Unknown'} />
                      </button>
                    </td>
                    <td className="whitespace-nowrap tabular-nums text-ink/80">{formatDate(row.updatedAt || row.submittedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {user?.departmentId && (
          <p className="mt-4 text-label text-ink/70">Mapped department/faculty: {user.departmentId}</p>
        )}

        {statusModalOpen && selectedFaculty && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4">
            <div role="dialog" aria-modal="true" aria-labelledby="status-title" className="flex max-h-[85vh] w-full max-w-2xl flex-col border border-ink bg-sheet">
              <div className="flex items-start justify-between gap-6 border-b border-ink/20 px-6 py-5">
                <h2 id="status-title">{selectedFaculty.name}</h2>
                <button
                  type="button"
                  onClick={() => {
                    setStatusModalOpen(false);
                    setSelectedFaculty(null);
                  }}
                  className="at-link text-sm"
                >
                  Close
                </button>
              </div>
              <div className="overflow-y-auto px-6 py-6">
                <dl className="grid grid-cols-2 gap-x-8 gap-y-4 text-sm sm:grid-cols-4">
                  {[
                    ['Faculty ID', selectedFaculty.faculty_id],
                    ['Current status', <StatusTag key="status" status={selectedFaculty.status || 'Unknown'} />],
                    ['Academic year', selectedFaculty.ay],
                    ['Last updated', formatDate(selectedFaculty.updatedAt || selectedFaculty.submittedAt)],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <dt className="text-ink/70">{label}</dt>
                      <dd className="font-medium">{value}</dd>
                    </div>
                  ))}
                </dl>

                <h3 className="mt-8 border-b border-ink/60 pb-2 font-medium">Status History</h3>
                {historyLoading ? (
                  <p role="status" className="py-4 text-sm text-ink/75">Loading history…</p>
                ) : facultyHistory && facultyHistory.length > 0 ? (
                  <ul>
                    {facultyHistory.map((historyItem, index) => (
                      <li key={index} className="border-b border-ink/15 py-3 text-sm">
                        <StatusTag status={historyItem.status} />
                        <p className="mt-1 text-ink/80">
                          Academic year {historyItem.ay}, updated {formatDate(historyItem.updatedAt)}
                          {historyItem.timeline?.submitted_at && <>, submitted {formatDate(historyItem.timeline.submitted_at)}</>}
                        </p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="py-4 text-sm text-ink/75">No history available</p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
