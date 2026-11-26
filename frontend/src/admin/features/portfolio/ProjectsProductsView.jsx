import React, { useState, useEffect } from 'react';
import { DataTable } from '../../components/ui/DataTable.jsx';
import { Modal } from '../../components/ui/Modal.jsx';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog.jsx';
import { StatusBadge } from '../../components/ui/StatusBadge.jsx';
import { api, resolveMediaUrl } from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import {
  Plus,
  Edit,
  Trash2,
  Copy,
  Eye,
  Star,
  ExternalLink,
  Layers,
  FolderPlus,
  PackagePlus,
  Tag,
  Cpu,
  Globe,
  CheckCircle2,
  Clock,
  Archive,
  Image as ImageIcon,
  Check,
} from 'lucide-react';

export function ProjectsProductsView({ onNavigate, onEditItem, initialTypeFilter = 'all' }) {
  const { addToast } = useAuth();
  const [items, setItems] = useState([]);
  const [stats, setStats] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  // Pagination & Filtering
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState(initialTypeFilter || 'all');

  useEffect(() => {
    setTypeFilter(initialTypeFilter || 'all');
    setPage(1);
  }, [initialTypeFilter]);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  // Selection & Bulk Actions
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkProcessing, setBulkProcessing] = useState(false);

  // Modals
  const [viewingItem, setViewingItem] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchStats = async () => {
    try {
      const res = await api.get('/projects-products/stats');
      if (res.success) {
        setStats(res.data);
      }
    } catch (err) {
      console.error('Failed to load dashboard stats', err);
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await api.get('/projects-products/categories');
      if (res.success) {
        setCategories(res.data || []);
      }
    } catch (err) {
      console.error('Failed to load categories', err);
    }
  };

  const fetchItems = async () => {
    try {
      setLoading(true);
      const res = await api.get('/projects-products', {
        page,
        limit: 10,
        search,
        itemType: typeFilter,
        category: categoryFilter,
        status: statusFilter,
      });

      if (res.success) {
        setItems(res.data || []);
        setTotalPages(res.meta?.totalPages || 1);
        setTotalItems(res.meta?.total || 0);
      }
    } catch (err) {
      addToast(err.message || 'Failed to load projects & products', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
    fetchCategories();
  }, []);

  useEffect(() => {
    fetchItems();
  }, [page, search, typeFilter, categoryFilter, statusFilter]);

  const handleToggleFeatured = async (item, e) => {
    e.stopPropagation();
    try {
      const newStatus = !item.isFeatured;
      await api.put(`/projects-products/${item._id}`, { isFeatured: newStatus });
      setItems((prev) =>
        prev.map((i) => (i._id === item._id ? { ...i, isFeatured: newStatus } : i))
      );
      addToast(`Updated featured status for "${item.title}"`, 'success');
      fetchStats();
    } catch (err) {
      addToast(err.message || 'Failed to update featured status', 'error');
    }
  };

  const handleDuplicate = async (item) => {
    try {
      const res = await api.post(`/projects-products/${item._id}/duplicate`);
      if (res.success) {
        addToast(`Successfully duplicated "${item.title}"!`, 'success');
        fetchItems();
        fetchStats();
      }
    } catch (err) {
      addToast(err.message || 'Failed to duplicate item', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      setDeleting(true);
      await api.delete(`/projects-products/${deleteId}`);
      addToast('Showcase item deleted successfully!', 'success');
      setDeleteId(null);
      fetchItems();
      fetchStats();
    } catch (err) {
      addToast(err.message || 'Failed to delete item', 'error');
    } finally {
      setDeleting(false);
    }
  };

  // Bulk Actions
  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedIds(items.map((i) => i._id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleToggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleBulkStatus = async (status) => {
    if (selectedIds.length === 0) return;
    try {
      setBulkProcessing(true);
      await api.post('/projects-products/bulk', {
        action: 'status',
        ids: selectedIds,
        payload: { status },
      });
      addToast(`Updated status to ${status} for ${selectedIds.length} items`, 'success');
      setSelectedIds([]);
      fetchItems();
      fetchStats();
    } catch (err) {
      addToast(err.message || 'Bulk update failed', 'error');
    } finally {
      setBulkProcessing(false);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    if (!window.confirm(`Are you sure you want to delete ${selectedIds.length} selected items?`)) return;
    try {
      setBulkProcessing(true);
      await api.post('/projects-products/bulk', {
        action: 'delete',
        ids: selectedIds,
      });
      addToast(`Deleted ${selectedIds.length} items successfully`, 'success');
      setSelectedIds([]);
      fetchItems();
      fetchStats();
    } catch (err) {
      addToast(err.message || 'Bulk delete failed', 'error');
    } finally {
      setBulkProcessing(false);
    }
  };

  const columns = [
    {
      header: (
        <input
          type="checkbox"
          checked={items.length > 0 && selectedIds.length === items.length}
          onChange={handleSelectAll}
          style={{ cursor: 'pointer', accentColor: 'var(--primary)' }}
        />
      ),
      accessor: 'select',
      render: (item) => (
        <input
          type="checkbox"
          checked={selectedIds.includes(item._id)}
          onChange={() => handleToggleSelect(item._id)}
          style={{ cursor: 'pointer', accentColor: 'var(--primary)' }}
        />
      ),
    },
    {
      header: 'Showcase Item',
      accessor: 'title',
      render: (item) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '6px',
              overflow: 'hidden',
              backgroundColor: 'var(--bg-subtle, #F1F5F9)',
              flexShrink: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '1px solid var(--border)',
            }}
          >
            {item.featuredImage ? (
              <img
                src={resolveMediaUrl(item.featuredImage)}
                alt={item.title}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            ) : (
              <ImageIcon size={20} style={{ color: 'var(--text-subtle)' }} />
            )}
          </div>
          <div>
            <div style={{ fontWeight: 600, color: 'var(--text-main)', fontSize: '13px' }}>
              {item.title}
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              /{item.slug}
            </div>
          </div>
        </div>
      ),
    },
    {
      header: 'Type',
      accessor: 'itemType',
      render: (item) => (
        <span
          style={{
            fontSize: '11px',
            fontWeight: 700,
            textTransform: 'uppercase',
            padding: '2px 8px',
            borderRadius: '4px',
            backgroundColor:
              item.itemType === 'product'
                ? 'rgba(59, 102, 212, 0.1)'
                : 'rgba(16, 185, 129, 0.1)',
            color: item.itemType === 'product' ? 'var(--primary, #3B66D4)' : '#10B981',
          }}
        >
          {item.itemType === 'product' ? 'Product' : 'Project'}
        </span>
      ),
    },
    {
      header: 'Category',
      accessor: 'category',
      render: (item) => (
        <div>
          <span style={{ fontSize: '13px', color: 'var(--text-main)', fontWeight: 500 }}>
            {item.category}
          </span>
          {item.subcategory && (
            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
              {item.subcategory}
            </div>
          )}
        </div>
      ),
    },
    {
      header: 'Status',
      accessor: 'status',
      render: (item) => <StatusBadge status={item.status} />,
    },
    {
      header: 'Featured',
      accessor: 'isFeatured',
      render: (item) => (
        <button
          type="button"
          onClick={(e) => handleToggleFeatured(item, e)}
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            padding: '4px',
            color: item.isFeatured ? '#F59E0B' : 'var(--text-subtle)',
          }}
          title={item.isFeatured ? 'Featured (Click to unfeature)' : 'Not Featured (Click to feature)'}
        >
          <Star size={18} fill={item.isFeatured ? '#F59E0B' : 'none'} />
        </button>
      ),
    },
    {
      header: 'Last Updated',
      accessor: 'updatedAt',
      render: (item) => (
        <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
          {item.updatedAt ? new Date(item.updatedAt).toLocaleDateString() : '—'}
        </span>
      ),
    },
    {
      header: 'Actions',
      accessor: '_id',
      render: (item) => (
        <div style={{ display: 'flex', gap: '6px' }}>
          <button
            className="btn-icon"
            onClick={() => setViewingItem(item)}
            title="Quick View Details"
            aria-label="View Details"
          >
            <Eye size={16} />
          </button>
          <button
            className="btn-icon"
            onClick={() => onEditItem && onEditItem(item)}
            title="Edit Item"
            aria-label="Edit Item"
          >
            <Edit size={16} />
          </button>
          <button
            className="btn-icon"
            onClick={() => handleDuplicate(item)}
            title="Duplicate Item"
            aria-label="Duplicate Item"
          >
            <Copy size={16} />
          </button>
          <button
            className="btn-icon text-danger"
            onClick={() => setDeleteId(item._id)}
            title="Delete Item"
            aria-label="Delete Item"
          >
            <Trash2 size={16} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      {/* Top Header Card */}
      <div
        className="card"
        style={{
          padding: '20px',
          marginBottom: '20px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '16px',
        }}
      >
        <div>
          <h1 style={{ fontSize: '20px', fontWeight: 700, color: 'var(--text-main)' }}>
            Projects & Products Management
          </h1>
          <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
            Central catalog for all delivered software, enterprise client projects, digital templates, and SaaS products.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => onNavigate && onNavigate('projects-products-categories')}
          >
            <Tag size={15} /> Categories
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => onNavigate && onNavigate('projects-products-technologies')}
          >
            <Cpu size={15} /> Technologies
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onNavigate && onNavigate('projects-products-new-project')}
          >
            <FolderPlus size={16} /> Add New Project
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onNavigate && onNavigate('projects-products-new-product')}
          >
            <PackagePlus size={16} /> Add New Product
          </button>
        </div>
      </div>

      {/* Aggregated Dashboard Metrics Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: '16px',
          marginBottom: '20px',
        }}
      >
        <div className="card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '8px',
              backgroundColor: 'rgba(59, 102, 212, 0.1)',
              color: 'var(--primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <FolderPlus size={20} />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>
              Total Projects
            </div>
            <div style={{ fontSize: '22px', fontWeight: 700, color: 'var(--text-main)' }}>
              {stats?.totalProjects ?? 0}
            </div>
          </div>
        </div>

        <div className="card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '8px',
              backgroundColor: 'rgba(16, 185, 129, 0.1)',
              color: '#10B981',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <PackagePlus size={20} />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>
              Total Products
            </div>
            <div style={{ fontSize: '22px', fontWeight: 700, color: 'var(--text-main)' }}>
              {stats?.totalProducts ?? 0}
            </div>
          </div>
        </div>

        <div className="card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '8px',
              backgroundColor: 'rgba(16, 185, 129, 0.1)',
              color: '#10B981',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <CheckCircle2 size={20} />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>
              Live in Production
            </div>
            <div style={{ fontSize: '22px', fontWeight: 700, color: 'var(--text-main)' }}>
              {stats?.live ?? 0}
            </div>
          </div>
        </div>

        <div className="card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '8px',
              backgroundColor: 'rgba(245, 158, 11, 0.1)',
              color: '#F59E0B',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Clock size={20} />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>
              In Development
            </div>
            <div style={{ fontSize: '22px', fontWeight: 700, color: 'var(--text-main)' }}>
              {stats?.inDevelopment ?? 0}
            </div>
          </div>
        </div>

        <div className="card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '8px',
              backgroundColor: 'rgba(245, 158, 11, 0.1)',
              color: '#F59E0B',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Star size={20} />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>
              Featured Items
            </div>
            <div style={{ fontSize: '22px', fontWeight: 700, color: 'var(--text-main)' }}>
              {stats?.featured ?? 0}
            </div>
          </div>
        </div>
      </div>

      {/* Bulk Action Notification Bar */}
      {selectedIds.length > 0 && (
        <div
          style={{
            backgroundColor: 'var(--surface)',
            border: '1px solid var(--primary)',
            borderRadius: 'var(--radius, 8px)',
            padding: '12px 16px',
            marginBottom: '16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-main)' }}>
            {selectedIds.length} item{selectedIds.length > 1 ? 's' : ''} selected
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ fontSize: '12px', padding: '4px 10px' }}
              onClick={() => handleBulkStatus('live')}
              disabled={bulkProcessing}
            >
              Set Status: Live
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ fontSize: '12px', padding: '4px 10px' }}
              onClick={() => handleBulkStatus('draft')}
              disabled={bulkProcessing}
            >
              Set Status: Draft
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ fontSize: '12px', padding: '4px 10px' }}
              onClick={() => handleBulkStatus('archived')}
              disabled={bulkProcessing}
            >
              Set Status: Archived
            </button>
            <button
              type="button"
              className="btn btn-danger"
              style={{ fontSize: '12px', padding: '4px 10px' }}
              onClick={handleBulkDelete}
              disabled={bulkProcessing}
            >
              Delete Selected
            </button>
          </div>
        </div>
      )}

      {/* Main Catalog DataTable with Multi-Filters */}
      <DataTable
        title="Showcase Records"
        subtitle={`Showing ${items.length} of ${totalItems} entries`}
        columns={columns}
        data={items}
        loading={loading}
        search={search}
        onSearchChange={setSearch}
        page={page}
        totalPages={totalPages}
        totalItems={totalItems}
        onPageChange={setPage}
        filterValue={typeFilter}
        filterOptions={[
          { value: 'all', label: 'All Entry Types' },
          { value: 'project', label: 'Projects Only' },
          { value: 'product', label: 'Products Only' },
        ]}
        onFilterChange={setTypeFilter}
      />

      {/* Quick View Details Modal */}
      <Modal
        isOpen={Boolean(viewingItem)}
        onClose={() => setViewingItem(null)}
        title={viewingItem ? viewingItem.title : 'Showcase Item Preview'}
        size="lg"
      >
        {viewingItem && (
          <div>
            <div style={{ display: 'flex', gap: '16px', marginBottom: '16px', flexWrap: 'wrap' }}>
              {viewingItem.featuredImage && (
                <img
                  src={resolveMediaUrl(viewingItem.featuredImage)}
                  alt={viewingItem.title}
                  style={{
                    width: '180px',
                    height: '110px',
                    objectFit: 'cover',
                    borderRadius: '6px',
                    border: '1px solid var(--border)',
                  }}
                />
              )}
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', gap: '8px', marginBottom: '8px', alignItems: 'center' }}>
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      padding: '2px 8px',
                      borderRadius: '4px',
                      backgroundColor: 'rgba(59, 102, 212, 0.1)',
                      color: 'var(--primary)',
                    }}
                  >
                    {viewingItem.itemType}
                  </span>
                  <StatusBadge status={viewingItem.status} />
                  {viewingItem.isFeatured && (
                    <span style={{ fontSize: '12px', color: '#F59E0B', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Star size={14} fill="#F59E0B" /> Featured
                    </span>
                  )}
                </div>
                <h3 style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-main)' }}>
                  {viewingItem.title}
                </h3>
                <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '4px' }}>
                  {viewingItem.shortDescription || 'No short description provided.'}
                </p>
              </div>
            </div>

            {/* Links */}
            {viewingItem.projectLinks && (
              <div style={{ marginBottom: '16px' }}>
                <h4 style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-main)', marginBottom: '6px' }}>
                  Links & Resources:
                </h4>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {viewingItem.projectLinks.liveUrl && (
                    <a
                      href={viewingItem.projectLinks.liveUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-secondary"
                      style={{ fontSize: '12px', padding: '4px 10px' }}
                    >
                      <Globe size={13} /> Live Site <ExternalLink size={11} />
                    </a>
                  )}
                  {viewingItem.projectLinks.githubUrl && (
                    <a
                      href={viewingItem.projectLinks.githubUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-secondary"
                      style={{ fontSize: '12px', padding: '4px 10px' }}
                    >
                      GitHub Repo <ExternalLink size={11} />
                    </a>
                  )}
                  {viewingItem.projectLinks.demoUrl && (
                    <a
                      href={viewingItem.projectLinks.demoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-secondary"
                      style={{ fontSize: '12px', padding: '4px 10px' }}
                    >
                      Interactive Demo <ExternalLink size={11} />
                    </a>
                  )}
                </div>
              </div>
            )}

            {/* Tech Stack */}
            {viewingItem.technicalDetails?.techStack?.length > 0 && (
              <div style={{ marginBottom: '16px' }}>
                <h4 style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-main)', marginBottom: '6px' }}>
                  Technologies Used:
                </h4>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {viewingItem.technicalDetails.techStack.map((t, idx) => (
                    <span
                      key={idx}
                      style={{
                        padding: '2px 8px',
                        backgroundColor: 'var(--bg-subtle, #F1F5F9)',
                        borderRadius: '4px',
                        fontSize: '12px',
                        color: 'var(--text-main)',
                      }}
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Gallery Previews */}
            {viewingItem.gallery?.length > 0 && (
              <div>
                <h4 style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-main)', marginBottom: '6px' }}>
                  Gallery ({viewingItem.gallery.length} Images):
                </h4>
                <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '6px' }}>
                  {viewingItem.gallery.map((g, idx) => (
                    <img
                      key={idx}
                      src={resolveMediaUrl(g.url)}
                      alt={g.caption || `Gallery ${idx}`}
                      style={{
                        width: '100px',
                        height: '65px',
                        objectFit: 'cover',
                        borderRadius: '4px',
                        border: '1px solid var(--border)',
                      }}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Delete Single Item Confirmation */}
      <ConfirmDialog
        isOpen={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Delete Showcase Item"
        message="Are you sure you want to permanently delete this project or product? This action cannot be reversed."
        confirmText="Delete Permanently"
        loading={deleting}
      />
    </div>
  );
}
