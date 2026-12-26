import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { signOutToHome } from '../../utils/signOut.js';
import { useLocation, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { AparFormGradedService } from '../../services/apar_form_graded.services.js';
import { aparInitializeSession } from '../../store/slices/aparAuthSlice.js';
import NotificationBell from '../../components/NotificationBell.jsx';
import { useSocket } from '../../context/SocketContext.jsx';
import { Api } from '../../api/Api.js';
import { toast } from 'sonner';

import AparTimeline from '../../components/AparTimeline.jsx';
import PageHeader from '../../components/atelier/PageHeader.jsx';
import StatusTag from '../../components/atelier/StatusTag.jsx';
import { getCurrentAcademicYear, getLastAcademicYears } from '../../utils/academicYears.js';

export default function OfficerDashboard() {
    const navigate = useNavigate();
    const notice = useLocation().state?.notice;
    const dispatch = useDispatch();
    const { user } = useSelector((state) => state.aparAuth);
    const [showStatusModal, setShowStatusModal] = useState(false);
    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(true);
    const [logoutLoading, setLogoutLoading] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleteLoading, setDeleteLoading] = useState(false);

    const { socket } = useSocket();
    const lastRefreshRef = useRef(0);
    const fileInputRef = useRef(null);
    const [avatarUploading, setAvatarUploading] = useState(false);

    // 1. Replaced hardcoded CURRENT_AY with state
    const [currentAY, setCurrentAY] = useState(() => getCurrentAcademicYear());

    // Defensive: ensure both ay and currentAY are strings and trimmed
    const normalizeAY = (val) =>
        String(val)
            .replace(/\s+/g, '')
            .replace(/\//g, '-')
            .trim();

    // 2. Generate a dynamic list of Academic Years for the dropdown
    const availableYears = useMemo(() => {
        const yearsSet = new Set(getLastAcademicYears(10));
        // Add any years that exist in the user's history
        history.forEach(h => {
            if (h?.ay) yearsSet.add(normalizeAY(h.ay));
        });

        // Sort descending (newest first)
        return Array.from(yearsSet).sort((a, b) => {
            const aStart = parseInt(String(a).split('-')[0]) || 0;
            const bStart = parseInt(String(b).split('-')[0]) || 0;
            return bStart - aStart;
        });
    }, [history]);

    // Derive archive years from fetched history + current AY (most recent first)
    const archiveYears = (() => {
        const yearsSet = new Set();
        if (currentAY) yearsSet.add(normalizeAY(currentAY));
        history.forEach(h => {
            if (h && h.ay) yearsSet.add(normalizeAY(h.ay));
        });
        const arr = Array.from(yearsSet);
        arr.sort((a, b) => {
            const aStart = parseInt(String(a).split('-')[0]) || 0;
            const bStart = parseInt(String(b).split('-')[0]) || 0;
            return bStart - aStart;
        });
        return arr.slice(0, 5); // last 5 years
    })();

    const fetchHistory = useCallback(async () => {
        if (!user) return;
        try {
            const res = await AparFormGradedService.getHistory();
            const data = res.data || res; // Handle ApiResponse wrapper
            setHistory(Array.isArray(data) ? data : []);
        } catch (e) {
            console.error('Failed to fetch history', e);
        }
    }, [user]);

    useEffect(() => {
        (async () => {
            if (!user) return;
            try {
                await fetchHistory();
            } finally {
                setLoading(false);
            }
        })();
    }, [user, fetchHistory]);

    // Real-time refresh when APAR/IQAC pushes a notification
    useEffect(() => {
        if (!socket || !user) return;

        const shouldRefresh = (n) => {
            const type = (n?.type || '').toString();
            const link = (n?.link || '').toString();
            return (
                type.startsWith('APAR_') ||
                type === 'IQAC_UPDATE' ||
                link.includes('/apar')
            );
        };

        const onNotification = async (notification) => {
            if (!shouldRefresh(notification)) return;
            const now = Date.now();
            if (now - lastRefreshRef.current < 1000) return; // simple throttle
            lastRefreshRef.current = now;
            await fetchHistory();
        };

        socket.on('notification', onNotification);
        return () => socket.off('notification', onNotification);
    }, [socket, user, fetchHistory]);

    const handleLogout = async () => {
        try {
            setLogoutLoading(true);
            await signOutToHome();
        } finally {
            setLogoutLoading(false);
        }
    };

    const handleStartOrEdit = (ay) => {
        navigate('/apar-form', { state: { ay } });
    };

    const canDeleteForm = (form) => {
        const status = form?.status || 'Draft';
        return [
            'Draft',
            'Query Raised',
            'Query Raised by Reporting officer',
            'Query Raised by Reviewing officer',
            'not_filled'
        ].includes(status);
    };

    const requestDeleteForm = (form, ay) => {
        if (!form) return;
        setDeleteTarget({
            faculty_id: form.faculty_id || user?.userId || user?.id,
            ay,
            status: form.status || 'Draft'
        });
    };

    const confirmDeleteForm = async () => {
        if (!deleteTarget) return;
        try {
            setDeleteLoading(true);
            await AparFormGradedService.deleteForm(deleteTarget.faculty_id, deleteTarget.ay);
            toast.success('APAR form deleted permanently');
            setDeleteTarget(null);
            await fetchHistory();
        } catch (err) {
            console.error('Failed to delete APAR form', err);
            toast.error(err?.response?.data?.message || 'Failed to delete APAR form');
        } finally {
            setDeleteLoading(false);
        }
    };

    console.log('APAR Dashboard Debug:', { history, currentAY });

    const computedExternalImage = (name) => `https://dtu.ac.in/modules/facilities/people/faculty/userimages/${String(name || '').replace(/^(Dr\.|Dr|Professor|Prof\.|Prof|Mr\.|Mr|Ms\.|Ms|Mrs\.|Mrs)\s+/i, '').toLowerCase().replace(/\s+/g, '')}.jpg`;
    const avatarSrc = user?.avatar?.startsWith('profilepicture/')
        ? `${new Api().client.defaults.baseURL}/apar/mongo/document?path=${encodeURIComponent(user.avatar)}`
        : user?.avatar || computedExternalImage(user?.name);

    const handleAvatarSelected = async (e) => {
        const file = e?.target?.files?.[0];
        if (!file) return;
        if (!file.type || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
            toast.error('Please choose a JPEG, PNG or WebP photo');
            e.target.value = '';
            return;
        }

        setAvatarUploading(true);
        try {
            const api = new Api();
            const formData = new FormData();
            formData.append('file', file);
            const response = await api.client.post('/apar/auth/profile/avatar', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            if (response?.data?.data) {
                await dispatch(aparInitializeSession());
                toast.success('Profile picture updated');
            } else {
                throw new Error('Invalid response from server');
            }
        } catch (err) {
            console.error('Avatar upload failed', err);
            toast.error(err?.response?.data?.message || 'Avatar upload failed');
        } finally {
            setAvatarUploading(false);
            if (e.target) e.target.value = '';
        }
    };

    const currentYearForm = history.find(
        f => normalizeAY(f.ay) === normalizeAY(currentAY)
    );

    if (loading) {
        return (
            <div className="flex min-h-screen items-center justify-center">
                <p role="status" className="text-ink/75">Loading dashboard…</p>
            </div>
        );
    }

    const status = currentYearForm?.status || 'Draft';
    const isLocked = status === 'Submitted' || status.includes('Forwarded') || status.includes('Accepted');
    const officerQuery = !currentYearForm ? '' :
        status === 'Query Raised by Reporting officer' ? (currentYearForm.reporting_query || currentYearForm.query_comment) :
            status === 'Query Raised by Reviewing officer' ? (currentYearForm.reviewing_query || currentYearForm.query_comment) :
                currentYearForm.query_comment;

    return (
        <div className="min-h-screen px-5 py-6 md:px-10">
            <div className="mx-auto max-w-5xl">
                <PageHeader
                    title="Officer Dashboard"
                    subtitle="Fill in, submit and follow your annual performance appraisal."
                    backTo="/"
                    actions={
                        <>
                            <button type="button" onClick={() => navigate('/apar/iqac-approvals')} className="at-btn">
                                IQAC Approvals
                            </button>
                            <button type="button" onClick={() => navigate('/apar/profile')} className="at-btn">
                                Profile
                            </button>
                            <button type="button" onClick={handleLogout} disabled={logoutLoading} className="at-btn">
                                {logoutLoading ? 'Signing out…' : 'Sign Out'}
                            </button>
                        </>
                    }
                />

                {notice && (
                    <p role="status" className="mb-8 border-l-2 border-status-warn pl-4 font-medium text-status-warn">
                        {notice}
                    </p>
                )}

                {user?.name && (
                    <section className="mb-10 flex items-start gap-5 sm:items-center sm:gap-7">
                        <div className="shrink-0">
                            <img
                                src={avatarSrc}
                                alt={user.name}
                                className="h-28 w-24 border border-ink/20 bg-sheet object-cover object-top"
                                onError={(e) => {
                                    e.target.onerror = null;
                                    if (user?.avatar) {
                                        e.target.src = computedExternalImage(user?.name);
                                        return;
                                    }
                                    e.target.style.display = 'none';
                                }}
                            />
                            <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                disabled={avatarUploading}
                                className="at-link mt-2 text-label"
                            >
                                {avatarUploading ? 'Uploading…' : 'Change photo'}
                            </button>
                            <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={handleAvatarSelected} className="hidden" />
                        </div>
                        <div className="min-w-0">
                            <h2 className="at-title text-chapter">{user.name}</h2>
                            {user.designation && <p className="mt-1">{user.designation}</p>}
                            <dl className="mt-3 flex flex-wrap gap-x-8 gap-y-1 text-sm">
                                {[
                                    ['Department', user.department],
                                    ['ID', user.user_id],
                                    ['Email', user.email],
                                ].filter(([, value]) => value).map(([label, value]) => (
                                    <div key={label} className="flex gap-2">
                                        <dt className="text-ink/70">{label}</dt>
                                        <dd className="break-all">{value}</dd>
                                    </div>
                                ))}
                            </dl>
                        </div>
                    </section>
                )}

                <section className="at-sheet mb-12">
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-ink/20 px-5 py-4 sm:px-8">
                        <h2 className="at-title text-chapter">APAR for {currentAY}</h2>
                        <label className="flex items-center gap-3 text-sm">
                            <span className="text-ink/70">Academic year</span>
                            <select
                                value={currentAY}
                                onChange={(e) => setCurrentAY(e.target.value)}
                                className="cursor-pointer py-2.5 pl-4 font-medium"
                            >
                                {availableYears.map(year => (
                                    <option key={year} value={year}>{year}</option>
                                ))}
                            </select>
                        </label>
                    </div>

                    <div className="px-5 py-7 sm:px-8">
                        {currentYearForm ? (
                            <>
                                <StatusTag status={status} className="text-xl" />
                                <dl className="mt-4 flex flex-wrap gap-x-10 gap-y-2 text-sm">
                                    {[
                                        ['Last updated', new Date(currentYearForm.updatedAt).toLocaleDateString()],
                                        ...(status !== 'Draft' ? [
                                            ['Reporting officer', currentYearForm.reporting_officer_name],
                                            ['Reviewing officer', currentYearForm.reviewing_officer_name],
                                        ] : []),
                                    ].filter(([, value]) => value).map(([label, value]) => (
                                        <div key={label}>
                                            <dt className="text-ink/70">{label}</dt>
                                            <dd className="font-medium">{value}</dd>
                                        </div>
                                    ))}
                                </dl>

                                {status.includes('Query') && officerQuery && (
                                    <div className="mt-5 max-w-[70ch] border-l-2 border-status-warn pl-4">
                                        <p className="text-sm font-medium text-status-warn">Comments from the officer</p>
                                        <p className="mt-1">{officerQuery}</p>
                                    </div>
                                )}

                                <div className="mt-7 flex flex-wrap gap-3">
                                    <button type="button" onClick={() => handleStartOrEdit(currentAY)} className="at-btn at-btn-primary">
                                        {isLocked ? 'View APAR Form' : 'Continue Editing'}
                                    </button>
                                    <button type="button" onClick={() => setShowStatusModal(true)} className="at-btn">
                                        Track Journey
                                    </button>
                                    {canDeleteForm(currentYearForm) && (
                                        <button
                                            type="button"
                                            onClick={() => requestDeleteForm(currentYearForm, currentAY)}
                                            className="at-btn at-btn-danger sm:ml-auto"
                                        >
                                            Delete Draft
                                        </button>
                                    )}
                                </div>
                            </>
                        ) : (
                            <>
                                <p className="text-xl font-medium">Not started yet</p>
                                <p className="mt-2 max-w-[60ch] text-ink/80">
                                    You haven&rsquo;t started your appraisal report for {currentAY}. You can save it as a draft and come back to it.
                                </p>
                                <button type="button" onClick={() => handleStartOrEdit(currentAY)} className="at-btn at-btn-primary mt-6">
                                    Start New APAR
                                </button>
                            </>
                        )}
                    </div>
                </section>

                <section className="mb-12">
                    <h2 className="at-title text-chapter">Last five years</h2>
                    <div className="mt-3 overflow-x-auto">
                        <table className="at-table min-w-[36rem]">
                            <thead>
                                <tr>
                                    <th scope="col">Academic year</th>
                                    <th scope="col">Status</th>
                                    <th scope="col">Last updated</th>
                                    <th scope="col" className="text-right">Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {archiveYears.map((year) => {
                                    const form = history.find(f => normalizeAY(f.ay) === normalizeAY(year));
                                    return (
                                        <tr key={year}>
                                            <td className="whitespace-nowrap font-medium tabular-nums">{year}</td>
                                            <td>
                                                <StatusTag status={form ? (form.status || 'Draft') : 'Not Filled'} />
                                                {form && form.status && form.status !== 'Draft' && (
                                                    <div className="mt-1 text-label text-ink/70">
                                                        {form.reporting_officer_name && <div>Reporting officer: {form.reporting_officer_name}</div>}
                                                        {form.reviewing_officer_name && <div>Reviewing officer: {form.reviewing_officer_name}</div>}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="whitespace-nowrap tabular-nums text-ink/80">
                                                {form ? new Date(form.updatedAt).toLocaleDateString() : '–'}
                                            </td>
                                            <td className="whitespace-nowrap text-right">
                                                {form ? (
                                                    <div className="flex justify-end gap-5">
                                                        <button type="button" onClick={() => handleStartOrEdit(year)} className="at-link">
                                                            View
                                                        </button>
                                                        {canDeleteForm(form) && (
                                                            <button
                                                                type="button"
                                                                onClick={() => requestDeleteForm(form, year)}
                                                                className="at-link text-status-bad decoration-status-bad/50"
                                                            >
                                                                Delete
                                                            </button>
                                                        )}
                                                    </div>
                                                ) : (
                                                    <span className="text-ink/70">No record</span>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </section>

                {showStatusModal && currentYearForm && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4">
                        <div role="dialog" aria-modal="true" aria-labelledby="journey-title" className="flex max-h-[85vh] w-full max-w-lg flex-col border border-ink bg-sheet">
                            <div className="flex items-start justify-between gap-6 border-b border-ink/20 px-6 py-5">
                                <h3 id="journey-title" className="at-title text-chapter">APAR journey, {currentAY}</h3>
                                <button type="button" onClick={() => setShowStatusModal(false)} className="at-link text-sm">
                                    Close
                                </button>
                            </div>
                            <div className="overflow-y-auto px-6 py-6">
                                {!currentYearForm.history || currentYearForm.history.length === 0 ? (
                                    <p className="text-ink/80">Nothing to show yet. Each step appears here once the form is submitted.</p>
                                ) : (
                                    <ol>
                                        {currentYearForm.history.slice().reverse().map((event, eventIdx) => (
                                            <li key={eventIdx} className="border-b border-ink/15 py-4 first:pt-0 last:border-b-0 last:pb-0">
                                                <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                                                    <StatusTag status={event.action} />
                                                    <time dateTime={event.date} className="text-label tabular-nums text-ink/70">
                                                        {new Date(event.date).toLocaleDateString()}, {new Date(event.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                    </time>
                                                </div>
                                                <p className="mt-1 text-sm text-ink/80">by {event.by}</p>
                                                {event.comment && <p className="mt-2 border-l-2 border-ink/30 pl-3 text-sm">{event.comment}</p>}
                                            </li>
                                        ))}
                                    </ol>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {deleteTarget && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4">
                        <div role="dialog" aria-modal="true" aria-labelledby="delete-title" className="w-full max-w-md border border-ink bg-sheet p-7">
                            <h3 id="delete-title" className="at-title text-chapter">Delete this draft?</h3>
                            <p className="mt-3 text-ink/80">
                                This permanently deletes the <span className="font-medium text-ink">{deleteTarget.ay}</span> APAR draft and everything saved in it. It can&rsquo;t be undone.
                            </p>
                            <div className="mt-7 flex flex-wrap justify-end gap-3">
                                <button type="button" onClick={() => setDeleteTarget(null)} disabled={deleteLoading} className="at-btn">
                                    Cancel
                                </button>
                                <button type="button" onClick={confirmDeleteForm} disabled={deleteLoading} className="at-btn at-btn-danger-solid">
                                    {deleteLoading ? 'Deleting…' : 'Delete Permanently'}
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
