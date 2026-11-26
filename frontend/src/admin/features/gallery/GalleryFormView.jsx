import React, { useState, useEffect } from 'react';
import { api } from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { FormPageShell } from '../../components/common/FormPageShell.jsx';
import { SEOPanel } from '../../components/common/SEOPanel.jsx';
import { mergeAiFormPatch } from '../../components/common/ContextualAiAssistant.jsx';

export function GalleryFormView({ editId = null, onNavigate }) {
  const { addToast } = useAuth();
  const isEditing = Boolean(editId);
  const [loading, setLoading] = useState(Boolean(editId));
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    slug: '',
    description: '',
    coverImage: '',
    category: 'Events',
    eventDate: '',
    displayOrder: 0,
    status: 'published',
    seo: { title: '', metaDescription: '', robots: 'index, follow' },
  });

  useEffect(() => {
    if (!editId) return;
    let active = true;
    setLoading(true);
    api
      .get(`/gallery/albums/${editId}`)
      .then((res) => {
        if (active && res.success && res.data) {
          const a = res.data;
          setFormData({
            title: a.title || '',
            slug: a.slug || '',
            description: a.description || '',
            coverImage: a.coverImage || '',
            category: a.category || 'Events',
            eventDate: a.eventDate ? a.eventDate.slice(0, 10) : '',
            displayOrder: a.displayOrder || 0,
            status: a.status || 'published',
            seo: a.seo || { title: '', metaDescription: '', robots: 'index, follow' },
          });
        }
      })
      .catch((err) => addToast(err.message || 'Failed to load album details', 'error'))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [editId]);

  const handleTitleChange = (val) => {
    setFormData((prev) => ({
      ...prev,
      title: val,
      slug:
        !isEditing && (!prev.slug || prev.slug === '')
          ? val
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, '-')
              .replace(/(^-|-$)+/g, '')
          : prev.slug,
    }));
  };

  const persist = async (overrideStatus = null) => {
    if (!formData.title.trim()) {
      addToast('Album title is required.', 'error');
      return;
    }
    try {
      setSaving(true);
      const payload = { ...formData, status: overrideStatus || formData.status };
      if (isEditing) {
        await api.put(`/gallery/albums/${editId}`, payload);
        addToast('Gallery album updated successfully.', 'success');
      } else {
        await api.post('/gallery/albums', payload);
        addToast('Gallery album created successfully.', 'success');
      }
      onNavigate('gallery');
    } catch (err) {
      addToast(err.message || 'Failed to save gallery album', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <FormPageShell
      title={isEditing ? `Edit Album: ${formData.title || '...'}` : 'Create Gallery Album'}
      subtitle="Organize public organization photo albums, cover imagery, event metadata, and SEO."
      backLabel="All Albums & Photos"
      onCancel={() => onNavigate('gallery')}
      isEditing={isEditing}
      loading={loading}
      saving={saving}
      status={formData.status}
      statusOptions={[
        { value: 'published', label: 'Published' },
        { value: 'draft', label: 'Draft' },
      ]}
      onStatusChange={(status) => setFormData((prev) => ({ ...prev, status }))}
      onSaveDraft={() => persist('draft')}
      onPublish={() => persist('published')}
      onSubmit={() => persist()}
      featuredImage={formData.coverImage}
      onFeaturedImageChange={(coverImage) => setFormData((prev) => ({ ...prev, coverImage }))}
      featuredImageLabel="Album Cover Image"
      aiModuleKey="gallery"
      aiModuleLabel="Gallery Album"
      aiCurrentFields={formData}
      aiQuickActions={[
        { label: 'Suggest Title', actionType: 'generate_title', prompt: 'Suggest an accurate, descriptive gallery album title based on the cover image and context.' },
        { label: 'Generate Description', actionType: 'improve_copy', prompt: 'Write a concise, clean plain-text description for this gallery album.' },
        { label: 'Generate SEO', actionType: 'generate_seo', prompt: 'Generate SEO title and meta description for this photo album.' },
      ]}
      onApplyAiField={(key, value) => setFormData((prev) => mergeAiFormPatch(prev, { [key]: value }))}
      onApplyAiAll={(patch) => setFormData((prev) => mergeAiFormPatch(prev, patch))}
      aiImageAnalyzeLabel="AI Analyze Cover Photo"
      previewContent={
        <div>
          <span className="badge badge-info">{formData.category}</span>
          <h2 style={{ fontSize: '24px', fontWeight: 700, margin: '10px 0' }}>{formData.title || 'Untitled Album'}</h2>
          <p style={{ color: 'var(--text-muted)' }}>{formData.description}</p>
        </div>
      }
      sidebarExtra={
        <>
          <div className="form-group">
            <label className="form-label">Category</label>
            <input
              type="text"
              className="form-control"
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Event Date</label>
            <input
              type="date"
              className="form-control"
              value={formData.eventDate}
              onChange={(e) => setFormData({ ...formData, eventDate: e.target.value })}
            />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Display Order</label>
            <input
              type="number"
              className="form-control"
              value={formData.displayOrder}
              onChange={(e) => setFormData({ ...formData, displayOrder: Number(e.target.value) })}
            />
          </div>
        </>
      }
    >
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Album Information</h2>
        </div>
        <div className="card-body">
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '16px' }}>
            <div className="form-group">
              <label className="form-label">Album Title *</label>
              <input
                type="text"
                className="form-control"
                required
                value={formData.title}
                onChange={(e) => handleTitleChange(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">URL Slug *</label>
              <input
                type="text"
                className="form-control"
                required
                value={formData.slug}
                onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
              />
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Description</label>
            <textarea
              rows={4}
              className="form-control"
              placeholder="Event summary or showcase notes..."
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            />
          </div>
        </div>
      </div>

      <SEOPanel
        seo={formData.seo}
        onChange={(seo) => setFormData((prev) => ({ ...prev, seo }))}
        defaultTitle={formData.title}
      />
    </FormPageShell>
  );
}
