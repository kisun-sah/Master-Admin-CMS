import React, { useState, useEffect } from 'react';
import { Check, X, Eye } from 'lucide-react';
import { DataTable } from '../../components/ui/DataTable.jsx';
import { StatusBadge } from '../../components/ui/StatusBadge.jsx';
import { Modal } from '../../components/ui/Modal.jsx';
import { api } from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.jsx';

export function AiActivityTab() {
  const { addToast } = useAuth();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [operationFilter, setOperationFilter] = useState('all');
  const [inspectingRow, setInspectingRow] = useState(null);
  const [acting, setActing] = useState(false);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const res = await api.get('/ai/activity', {
        page,
        limit: 15,
        operation: operationFilter,
      });
      if (res.success) {
        setLogs(res.data || []);
        setTotalPages(res.meta?.totalPages || 1);
        setTotalItems(res.meta?.total || 0);
      }
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [page, operationFilter]);

  const handleApprove = async (taskId) => {
    try {
      setActing(true);
      const res = await api.post(`/ai/tasks/${taskId}/approve`, {});
      if (res.success) {
        addToast(res.data.message || 'Task approved and saved!', 'success');
        setInspectingRow(null);
        fetchLogs();
      }
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setActing(false);
    }
  };

  const handleReject = async (taskId) => {
    try {
      setActing(true);
      await api.post(`/ai/tasks/${taskId}/reject`, { reason: 'Rejected from AI Activity Log' });
      addToast('Pending draft rejected.', 'info');
      setInspectingRow(null);
      fetchLogs();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setActing(false);
    }
  };

  const columns = [
    {
      header: 'Timestamp',
      render: (row) => (
        <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
          {new Date(row.createdAt).toLocaleString()}
        </span>
      ),
    },
    {
      header: 'Actor',
      render: (row) => (
        <div>
          <div style={{ fontWeight: 600, fontSize: '12.5px' }}>{row.actorName || 'Admin'}</div>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{row.actorEmail}</div>
        </div>
      ),
    },
    {
      header: 'Operation',
      render: (row) => (
        <div>
          <span className="badge badge-info">{row.operation}</span>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
            Target: {row.targetModule}
          </div>
        </div>
      ),
    },
    {
      header: 'Prompt / Action Summary',
      render: (row) => (
        <div style={{ maxWidth: '280px', fontSize: '12.5px' }}>
          <div>{row.promptSummary || '—'}</div>
          {row.resultSummary && (
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
              {row.resultSummary}
            </div>
          )}
          {row.errorMessage && (
            <div style={{ fontSize: '11px', color: 'var(--danger)', marginTop: '2px' }}>
              {row.errorMessage}
            </div>
          )}
        </div>
      ),
    },
    {
      header: 'Approval',
      render: (row) => (
        <StatusBadge
          status={
            row.approvalStatus === 'approved'
              ? 'active'
              : row.approvalStatus === 'rejected'
              ? 'rejected'
              : row.approvalStatus === 'pending'
              ? 'pending'
              : 'closed'
          }
        />
      ),
    },
    {
      header: 'Outcome / Actions',
      render: (row) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <StatusBadge status={row.executionStatus === 'completed' ? 'success' : row.executionStatus === 'failed' ? 'danger' : 'pending'} />
          {row.proposedPayload && (
            <button
              type="button"
              className="btn-icon"
              onClick={() => setInspectingRow(row)}
              title="Inspect Payload / Approve"
            >
              <Eye size={14} />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <DataTable
        title="AI Activity & Task Audit Log"
        subtitle="Full traceability of AI prompts, read tools, approval gates, and outcomes"
        columns={columns}
        data={logs}
        loading={loading}
        page={page}
        totalPages={totalPages}
        totalItems={totalItems}
        onPageChange={setPage}
        filterValue={operationFilter}
        filterOptions={[
          { value: 'all', label: 'All Operations' },
          { value: 'assistant_chat', label: 'AI Assistant Chat' },
          { value: 'crm_intelligence', label: 'CRM Intelligence' },
          { value: 'media_intelligence', label: 'Media Intelligence' },
          { value: 'draft_generate', label: 'Pending Drafts' },
          { value: 'record_create', label: 'Approved Creates' },
          { value: 'record_update', label: 'Approved Updates' },
          { value: 'record_delete', label: 'Approved Deletes' },
          { value: 'connection_test', label: 'Connection Tests' },
        ]}
        onFilterChange={setOperationFilter}
      />

      <Modal
        isOpen={Boolean(inspectingRow)}
        onClose={() => setInspectingRow(null)}
        title={`AI Task Payload (${inspectingRow?.targetModule || ''})`}
        size="lg"
        footer={
          inspectingRow?.approvalStatus === 'pending' ? (
            <>
              <button type="button" className="btn btn-outline-danger" onClick={() => handleReject(inspectingRow._id)} disabled={acting}>
                <X size={15} /> Reject
              </button>
              <button type="button" className="btn btn-primary" onClick={() => handleApprove(inspectingRow._id)} disabled={acting}>
                <Check size={15} /> {acting ? 'Saving...' : 'Approve & Save'}
              </button>
            </>
          ) : (
            <button type="button" className="btn btn-secondary" onClick={() => setInspectingRow(null)}>
              Close
            </button>
          )
        }
      >
        {inspectingRow && (
          <pre
            style={{
              background: 'var(--bg-canvas)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-sm)',
              padding: '12px',
              fontSize: '12px',
              maxHeight: '360px',
              overflow: 'auto',
            }}
          >
            {JSON.stringify(inspectingRow.proposedPayload || {}, null, 2)}
          </pre>
        )}
      </Modal>
    </div>
  );
}
