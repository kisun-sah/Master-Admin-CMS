import React, { useState, useEffect } from 'react';
import { api } from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { FormPageShell } from '../../components/common/FormPageShell.jsx';
import { RichTextEditor } from '../../components/common/RichTextEditor.jsx';
import { SEOPanel } from '../../components/common/SEOPanel.jsx';
import { mergeAiFormPatch } from '../../components/common/ContextualAiAssistant.jsx';

export function BlogFormView({ editId = null, onNavigate }) {
  const { addToast } = useAuth();
  const isEditing = Boolean(editId);
  const [loading, setLoading] = useState(Boolean(editId));
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    slug: '',
    excerpt: '',
    body: '',
    featuredImage: '',
    category: 'Insights',
    tags: '',
    status: 'draft',
    seo: { title: '', metaDescription: '', robots: 'index, follow' },
  });

  useEffect(() => {
    if (!editId) return;
    let active = true;
    setLoading(true);
    api
      .get(`/blogs/${editId}`)
      .then((res) => {
        if (active && res.success && res.data) {
          const post = res.data;
          setFormData({
            title: post.title || '',
            slug: post.slug || '',
            excerpt: post.excerpt || '',
            body: post.body || '',
            featuredImage: post.featuredImage || '',
            category: post.category || 'Insights',
            tags: Array.isArray(post.tags) ? post.tags.join(', ') : '',
            status: post.status || 'draft',
            seo: post.seo || { title: '', metaDescription: '', robots: 'index, follow' },
          });
        }
      })
      .catch((err) => addToast(err.message || 'Failed to load blog post', 'error'))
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
      addToast('Article title is required.', 'error');
      return;
    }
    try {
      setSaving(true);
      const payload = {
        ...formData,
        status: overrideStatus || formData.status,
        tags: String(formData.tags || '')
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
      };

      if (isEditing) {
        await api.put(`/blogs/${editId}`, payload);
        addToast('Article updated successfully.', 'success');
      } else {
        await api.post('/blogs', payload);
        addToast('Article created successfully.', 'success');
      }
      onNavigate('blogs');
    } catch (err) {
      addToast(err.message || 'Failed to save article', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <FormPageShell
      title={isEditing ? `Edit Article: ${formData.title || '...'}` : 'Create New Article'}
      subtitle="Full-page editorial workspace with Tiptap rich formatting, Gemini writing assist, and SEO controls."
      backLabel="All Articles"
      onCancel={() => onNavigate('blogs')}
      isEditing={isEditing}
      loading={loading}
      saving={saving}
      status={formData.status}
      statusOptions={[
        { value: 'draft', label: 'Draft' },
        { value: 'published', label: 'Published' },
        { value: 'archived', label: 'Archived' },
      ]}
      onStatusChange={(status) => setFormData((prev) => ({ ...prev, status }))}
      onSaveDraft={() => persist('draft')}
      onPublish={() => persist('published')}
      onSubmit={() => persist()}
      featuredImage={formData.featuredImage}
      onFeaturedImageChange={(featuredImage) => setFormData((prev) => ({ ...prev, featuredImage }))}
      aiModuleKey="blog"
      aiModuleLabel="Blog Article"
      aiCurrentFields={formData}
      aiQuickActions={[
        { label: 'Write Article', actionType: 'write_article', prompt: 'Write a structured, engaging blog article body with clear H2 headings and excerpt based on the title and category.' },
        { label: 'Improve Copy', actionType: 'improve_copy', prompt: 'Polish the article body and excerpt for clarity, flow, and readability while keeping existing facts.' },
        { label: 'Generate Headings', actionType: 'generate_headings', prompt: 'Restructure the article with clear scannable H2 and H3 section headings.' },
        { label: 'Generate SEO', actionType: 'generate_seo', prompt: 'Generate optimized SEO title, meta description, and relevant article tags.' },
      ]}
      onApplyAiField={(key, value) => setFormData((prev) => mergeAiFormPatch(prev, { [key]: value }))}
      onApplyAiAll={(patch) => setFormData((prev) => mergeAiFormPatch(prev, patch))}
      aiImageAnalyzeLabel="AI Analyze Article Image"
      previewContent={
        <article style={{ maxWidth: '800px', margin: '0 auto' }}>
          <h1 style={{ fontSize: '28px', fontWeight: 800, marginBottom: '12px' }}>
            {formData.title || 'Untitled Article'}
          </h1>
          <p style={{ color: 'var(--text-muted)', marginBottom: '20px' }}>{formData.excerpt}</p>
          <div className="rte-prose-preview" dangerouslySetInnerHTML={{ __html: formData.body || '<p>No body content yet.</p>' }} />
        </article>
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
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Tags (comma-separated)</label>
            <input
              type="text"
              className="form-control"
              placeholder="Cloud, Architecture, AI"
              value={formData.tags}
              onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
            />
          </div>
        </>
      }
    >
      {/* Basic Info */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Basic Information</h2>
        </div>
        <div className="card-body">
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '16px' }}>
            <div className="form-group">
              <label className="form-label">Article Title *</label>
              <input
                type="text"
                className="form-control"
                required
                placeholder="Captivating headline..."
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
            <label className="form-label">Summary / Excerpt</label>
            <textarea
              rows={2}
              className="form-control"
              placeholder="Short teaser shown in blog listings..."
              value={formData.excerpt}
              onChange={(e) => setFormData({ ...formData, excerpt: e.target.value })}
            />
          </div>
        </div>
      </div>

      {/* Article Body */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Article Body</h2>
        </div>
        <div className="card-body">
          <RichTextEditor
            value={formData.body}
            onChange={(html) => setFormData((prev) => ({ ...prev, body: html }))}
            placeholder="Write or format your article using the visual editor..."
            enableAiAssistant={true}
            articleContext={{
              title: formData.title,
              excerpt: formData.excerpt,
              featuredImage: formData.featuredImage,
            }}
            onApplyMetadata={(meta) => {
              setFormData((prev) => ({
                ...prev,
                excerpt: meta.excerpt || prev.excerpt,
                tags: Array.isArray(meta.tags) && meta.tags.length > 0 ? meta.tags.join(', ') : prev.tags,
                seo: {
                  ...(prev.seo || {}),
                  title: meta.seoTitle || prev.seo?.title || '',
                  metaDescription: meta.metaDescription || prev.seo?.metaDescription || '',
                },
              }));
              addToast('AI SEO & excerpt suggestions applied.', 'success');
            }}
          />
        </div>
      </div>

      {/* SEO Metadata */}
      <SEOPanel
        seo={formData.seo}
        onChange={(seo) => setFormData((prev) => ({ ...prev, seo }))}
        defaultTitle={formData.title}
      />
    </FormPageShell>
  );
}
