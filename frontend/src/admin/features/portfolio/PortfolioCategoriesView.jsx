import React, { useState, useEffect } from 'react';
import { DataTable } from '../../components/ui/DataTable.jsx';
import { Modal } from '../../components/ui/Modal.jsx';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog.jsx';
import { StatusBadge } from '../../components/ui/StatusBadge.jsx';
import { api } from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { Plus, Edit, Trash2, Tag, Folder, ArrowLeft } from 'lucide-react';

export function PortfolioCategoriesView({ onNavigate }) {
  const { addToast } = useAuth();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    description: '',
    icon: 'Folder',
    parentCategory: '',
    status: 'active',
    order: 0,
  });
  const [saving, setSaving] = useState(false);

  const [deleteId, setDeleteId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchCategories = async () => {
    try {
      setLoading(true);
      const res = await api.get('/projects-products/categories');
      if (res.success) {
        setCategories(res.data || []);
      }
    } catch (err) {
      addToast(err.message || 'Failed to load categories', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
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
    setEditingCategory(null);
    setFormData({
      name: '',
      slug: '',
      description: '',
      icon: 'Folder',
      parentCategory: '',
      status: 'active',
      order: categories.length + 1,
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (cat) => {
    setEditingCategory(cat);
    setFormData({
      name: cat.name || '',
      slug: cat.slug || '',
      description: cat.description || '',
      icon: cat.icon || 'Folder',
      parentCategory: cat.parentCategory || '',
      status: cat.status || 'active',
      order: cat.order || 0,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      addToast('Category name is required', 'error');
      return;
    }
    const finalSlug = formData.slug.trim() || generateSlug(formData.name);

    try {
      setSaving(true);
      const payload = { ...formData, slug: finalSlug };

      if (editingCategory) {
        await api.put(`/projects-products/categories/${editingCategory._id}`, payload);
        addToast('Category updated successfully!', 'success');
      } else {
        await api.post('/projects-products/categories', payload);
        addToast('Category created successfully!', 'success');
      }

      setIsModalOpen(false);
      fetchCategories();
    } catch (err) {
      addToast(err.message || 'Failed to save category', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      setDeleting(true);
      await api.delete(`/projects-products/categories/${deleteId}`);
      addToast('Category deleted successfully!', 'success');
      setDeleteId(null);
      fetchCategories();
    } catch (err) {
      addToast(err.message || 'Failed to delete category', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const filteredCategories = categories.filter((cat) => {
    const matchesSearch =
      cat.name?.toLowerCase().includes(search.toLowerCase()) ||
      cat.slug?.toLowerCase().includes(search.toLowerCase()) ||
      cat.description?.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'all' || cat.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const columns = [
    {
      header: 'Category Name',
      accessor: 'name',
      render: (cat) => (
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
            <Folder size={16} />
          </div>
          <div>
            <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>{cat.name}</div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>/{cat.slug}</div>
          </div>
        </div>
      ),
    },
    {
      header: 'Description',
      accessor: 'description',
      render: (cat) => (
        <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
          {cat.description || '—'}
        </span>
      ),
    },
    {
      header: 'Parent Category',
      accessor: 'parentCategory',
      render: (cat) => (
        <span style={{ fontSize: '13px', color: 'var(--text-main)' }}>
          {cat.parentCategory || 'Root Level'}
        </span>
      ),
    },
    {
      header: 'Order',
      accessor: 'order',
      render: (cat) => <span style={{ fontWeight: 600 }}>{cat.order ?? 0}</span>,
    },
    {
      header: 'Status',
      accessor: 'status',
      render: (cat) => <StatusBadge status={cat.status} />,
    },
    {
      header: 'Actions',
      accessor: '_id',
      render: (cat) => (
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            className="btn-icon"
            onClick={() => handleOpenEdit(cat)}
            title="Edit Category"
            aria-label="Edit Category"
          >
            <Edit size={16} />
          </button>
          <button
            className="btn-icon text-danger"
            onClick={() => setDeleteId(cat._id)}
            title="Delete Category"
            aria-label="Delete Category"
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
            Project & Product Categories
          </h1>
          <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
            Organize and classify all showcase projects and products with structured hierarchical taxonomies.
          </p>
        </div>

        <button className="btn btn-primary" onClick={handleOpenCreate}>
          <Plus size={16} /> Add New Category
        </button>
      </div>

      <DataTable
        title="All Taxonomies"
        subtitle={`Showing ${filteredCategories.length} categories`}
        columns={columns}
        data={filteredCategories}
        loading={loading}
        search={search}
        onSearchChange={setSearch}
        filterValue={statusFilter}
        filterOptions={[
          { value: 'all', label: 'All Statuses' },
          { value: 'active', label: 'Active' },
          { value: 'inactive', label: 'Inactive' },
        ]}
        onFilterChange={setStatusFilter}
      />

      {/* Create / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingCategory ? 'Edit Category' : 'Create New Category'}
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
              {saving ? 'Saving...' : editingCategory ? 'Update Category' : 'Create Category'}
            </button>
          </>
        }
      >
        <form onSubmit={handleSubmit}>
          <div className="form-group" style={{ marginBottom: '16px' }}>
            <label className="form-label">Category Name *</label>
            <input
              type="text"
              className="form-control"
              placeholder="e.g. Website Development, Mobile Apps, SaaS"
              value={formData.name}
              onChange={(e) => {
                const name = e.target.value;
                setFormData((prev) => ({
                  ...prev,
                  name,
                  slug: editingCategory ? prev.slug : generateSlug(name),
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
              placeholder="website-development"
              value={formData.slug}
              onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
              required
            />
            <small style={{ color: 'var(--text-muted)', fontSize: '11px', marginTop: '4px', display: 'block' }}>
              Used in public routing and filtering URL queries.
            </small>
          </div>

          <div className="form-group" style={{ marginBottom: '16px' }}>
            <label className="form-label">Parent Category</label>
            <select
              className="form-control"
              value={formData.parentCategory}
              onChange={(e) => setFormData({ ...formData, parentCategory: e.target.value })}
            >
              <option value="">None (Root Category)</option>
              {categories
                .filter((c) => !editingCategory || c._id !== editingCategory._id)
                .map((c) => (
                  <option key={c._id} value={c.name}>
                    {c.name}
                  </option>
                ))}
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: '16px' }}>
            <label className="form-label">Description</label>
            <textarea
              className="form-control"
              rows={3}
              placeholder="Brief summary of projects & products under this category..."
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
        title="Delete Category"
        message="Are you sure you want to delete this category? If any portfolio items are assigned to it, the action will be blocked to protect data integrity."
        confirmText="Delete Category"
        loading={deleting}
      />
    </div>
  );
}
