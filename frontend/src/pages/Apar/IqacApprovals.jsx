import React, { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { useSelector } from 'react-redux';
import PageHeader from '../../components/atelier/PageHeader.jsx';
import StatusTag from '../../components/atelier/StatusTag.jsx';
import { iqacApprovalService } from '../../services/iqacApproval.service.js';

const formatDate = (value) => {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString();
};

const formatValue = (value) => {
  if (value === null || value === undefined || value === '') return '-';
  if (Array.isArray(value)) {
    if (!value.length) return '-';
    return value.map((item) => {
      if (item && typeof item === 'object') {
        return item.faculty_id || item.student_id || item.name || Object.values(item).filter(Boolean).join(' ');
      }
      return item;
    }).filter(Boolean).join(', ') || '-';
  }
  if (typeof value === 'object') return '-';
  return String(value);
};

import { resourceMap } from '../../config/tableConfig.js';
import DynamicForm from '../../components/DynamicForm.jsx';

const hiddenPayloadFields = new Set(['metadata', 'external_contributors', 'external_authors', 'external_inventors', 'external_participants', 'external_recipients']);

const detailRows = (payload = {}) => {
  return Object.entries(payload)
    .filter(([key, value]) => !hiddenPayloadFields.has(key) && (typeof value !== 'object' || Array.isArray(value)))
    .slice(0, 8)
    .map(([key, value]) => ({
      label: key.replace(/_/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase()),
      value: formatValue(value)
    }));
};

export default function IqacApprovals() {
  const user = useSelector((state) => state.aparAuth.user);
  const facultyId = user?.userId || user?.teacherId || user?.faculty_id || user?.id;
  const [approvals, setApprovals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [decision, setDecision] = useState(null);
  const [comment, setComment] = useState('');
  const [payloadDraft, setPayloadDraft] = useState({});
  const [payloadError, setPayloadError] = useState('');
  const [saving, setSaving] = useState(false);

  const pendingApprovals = useMemo(
    () => approvals.filter((approval) => approval.status === 'pending'),
    [approvals]
  );

  const fetchApprovals = async () => {
    try {
      setLoading(true);
      const data = await iqacApprovalService.getMyApprovals();
      setApprovals(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Failed to fetch IQAC approvals', error);
      toast.error('Failed to load approval requests');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApprovals();
  }, []);

  const myDecision = (approval) => approval.approvals?.find((entry) => entry.faculty_id === facultyId);

  const openDecision = (approval, action) => {
    setDecision({ approval, action });
    setComment('');
    setPayloadError('');
    // Deep clone the payload so DynamicForm can edit it directly as an object
    setPayloadDraft(action === 'approve' ? JSON.parse(JSON.stringify(approval.payload || {})) : {});
  };

  const handlePayloadChange = (e) => {
    const { name, value, type, checked } = e.target;
    setPayloadDraft((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    if (payloadError) setPayloadError('');
  };

  const submitDecision = async () => {
    if (!decision) return;
    if (decision.action === 'reject' && !comment.trim()) {
      toast.error('Please add a reason before rejecting');
      return;
    }

    let correctedPayload = null;
    if (decision.action === 'approve') {
      correctedPayload = { ...payloadDraft };
    }

    try {
      setSaving(true);
      await iqacApprovalService.decideApproval(decision.approval._id, decision.action, comment, correctedPayload);
      toast.success(decision.action === 'approve' ? 'Corrections accepted' : 'Request rejected');
      setDecision(null);
      setComment('');
      setPayloadDraft({});
      setPayloadError('');
      await fetchApprovals();
    } catch (error) {
      console.error('Approval decision failed', error);
      toast.error(error?.response?.data?.message || 'Failed to submit decision');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen px-5 py-6 md:px-10">
      <div className="mx-auto max-w-5xl">
        <PageHeader
          title="IQAC Faculty Approvals"
          subtitle="Check the IQAC records linked to your work before they are saved."
          backTo="/apar/dashboard"
          backLabel="Dashboard"
        />

        <p className="mb-8 max-w-[70ch]">
          <span className="font-medium">
            {pendingApprovals.length} {pendingApprovals.length === 1 ? 'request is' : 'requests are'} waiting.
          </span>{' '}
          <span className="text-ink/80">A record is saved once every faculty member linked to it has approved.</span>
        </p>

        {loading ? (
          <p role="status" className="py-12 text-ink/75">Loading approval requests…</p>
        ) : approvals.length === 0 ? (
          <div className="border-t border-ink/20 py-12">
            <p className="text-xl font-medium">No approval requests</p>
            <p className="mt-2 text-ink/80">New IQAC records linked to you will appear here.</p>
          </div>
        ) : (
          <div className="space-y-6">
            {approvals.map((approval) => {
              const mine = myDecision(approval);
              const canRespond = approval.status === 'pending' && mine?.status === 'pending';
              return (
                <article key={approval._id} className="at-sheet p-5 sm:p-7">
                  <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-sm">
                        <StatusTag status={approval.status} className="capitalize" />
                        <span className="text-ink/75">{approval.resource_title}</span>
                      </div>
                      <h2 className="mt-2">{approval.title}</h2>
                      <p className="mt-1 text-sm text-ink/75">
                        Submitted by {approval.created_by?.name || approval.created_by?.user_id || 'IQAC'} on {formatDate(approval.createdAt)}
                      </p>
                    </div>
                    {canRespond && (
                      <div className="flex shrink-0 flex-wrap gap-3">
                        <button type="button" onClick={() => openDecision(approval, 'reject')} className="at-btn at-btn-danger">Reject</button>
                        <button type="button" onClick={() => openDecision(approval, 'approve')} className="at-btn at-btn-primary">Correct & Accept</button>
                      </div>
                    )}
                  </div>

                  <dl className="mt-5 grid gap-x-8 gap-y-4 border-t border-ink/20 pt-5 text-sm sm:grid-cols-2 lg:grid-cols-4">
                    {detailRows(approval.payload).map((row) => (
                      <div key={row.label} className="min-w-0">
                        <dt className="text-ink/70">{row.label}</dt>
                        <dd className="mt-0.5 break-words font-medium">{row.value}</dd>
                      </div>
                    ))}
                  </dl>

                  <ul className="mt-5 flex flex-wrap gap-x-8 gap-y-2 border-t border-ink/20 pt-4 text-sm">
                    {(approval.approvals || []).map((entry) => (
                      <li key={entry.faculty_id} className="flex gap-2">
                        <span className="text-ink/75">{entry.faculty_id}</span>
                        <StatusTag status={entry.status} className="capitalize" />
                      </li>
                    ))}
                  </ul>
                  {approval.finalization_error && (
                    <p role="alert" className="mt-4 border-l-2 border-status-bad pl-4 text-sm font-medium text-status-bad">{approval.finalization_error}</p>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>

      {decision && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4">
          <div role="dialog" aria-modal="true" aria-labelledby="decision-title" className="w-full max-w-2xl border border-ink bg-sheet p-6">
            <h2 id="decision-title">
              {decision.action === 'approve' ? 'Correct & Accept IQAC Entry' : 'Reject IQAC Entry'}
            </h2>
            <p className="mt-2 text-sm text-gray-600">
              {decision.action === 'approve'
                ? 'Update any incorrect fields below. The corrected entry will be saved after all assigned faculty accept it.'
                : 'Rejecting will stop this entry from being saved permanently.'}
            </p>
            {decision.action === 'approve' && (
              <div className="mt-4 max-h-[55vh] overflow-y-auto pr-1">
                {resourceMap.get(decision.approval.resource_id) ? (
                  <DynamicForm
                    resource={resourceMap.get(decision.approval.resource_id)}
                    formData={payloadDraft}
                    onChange={handlePayloadChange}
                    hideFileUploads={true}
                  />
                ) : (
                  <p className="text-sm text-red-500">Resource configuration not found for this entry.</p>
                )}
                {payloadError && (
                  <p className="mt-4 rounded-lg bg-red-50 p-3 text-xs font-semibold text-red-700">
                    {payloadError}
                  </p>
                )}
              </div>
            )}
            {decision.action === 'reject' && (
              <textarea
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                className="mt-4 min-h-[100px] w-full rounded-xl border border-gray-300 p-3 text-sm focus:border-red-400 focus:outline-none focus:ring-2 focus:ring-red-100"
                placeholder="Reason for rejection"
              />
            )}
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDecision(null)}
                disabled={saving}
                className="at-btn"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={submitDecision}
                disabled={saving}
                className={`at-btn ${decision.action === 'approve' ? 'at-btn-primary' : 'at-btn-danger-solid'}`}
              >
                {saving ? 'Submitting...' : decision.action === 'approve' ? 'Accept Corrections' : 'Reject Entry'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
