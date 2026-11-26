import React, { useState, useEffect } from 'react';
import { Layers, Trash2 } from 'lucide-react';
import { api } from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { FormPageShell } from '../../components/common/FormPageShell.jsx';
import { RichTextEditor } from '../../components/common/RichTextEditor.jsx';
import { SEOPanel } from '../../components/common/SEOPanel.jsx';
import { mergeAiFormPatch } from '../../components/common/ContextualAiAssistant.jsx';

export function PageFormView({ editId = null, onNavigate }) {
  const { addToast } = useAuth();
  const isEditing = Boolean(editId);
  const [loading, setLoading] = useState(Boolean(editId));
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    slug: '',
    excerpt: '',
    featuredImage: '',
    order: 0,
    status: 'draft',
    layout: 'default',
    placement: { showInHeader: true, showInFooter: true, isHomepage: false },
    blocks: [
      {
        type: 'rich_text',
        title: 'Introduction',
        content: '<p>Write your page content here...</p>',
        order: 0,
      },
    ],
    seo: { title: '', metaDescription: '', robots: 'index, follow' },
  });

  useEffect(() => {
    if (!editId) return;
    let active = true;
    setLoading(true);
    api
      .get(`/pages/${editId}`)
      .then((res) => {
        if (active && res.success && res.data) {
          const p = res.data;
          setFormData({
            title: p.title || '',
            slug: p.slug || '',
            excerpt: p.excerpt || '',
            featuredImage: p.featuredImage || '',
            order: p.order ?? 0,
            status: p.status || 'draft',
            layout: p.layout || 'default',
            placement: p.placement || { showInHeader: false, showInFooter: false, isHomepage: false },
            blocks: Array.isArray(p.blocks) ? p.blocks : [],
            seo: p.seo || { title: '', metaDescription: '', robots: 'index, follow' },
          });
        }
      })
      .catch((err) => addToast(err.message || 'Failed to load page', 'error'))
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

  const handleAddBlock = (type) => {
    const newBlock = {
      type,
      title: type === 'hero' ? 'Hero Headline' : 'Section Heading',
      content: type === 'rich_text' ? '<p>Content description...</p>' : '',
      buttonText: type === 'hero' || type === 'cta' ? 'Get Started' : '',
      buttonLink: type === 'hero' || type === 'cta' ? '/contact' : '',
      order: formData.blocks.length,
    };
    setFormData((prev) => ({ ...prev, blocks: [...prev.blocks, newBlock] }));
  };

  const handleRemoveBlock = (index) => {
    setFormData((prev) => ({
      ...prev,
      blocks: prev.blocks.filter((_, idx) => idx !== index),
    }));
  };

  const persist = async (overrideStatus = null) => {
    if (!formData.title.trim()) {
      addToast('Page title is required.', 'error');
      return;
    }
    try {
      setSaving(true);
      const payload = { ...formData, status: overrideStatus || formData.status };
      if (isEditing) {
        await api.put(`/pages/${editId}`, payload);
        addToast('Page updated successfully.', 'success');
      } else {
        await api.post('/pages', payload);
        addToast('Page created successfully.', 'success');
      }
      onNavigate('pages');
    } catch (err) {
      addToast(err.message || 'Failed to save page', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <FormPageShell
      title={isEditing ? `Edit Page: ${formData.title || '...'}` : 'Create New Page'}
      subtitle="Design CMS pages with modular blocks, placement directives, and SEO settings."
      backLabel="All Pages"
      onCancel={() => onNavigate('pages')}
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
      featuredImageLabel="Featured Page Banner"
      aiModuleKey="page"
      aiModuleLabel="CMS Page"
      aiCurrentFields={formData}
      aiQuickActions={[
        { label: 'Generate Page Content', actionType: 'generate_content', prompt: 'Generate structured HTML page content, headline, and concise excerpt for this CMS page.' },
        { label: 'Improve Sections', actionType: 'improve_copy', prompt: 'Polish the existing page block content and excerpt for clarity and engagement.' },
        { label: 'Generate Metadata', actionType: 'generate_seo', prompt: 'Generate SEO page title and meta description.' },
      ]}
      onApplyAiField={(key, value) =>
        setFormData((prev) => {
          const next = mergeAiFormPatch(prev, { [key]: value });
          if (['content', 'body'].includes(key) && typeof value === 'string' && prev.blocks.length > 0) {
            const blocks = [...prev.blocks];
            blocks[0] = { ...blocks[0], content: value };
            next.blocks = blocks;
          }
          return next;
        })
      }
      onApplyAiAll={(patch) =>
        setFormData((prev) => {
          const next = mergeAiFormPatch(prev, patch);
          const htmlSection = patch.content || patch.body;
          if (typeof htmlSection === 'string' && prev.blocks.length > 0) {
            const blocks = [...prev.blocks];
            blocks[0] = { ...blocks[0], content: htmlSection };
            next.blocks = blocks;
          }
          return next;
        })
      }
      aiImageAnalyzeLabel="AI Analyze Page Banner"
      previewContent={
        <div>
          <h1 style={{ fontSize: '26px', fontWeight: 700, marginBottom: '8px' }}>{formData.title || 'Untitled Page'}</h1>
          <p style={{ color: 'var(--text-muted)', marginBottom: '20px' }}>{formData.excerpt}</p>
          {formData.blocks.map((b, i) => (
            <div key={i} style={{ marginBottom: '16px', padding: '14px', border: '1px solid var(--border)', borderRadius: '8px' }}>
              <div style={{ fontWeight: 700, marginBottom: '6px' }}>{b.title}</div>
              <div dangerouslySetInnerHTML={{ __html: b.content || '' }} />
            </div>
          ))}
        </div>
      }
      sidebarExtra={
        <>
          <div className="form-group">
            <label className="form-label">Page Layout</label>
            <select
              className="form-control"
              value={formData.layout}
              onChange={(e) => setFormData({ ...formData, layout: e.target.value })}
            >
              <option value="default">Default</option>
              <option value="landing">Landing Page</option>
              <option value="full-width">Full Width</option>
              <option value="sidebar">With Sidebar</option>
            </select>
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
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13px' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <input
                type="checkbox"
                checked={formData.placement?.showInHeader || false}
                onChange={(e) =>
                  setFormData({ ...formData, placement: { ...formData.placement, showInHeader: e.target.checked } })
                }
              />
              Show in Header Navigation
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <input
                type="checkbox"
                checked={formData.placement?.showInFooter || false}
                onChange={(e) =>
                  setFormData({ ...formData, placement: { ...formData.placement, showInFooter: e.target.checked } })
                }
              />
              Show in Footer
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <input
                type="checkbox"
                checked={formData.placement?.isHomepage || false}
                onChange={(e) =>
                  setFormData({ ...formData, placement: { ...formData.placement, isHomepage: e.target.checked } })
                }
              />
              Designate as Homepage
            </label>
          </div>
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
              <label className="form-label">Page Title *</label>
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
            <label className="form-label">Page Summary / Excerpt</label>
            <textarea
              rows={2}
              className="form-control"
              value={formData.excerpt}
              onChange={(e) => setFormData({ ...formData, excerpt: e.target.value })}
            />
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <span style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700 }}>
            <Layers size={16} color="var(--primary)" /> Page Section Blocks
          </span>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleAddBlock('rich_text')}>
              + Text Block
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleAddBlock('hero')}>
              + Hero CTA
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleAddBlock('features')}>
              + Features Grid
            </button>
          </div>
        </div>
        <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {formData.blocks.map((block, idx) => (
            <div
              key={idx}
              style={{
                padding: '14px',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--bg-canvas)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span className="badge badge-info" style={{ textTransform: 'uppercase' }}>
                  {block.type}
                </span>
                <button
                  type="button"
                  className="btn-icon"
                  style={{ color: 'var(--danger)' }}
                  onClick={() => handleRemoveBlock(idx)}
                >
                  <Trash2 size={14} />
                </button>
              </div>
              <input
                type="text"
                className="form-control"
                style={{ marginBottom: '8px' }}
                placeholder="Block Title..."
                value={block.title || ''}
                onChange={(e) => {
                  const updated = [...formData.blocks];
                  updated[idx] = { ...updated[idx], title: e.target.value };
                  setFormData({ ...formData, blocks: updated });
                }}
              />
              <RichTextEditor
                value={block.content || ''}
                onChange={(html) => {
                  const updated = [...formData.blocks];
                  updated[idx] = { ...updated[idx], content: html };
                  setFormData({ ...formData, blocks: updated });
                }}
                placeholder="Write section HTML or formatted text..."
                enableAiAssistant={true}
                articleContext={{
                  title: `${formData.title} — ${block.title || block.type}`,
                  excerpt: formData.excerpt,
                  featuredImage: formData.featuredImage,
                }}
              />
            </div>
          ))}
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
