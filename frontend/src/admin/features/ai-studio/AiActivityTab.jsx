import React, { useState, useEffect } from 'react';
import { DataTable } from '../../components/ui/DataTable.jsx';
import { StatusBadge } from '../../components/ui/StatusBadge.jsx';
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
      render: (row) => <StatusBadge status={row.approvalStatus === 'approved' ? 'active' : row.approvalStatus === 'rejected' ? 'rejected' : row.approvalStatus === 'pending' ? 'pending' : 'closed'} />,
    },
    {
      header: 'Outcome',
      render: (row) => <StatusBadge status={row.executionStatus === 'completed' ? 'success' : row.executionStatus === 'failed' ? 'danger' : 'pending'} />,
    },
  ];

  return (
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
        { value: 'draft_generate', label: 'Draft Generation' },
        { value: 'record_create', label: 'Approved Create' },
        { value: 'record_update', label: 'Approved Update' },
        { value: 'connection_test', label: 'Connection Tests' },
      ]}
      onFilterChange={setOperationFilter}
    />
  );
}
