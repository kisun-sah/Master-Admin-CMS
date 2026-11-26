import React, { useState, useEffect } from 'react';
import { DataTable } from '../../components/ui/DataTable.jsx';
import { Modal } from '../../components/ui/Modal.jsx';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog.jsx';
import { StatusBadge } from '../../components/ui/StatusBadge.jsx';
import { api } from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { Plus, Edit, Trash2, Cpu, ArrowLeft, Code2 } from 'lucide-react';

const TECH_CATEGORIES = [
  'Frontend',
  'Backend',
  'Database',
  'Cloud & DevOps',
  'Mobile',
  'AI & Machine Learning',
  'UI/UX Design',
  'Full-Stack',
  'CMS & E-commerce',
  'Other',
];

export function TechnologiesView({ onNavigate }) {
  const { addToast } = useAuth();
  const [technologies, setTechnologies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTech, setEditingTech] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    category: 'Frontend',
    icon: 'Code2',
    description: '',
    status: 'active',
    order: 0,
  });
  const [saving, setSaving] = useState(false);

  const [deleteId, setDeleteId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchTechnologies = async () => {
    try {
      setLoading(true);
      const res = await api.get('/projects-products/technologies');
      if (res.success) {
        setTechnologies(res.data || []);
      }
    } catch (err) {
      addToast(err.message || 'Failed to load technologies', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTechnologies();
  }, []);

  const generateSlug = (val) => {
    return val
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
  };

  const handleOpenCreate = () => {
    setEditingTech(null);
    setFormData({
      name: '',
      slug: '',
      category: 'Frontend',
      icon: 'Code2',
      description: '',
      status: 'active',
      order: technologies.length + 1,
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (tech) => {
    setEditingTech(tech);
    setFormData({
      name: tech.name || '',
      slug: tech.slug || '',
      category: tech.category || 'Frontend',
      icon: tech.icon || 'Code2',
      description: tech.description || '',
      status: tech.status || 'active',
      order: tech.order || 0,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      addToast('Technology name is required', 'error');
      return;
    }
    const finalSlug = formData.slug.trim() || generateSlug(formData.name);

    try {
      setSaving(true);
      const payload = { ...formData, slug: finalSlug };

      if (editingTech) {
        await api.put(`/projects-products/technologies/${editingTech._id}`, payload);
        addToast('Technology updated successfully!', 'success');
      } else {
        await api.post('/projects-products/technologies', payload);
        addToast('Technology created successfully!', 'success');
      }

      setIsModalOpen(false);
      fetchTechnologies();
    } catch (err) {
      addToast(err.message || 'Failed to save technology', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      setDeleting(true);
      await api.delete(`/projects-products/technologies/${deleteId}`);
      addToast('Technology deleted successfully!', 'success');
      setDeleteId(null);
      fetchTechnologies();
    } catch (err) {
      addToast(err.message || 'Failed to delete technology', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const filteredTechnologies = technologies.filter((tech) => {
    const matchesSearch =
      tech.name?.toLowerCase().includes(search.toLowerCase()) ||
      tech.slug?.toLowerCase().includes(search.toLowerCase()) ||
      tech.category?.toLowerCase().includes(search.toLowerCase()) ||
      tech.description?.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = categoryFilter === 'all' || tech.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const columns = [
    {
      header: 'Technology',
      accessor: 'name',
      render: (tech) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '6px',
              backgroundColor: 'var(--primary-subtle, #EEF2FF)',
              color: 'var(--primary, #3B66D4)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Cpu size={16} />
          </div>
          <div>
            <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>{tech.name}</div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>/{tech.slug}</div>
          </div>
        </div>
      ),
    },
    {
      header: 'Category',
      accessor: 'category',
      render: (tech) => (
        <span
          style={{
            display: 'inline-block',
            padding: '2px 8px',
            borderRadius: '4px',
            fontSize: '12px',
            fontWeight: 500,
            backgroundColor: 'var(--bg-subtle, #F1F5F9)',
            color: 'var(--text-main)',
          }}
        >
          {tech.category || 'General'}
        </span>
      ),
    },
    {
      header: 'Description',
      accessor: 'description',
      render: (tech) => (
        <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
          {tech.description || '—'}
        </span>
      ),
    },
    {
      header: 'Order',
      accessor: 'order',
      render: (tech) => <span style={{ fontWeight: 600 }}>{tech.order ?? 0}</span>,
    },
    {
      header: 'Status',
      accessor: 'status',
      render: (tech) => <StatusBadge status={tech.status} />,
    },
    {
      header: 'Actions',
      accessor: '_id',
      render: (tech) => (
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            className="btn-icon"
            onClick={() => handleOpenEdit(tech)}
            title="Edit Technology"
            aria-label="Edit Technology"
          >
            <Edit size={16} />
          </button>
          <button
            className="btn-icon text-danger"
            onClick={() => setDeleteId(tech._id)}
            title="Delete Technology"
            aria-label="Delete Technology"
          >
            <Trash2 size={16} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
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
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            {onNavigate && (
              <button
                className="btn btn-secondary"
                style={{ padding: '4px 8px', fontSize: '12px' }}
                onClick={() => onNavigate('projects-products')}
              >
                <ArrowLeft size={14} /> Back to Projects & Products
              </button>
            )}
          </div>
          <h1 style={{ fontSize: '20px', fontWeight: 700, color: 'var(--text-main)' }}>
            Technology Stack Directory
          </h1>
          <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
            Manage programming languages, frameworks, cloud services, and tools linked to your solutions.
          </p>
        </div>

        <button className="btn btn-primary" onClick={handleOpenCreate}>
          <Plus size={16} /> Add Technology
        </button>
      </div>

      <DataTable
        title="All Technologies"
        subtitle={`Showing ${filteredTechnologies.length} technologies`}
        columns={columns}
        data={filteredTechnologies}
        loading={loading}
        search={search}
        onSearchChange={setSearch}
        filterValue={categoryFilter}
        filterOptions={[
          { value: 'all', label: 'All Categories' },
          ...TECH_CATEGORIES.map((cat) => ({ value: cat, label: cat })),
        ]}
        onFilterChange={setCategoryFilter}
      />

      {/* Create / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingTech ? 'Edit Technology' : 'Add New Technology'}
        footer={
          <>
            <button
              className="btn btn-secondary"
              onClick={() => setIsModalOpen(false)}
              disabled={saving}
            >
              Cancel
            </button>
            <button
              className="btn btn-primary"
              onClick={handleSubmit}
              disabled={saving}
            >
              {saving ? 'Saving...' : editingTech ? 'Update Technology' : 'Save Technology'}
            </button>
          </>
        }
      >
        <form onSubmit={handleSubmit}>
          <div className="form-group" style={{ marginBottom: '16px' }}>
            <label className="form-label">Technology Name *</label>
            <input
              type="text"
              className="form-control"
              placeholder="e.g. React.js, Node.js, Python, PostgreSQL, Docker"
              value={formData.name}
              onChange={(e) => {
                const name = e.target.value;
                setFormData((prev) => ({
                  ...prev,
                  name,
                  slug: editingTech ? prev.slug : generateSlug(name),
                }));
              }}
              required
            />
          </div>

          <div className="form-group" style={{ marginBottom: '16px' }}>
            <label className="form-label">URL Slug *</label>
            <input
              type="text"
              className="form-control"
              placeholder="react-js"
              value={formData.slug}
              onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
              required
            />
          </div>

          <div className="form-group" style={{ marginBottom: '16px' }}>
            <label className="form-label">Tech Category</label>
            <select
              className="form-control"
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
            >
              {TECH_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: '16px' }}>
            <label className="form-label">Description</label>
            <textarea
              className="form-control"
              rows={3}
              placeholder="Key capabilities or version notes..."
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div className="form-group">
              <label className="form-label">Display Order</label>
              <input
                type="number"
                className="form-control"
                value={formData.order}
                onChange={(e) => setFormData({ ...formData, order: Number(e.target.value) || 0 })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Status</label>
              <select
                className="form-control"
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Delete Technology"
        message="Are you sure you want to delete this technology from the directory?"
        confirmText="Delete Technology"
        loading={deleting}
      />
    </div>
  );
}
