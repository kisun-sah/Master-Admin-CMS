import React, { useState, useEffect } from 'react';
import { api } from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { FormPageShell } from '../../components/common/FormPageShell.jsx';
import { RichTextEditor } from '../../components/common/RichTextEditor.jsx';
import { SEOPanel } from '../../components/common/SEOPanel.jsx';
import { mergeAiFormPatch } from '../../components/common/ContextualAiAssistant.jsx';

export function ServiceFormView({ editId = null, onNavigate }) {
  const { addToast } = useAuth();
  const isEditing = Boolean(editId);
  const [loading, setLoading] = useState(Boolean(editId));
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    slug: '',
    shortDescription: '',
    content: '',
    category: 'General',
    icon: '',
    featuredImage: '',
    featured: false,
    order: 0,
    status: 'published',
    ctaLabel: 'Learn More',
    ctaLink: '',
    seo: { title: '', metaDescription: '', robots: 'index, follow' },
  });

  useEffect(() => {
    if (!editId) return;
    let active = true;
    setLoading(true);
    api
      .get(`/services/${editId}`)
      .then((res) => {
        if (active && res.success && res.data) {
          const s = res.data;
          setFormData({
            title: s.title || '',
            slug: s.slug || '',
            shortDescription: s.shortDescription || '',
            content: s.content || '',
            category: s.category || 'General',
            icon: s.icon || '',
            featuredImage: s.featuredImage || '',
            featured: !!s.featured,
            order: s.order || 0,
            status: s.status || 'published',
            ctaLabel: s.ctaLabel || 'Learn More',
            ctaLink: s.ctaLink || '',
            seo: s.seo || { title: '', metaDescription: '', robots: 'index, follow' },
          });
        }
      })
      .catch((err) => addToast(err.message || 'Failed to load service details', 'error'))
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
      addToast('Service title is required.', 'error');
      return;
    }
    try {
      setSaving(true);
      const payload = { ...formData, status: overrideStatus || formData.status };
      if (isEditing) {
        await api.put(`/services/${editId}`, payload);
        addToast('Service updated successfully.', 'success');
      } else {
        await api.post('/services', payload);
        addToast('Service created successfully.', 'success');
      }
      onNavigate('services');
    } catch (err) {
      addToast(err.message || 'Failed to save service', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <FormPageShell
      title={isEditing ? `Edit Service: ${formData.title || '...'}` : 'Create New Service'}
      subtitle="Configure enterprise service details, CTAs, featured placement, and search metadata."
      backLabel="All Services"
      onCancel={() => onNavigate('services')}
      isEditing={isEditing}
      loading={loading}
      saving={saving}
      status={formData.status}
      statusOptions={[
        { value: 'published', label: 'Published' },
        { value: 'draft', label: 'Draft' },
        { value: 'archived', label: 'Archived' },
      ]}
      onStatusChange={(status) => setFormData((prev) => ({ ...prev, status }))}
      onSaveDraft={() => persist('draft')}
      onPublish={() => persist('published')}
      onSubmit={() => persist()}
      featuredImage={formData.featuredImage}
      onFeaturedImageChange={(featuredImage) => setFormData((prev) => ({ ...prev, featuredImage }))}
      aiModuleKey="service"
      aiModuleLabel="Service"
      aiCurrentFields={formData}
      aiQuickActions={[
        { label: 'Improve Description', actionType: 'improve_copy', prompt: 'Improve the service shortDescription and HTML content for enterprise clarity and value proposition.' },
        { label: 'Generate Features', actionType: 'generate_features', prompt: 'Generate structured key features and deliverables inside semantic HTML content.' },
        { label: 'Generate Benefits', actionType: 'generate_benefits', prompt: 'Add a clear client benefits section in semantic HTML plus concise CTA label.' },
        { label: 'Generate SEO', actionType: 'generate_seo', prompt: 'Generate SEO title and meta description for this service page.' },
      ]}
      onApplyAiField={(key, value) => setFormData((prev) => mergeAiFormPatch(prev, { [key]: value }))}
      onApplyAiAll={(patch) => setFormData((prev) => mergeAiFormPatch(prev, patch))}
      aiImageAnalyzeLabel="AI Analyze Service Image"
      previewContent={
        <div>
          <span className="badge badge-info">{formData.category}</span>
          <h2 style={{ fontSize: '24px', fontWeight: 700, margin: '10px 0' }}>{formData.title || 'Untitled Service'}</h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '16px' }}>{formData.shortDescription}</p>
          <div className="rte-prose-preview" dangerouslySetInnerHTML={{ __html: formData.content || '<p>No content yet.</p>' }} />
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
            <label className="form-label">Display Order</label>
            <input
              type="number"
              className="form-control"
              value={formData.order}
              onChange={(e) => setFormData({ ...formData, order: Number(e.target.value) })}
            />
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: 600 }}>
            <input
              type="checkbox"
              checked={formData.featured}
              onChange={(e) => setFormData({ ...formData, featured: e.target.checked })}
            />
            Feature on homepage services grid
          </label>
        </>
      }
    >
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Basic Information</h2>
        </div>
        <div className="card-body">
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '16px' }}>
            <div className="form-group">
              <label className="form-label">Service Title *</label>
              <input
                type="text"
                className="form-control"
                required
                placeholder="e.g. Cloud Infrastructure Consulting"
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

          <div className="form-group">
            <label className="form-label">Short Summary</label>
            <textarea
              rows={2}
              className="form-control"
              placeholder="Brief description for service cards and summaries..."
              value={formData.shortDescription}
              onChange={(e) => setFormData({ ...formData, shortDescription: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Detailed Content</label>
            <RichTextEditor
              value={formData.content}
              onChange={(html) => setFormData((prev) => ({ ...prev, content: html }))}
              placeholder="In-depth service specifications, process details, and value proposition..."
              enableAiAssistant={true}
              articleContext={{
                title: formData.title,
                excerpt: formData.shortDescription,
                featuredImage: formData.featuredImage,
              }}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">CTA Button Label</label>
              <input
                type="text"
                className="form-control"
                value={formData.ctaLabel}
                onChange={(e) => setFormData({ ...formData, ctaLabel: e.target.value })}
              />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">CTA Target Route / URL</label>
              <input
                type="text"
                className="form-control"
                placeholder="/contact"
                value={formData.ctaLink}
                onChange={(e) => setFormData({ ...formData, ctaLink: e.target.value })}
              />
            </div>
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
