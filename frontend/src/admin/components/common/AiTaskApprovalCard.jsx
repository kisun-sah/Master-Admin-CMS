import React, { useState } from 'react';
import {
  Check,
  X,
  Edit3,
  ShieldAlert,
  CheckCircle2,
  Loader2,
  Trash2,
} from 'lucide-react';
import { api } from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.jsx';

/**
 * Reusable inline AI CRUD preview, inline editor, and explicit approval card
 * shared across GlobalAiAssistantDock and AiAssistantTab.
 */
export function AiTaskApprovalCard({ initialTask, compact = false, onResolved }) {
  const { addToast } = useAuth();
  const [taskState, setTaskState] = useState(initialTask);
  const [editing, setEditing] = useState(false);
  const [acting, setActing] = useState(false);
  const [outcome, setOutcome] = useState(
    initialTask?.approvalStatus === 'approved'
      ? { status: 'approved', message: initialTask.resultSummary || 'Approved and saved.' }
      : initialTask?.approvalStatus === 'rejected'
      ? { status: 'rejected', message: initialTask.resultSummary || 'Rejected prior to write.' }
      : null
  );

  if (!taskState?.taskId && !taskState?._id) return null;

  const taskId = taskState.taskId || taskState._id;
  const draft = taskState.draft || taskState.proposedPayload || {};
  const moduleKey = taskState.moduleKey || taskState.targetModule;
  const isDelete =
    taskState.actionType === 'delete' ||
    draft._action === 'delete' ||
    taskState.operation === 'record_delete';
  const isBatch = draft._action === 'batch_create' && Array.isArray(draft.items);
  const isUpdate = taskState.actionType === 'update' || (Boolean(taskState.targetRecordId) && !isDelete);

  const updateField = (key, val) => {
    setTaskState((prev) => ({
      ...prev,
      draft: { ...(prev.draft || prev.proposedPayload || {}), [key]: val },
    }));
  };

  const updateBatchItem = (idx, key, val) => {
    const items = [...(draft.items || [])];
    items[idx] = { ...items[idx], [key]: val };
    updateField('items', items);
  };

  const handleApprove = async () => {
    try {
      setActing(true);
      const res = await api.post(`/ai/tasks/${taskId}/approve`, {
        editedPayload: isDelete ? null : draft,
      });
      if (res.success) {
        const msg = res.data?.message || 'Approved and verified in CRM database.';
        setOutcome({ status: 'approved', message: msg, verification: res.data?.verification });
        setEditing(false);
        addToast(msg, 'success');
        onResolved?.({ status: 'approved', data: res.data });
      }
    } catch (err) {
      addToast(err.message || 'Approval validation failed', 'error');
    } finally {
      setActing(false);
    }
  };

  const handleReject = async () => {
    try {
      setActing(true);
      await api.post(`/ai/tasks/${taskId}/reject`, {
        reason: 'Declined by administrator in AI Assistant.',
      });
      setOutcome({ status: 'rejected', message: 'Cancelled — zero database changes applied.' });
      setEditing(false);
      addToast('AI action rejected.', 'info');
      onResolved?.({ status: 'rejected' });
    } catch (err) {
      addToast(err.message || 'Rejection failed', 'error');
    } finally {
      setActing(false);
    }
  };

  if (outcome) {
    const approved = outcome.status === 'approved';
    return (
      <div
        style={{
          marginTop: '8px',
          padding: compact ? '8px 10px' : '10px 12px',
          borderRadius: '8px',
          border: `1px solid ${approved ? 'var(--success)' : 'var(--border)'}`,
          background: approved ? 'var(--success-bg)' : 'var(--bg-canvas)',
          fontSize: '12px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
        }}
      >
        {approved ? <CheckCircle2 size={15} color="var(--success)" /> : <X size={15} color="var(--text-muted)" />}
        <div>
          <div style={{ fontWeight: 600 }}>{outcome.message}</div>
          {approved && (
            <div style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}>
              Verified in DB • Recorded in Audit Log
            </div>
          )}
        </div>
      </div>
    );
  }

  const displayTitle =
    draft.title || draft.question || draft.name || draft.clientName || `${moduleKey} proposal`;
  const summaryField =
    'shortDescription' in draft
      ? 'shortDescription'
      : 'excerpt' in draft
      ? 'excerpt'
      : 'content' in draft
      ? 'content'
      : 'answer' in draft
      ? 'answer'
      : 'description' in draft
      ? 'description'
      : 'quote' in draft
      ? 'quote'
      : null;

  return (
    <div
      style={{
        marginTop: '8px',
        padding: compact ? '10px' : '12px',
        borderRadius: '10px',
        border: `1px solid ${isDelete ? 'var(--danger)' : 'rgba(124, 58, 237, 0.35)'}`,
        background: 'var(--surface)',
        fontSize: '12px',
        color: 'var(--text-main)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px', marginBottom: '8px', flexWrap: 'wrap' }}>
        <span
          className={`badge ${isDelete ? 'badge-danger' : 'badge-info'}`}
          style={{ fontSize: '10.5px' }}
        >
          {isDelete
            ? `Delete ${moduleKey}`
            : isBatch
            ? `Batch Create ${draft.items.length} ${moduleKey}`
            : isUpdate
            ? `Update ${moduleKey}`
            : `Create ${moduleKey} Draft`}
        </span>
        {!isDelete && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            style={{ fontSize: '11px', padding: '2px 8px' }}
            onClick={() => setEditing((v) => !v)}
          >
            <Edit3 size={11} /> {editing ? 'Done' : 'Edit Fields'}
          </button>
        )}
      </div>

      {isDelete && (
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '6px', color: 'var(--danger)', marginBottom: '8px' }}>
          <ShieldAlert size={14} style={{ flexShrink: 0, marginTop: '2px' }} />
          <div>
            Target: <strong>{displayTitle}</strong> (ID: <code>{taskState.targetRecordId || draft.targetId}</code>).
            Confirm only if you want to remove this record.
          </div>
        </div>
      )}

      {!isDelete && !isBatch && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '10px' }}>
          {editing ? (
            <>
              <input
                type="text"
                className="form-control"
                style={{ fontSize: '12px', padding: '5px 8px' }}
                value={draft.title ?? draft.question ?? draft.name ?? ''}
                onChange={(e) =>
                  updateField('question' in draft ? 'question' : 'name' in draft ? 'name' : 'title', e.target.value)
                }
                placeholder="Title / Question / Name"
              />
              {summaryField && (
                <textarea
                  rows={2}
                  className="form-control"
                  style={{ fontSize: '12px', padding: '5px 8px' }}
                  value={draft[summaryField] || ''}
                  onChange={(e) => updateField(summaryField, e.target.value)}
                />
              )}
              {'status' in draft && (
                <input
                  type="text"
                  className="form-control"
                  style={{ fontSize: '11.5px', padding: '4px 8px' }}
                  value={draft.status || 'draft'}
                  onChange={(e) => updateField('status', e.target.value)}
                  placeholder="Status"
                />
              )}
            </>
          ) : (
            <>
              <div style={{ fontWeight: 700 }}>{displayTitle}</div>
              {summaryField && draft[summaryField] && (
                <div style={{ color: 'var(--text-muted)', lineHeight: 1.4 }}>
                  {String(draft[summaryField]).replace(/<[^>]+>/g, '').slice(0, 160)}
                </div>
              )}
              {draft.status && (
                <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                  Target Status: <strong>{draft.status}</strong>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {isBatch && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '10px', maxHeight: '220px', overflowY: 'auto' }}>
          {draft.items.map((item, idx) => (
            <div key={idx} style={{ padding: '6px 8px', borderRadius: '6px', border: '1px solid var(--border)', background: 'var(--bg-canvas)' }}>
              {editing ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <input
                    type="text"
                    className="form-control"
                    style={{ fontSize: '11.5px', padding: '4px 6px' }}
                    value={item.question || item.title || item.name || ''}
                    onChange={(e) =>
                      updateBatchItem(idx, 'question' in item ? 'question' : 'name' in item ? 'name' : 'title', e.target.value)
                    }
                  />
                  <textarea
                    rows={2}
                    className="form-control"
                    style={{ fontSize: '11px', padding: '4px 6px' }}
                    value={item.answer || item.shortDescription || item.excerpt || ''}
                    onChange={(e) =>
                      updateBatchItem(
                        idx,
                        'answer' in item ? 'answer' : 'excerpt' in item ? 'excerpt' : 'shortDescription',
                        e.target.value
                      )
                    }
                  />
                </div>
              ) : (
                <>
                  <div style={{ fontWeight: 600 }}>
                    {idx + 1}. {item.question || item.title || item.name}
                  </div>
                  {(item.answer || item.shortDescription || item.excerpt) && (
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
                      {String(item.answer || item.shortDescription || item.excerpt).slice(0, 110)}
                    </div>
                  )}
                </>
              )}
            </div>
          ))}
        </div>
      )}

      <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={handleReject}
          disabled={acting}
        >
          <X size={13} /> Reject
        </button>
        <button
          type="button"
          className={`btn btn-sm ${isDelete ? 'btn-danger' : 'btn-primary'}`}
          onClick={handleApprove}
          disabled={acting}
        >
          {acting ? (
            <Loader2 size={13} style={{ animation: 'spin 1s linear infinite' }} />
          ) : isDelete ? (
            <Trash2 size={13} />
          ) : (
            <Check size={13} />
          )}
          {acting ? 'Applying...' : isDelete ? 'Confirm Delete' : 'Approve & Save'}
        </button>
      </div>
    </div>
  );
}
