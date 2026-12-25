import React, { useEffect, useRef, useState, useCallback } from 'react'
import { signOutToHome } from '../../utils/signOut.js';
import { useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { aparFormReportingService } from '../../services/apar_form_reporting.service.js'
import { DepartmentService } from '../../services/department.services.js'
import PageHeader from '../../components/atelier/PageHeader.jsx'
import StatusTag from '../../components/atelier/StatusTag.jsx'
import { useSocket } from '../../context/SocketContext.jsx'

export default function ReportingDashboard() {
  /* ... inside component ... */
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [logoutLoading, setLogoutLoading] = useState(false)
  const [viewMode, setViewMode] = useState('pending') // 'pending' or 'archive'

  // Filter States
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedDept, setSelectedDept] = useState('')
  const [departments, setDepartments] = useState([])

  const navigate = useNavigate()
  const { role } = useSelector(state => state.aparAuth)
  const userRole = role || 'Reporting Officer'

  const { socket } = useSocket()
  const lastRefreshRef = useRef(0)

  useEffect(() => {
    let cancelled = false

    const loadDepartments = async () => {
      try {
        const response = await DepartmentService.getDepartments()
        const list = response?.data || response || []
        if (!cancelled) setDepartments(Array.isArray(list) ? list : [])
      } catch (err) {
        console.error('failed to load departments', err)
        if (!cancelled) setDepartments([])
      }
    }

    loadDepartments()

    return () => {
      cancelled = true
    }
  }, [])

  const loadRows = useCallback(async () => {
    try {
      setLoading(true)
      let resp;
      const isArchive = viewMode === 'archive'

      if (userRole === 'Reviewing Officer') {
        resp = await aparFormReportingService.getPendingReviews(null, isArchive)
      } else {
        resp = await aparFormReportingService.getAssigned(null, isArchive)
      }

      const data = resp?.rows || resp?.data || resp || []
      const mapped = (data || []).map(r => ({
        id: `${r.faculty_id}-${r.ay}`,
        name: r.name || r.title || r.faculty_id,
        designation: r.designation,
        department: r.dept_name || r.department || r.dept,
        ay: r.ay,
        submissionDate: r.date || null,
        status: r.status || null,
        reviewing_query: r.reviewing_query,
        query_comment: r.query_comment,
        raw: r
      }))
      setRows(mapped)
    } catch (err) {
      console.error('failed to load list', err)
    } finally {
      setLoading(false)
    }
  }, [userRole, viewMode])

  useEffect(() => {
    loadRows()
  }, [loadRows])

  // Real-time refresh for officer dashboards when APAR status changes
  useEffect(() => {
    if (!socket) return

    const shouldRefresh = (n) => {
      const type = (n?.type || '').toString()
      const link = (n?.link || '').toString()
      return type.startsWith('APAR_') || link.includes('/apar')
    }

    const onNotification = async (notification) => {
      if (!shouldRefresh(notification)) return
      const now = Date.now()
      if (now - lastRefreshRef.current < 1000) return
      lastRefreshRef.current = now
      await loadRows()
    }

    socket.on('notification', onNotification)
    return () => socket.off('notification', onNotification)
  }, [socket, loadRows])

  const handleReview = (faculty, action = 'view') => {
    navigate('/apar-form', { state: { selectedFaculty: faculty, action } })
  }

  const handleLogout = async () => {
    try {
      setLogoutLoading(true)
      await signOutToHome()
    } finally {
      setLogoutLoading(false)
    }
  }

  // Filtered Rows
  const filteredRows = rows.filter(row => {
    const matchesSearch =
      (row.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (row.designation || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (row.id || '').toLowerCase().includes(searchTerm.toLowerCase());

    const selectedDepartment = departments.find((dept) => (dept.department_id || dept.department_name) === selectedDept)
    const matchesDept = selectedDept
      ? (row.department === selectedDept || row.department === selectedDepartment?.department_name)
      : true;

    return matchesSearch && matchesDept;
  });

  /* ... render ... */
  return (
    <div className="min-h-screen px-5 py-6 md:px-10">
      <div className="mx-auto max-w-7xl">
        <PageHeader
          title={`${userRole} Dashboard`}
          subtitle="Assess the appraisals sent to you, and look back at the ones you have finished."
          backTo="/"
          actions={
            <button type="button" onClick={handleLogout} disabled={logoutLoading} className="at-btn">
              {logoutLoading ? 'Signing out…' : 'Sign Out'}
            </button>
          }
        />

        <div className="mb-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-4 border-b border-ink/20">
          <div className="flex gap-7">
            {[
              ['pending', 'Pending Actions'],
              ['archive', 'Archive / History'],
            ].map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                onClick={() => setViewMode(mode)}
                aria-pressed={viewMode === mode}
                className={`-mb-px cursor-pointer border-b-3 pb-3 pt-2 transition-colors duration-200 hover:text-oxblood ${viewMode === mode ? 'border-oxblood font-medium text-ink' : 'border-transparent text-ink/75'}`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="flex w-full flex-col gap-3 pb-3 sm:w-auto sm:flex-row">
            <input
              type="search"
              aria-label="Search by name or designation"
              placeholder="Search name or designation"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="px-4 py-2.5 text-sm sm:w-64"
            />
            <select
              aria-label="Department"
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              className="py-2.5 pl-4 text-sm"
            >
              <option value="">All Departments</option>
              {departments.map((dept) => (
                <option key={dept.department_id || dept.department_name} value={dept.department_id || dept.department_name}>
                  {dept.department_name || dept.department_id}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <p role="status" className="py-12 text-ink/75">Loading appraisals…</p>
        ) : filteredRows.length === 0 ? (
          <div className="py-12">
            <p className="text-xl font-medium">
              {rows.length === 0
                ? (viewMode === 'pending' ? 'No pending actions' : 'No archived records')
                : 'No matching records'}
            </p>
            <p className="mt-2 max-w-[60ch] text-ink/80">
              {rows.length === 0
                ? 'APAR forms that need your attention will appear here.'
                : 'Try a different search or department.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="at-table min-w-[48rem]">
              <thead>
                <tr>
                  <th scope="col">Faculty member</th>
                  <th scope="col">Academic year</th>
                  <th scope="col">Department</th>
                  <th scope="col">Status</th>
                  <th scope="col" className="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredRows.map(f => {
                  const query = f.status === 'Query Raised by Reviewing officer'
                    ? (f.reviewing_query || f.query_comment || 'No details provided')
                    : f.status?.includes('Query') ? f.query_comment : ''
                  return (
                    <tr key={f.id}>
                      <td>
                        <div className="font-medium">{f.name}</div>
                        <div className="text-label text-ink/70">{f.designation}</div>
                      </td>
                      <td className="whitespace-nowrap tabular-nums">{f.ay}</td>
                      <td>{f.department}</td>
                      <td>
                        <StatusTag status={f.status || 'Unknown'} />
                        {query && <p className="mt-1.5 max-w-[42ch] border-l-2 border-status-warn pl-3 text-label text-ink/80">{query}</p>}
                      </td>
                      <td className="whitespace-nowrap text-right">
                        {viewMode === 'archive' && (
                          <button type="button" onClick={() => handleReview(f, 'view')} className="at-link">View</button>
                        )}
                        {viewMode !== 'archive' && userRole === 'Reporting Officer' && ['Submitted', 'Query Raised', 'Query Raised by Reviewing officer'].includes(f.status) && (
                          <button type="button" onClick={() => handleReview(f, 'edit')} className="at-btn at-btn-primary">Review & Verify</button>
                        )}
                        {viewMode !== 'archive' && userRole === 'Reviewing Officer' && f.status === 'Forwarded by Reporting officer' && (
                          <button type="button" onClick={() => handleReview(f, 'edit')} className="at-btn at-btn-primary">Review & Assess</button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
