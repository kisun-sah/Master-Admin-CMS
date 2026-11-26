import React, { useState, useEffect } from 'react';
import { api, resolveMediaUrl } from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { FormPageShell } from '../../components/common/FormPageShell.jsx';
import { mergeAiFormPatch } from '../../components/common/ContextualAiAssistant.jsx';

export function SliderFormView({ editId = null, onNavigate }) {
  const { addToast } = useAuth();
  const isEditing = Boolean(editId);
  const [loading, setLoading] = useState(Boolean(editId));
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    subtitle: '',
    mediaType: 'image',
    mediaUrl: '',
    ctaText: 'Discover More',
    ctaLink: '',
    order: 0,
    status: 'active',
  });

  useEffect(() => {
    if (!editId) return;
    let active = true;
    setLoading(true);
    api
      .get('/sliders', { status: 'all' })
      .then((res) => {
        if (active && res.success) {
          const found = (res.data || []).find((s) => s._id === editId);
          if (found) {
            setFormData({
              title: found.title || '',
              subtitle: found.subtitle || '',
              mediaType: found.mediaType || 'image',
              mediaUrl: found.mediaUrl || '',
              ctaText: found.ctaText || 'Discover More',
              ctaLink: found.ctaLink || '',
              order: found.order || 0,
              status: found.status || 'active',
            });
          } else {
            addToast('Slider not found.', 'error');
          }
        }
      })
      .catch((err) => addToast(err.message || 'Failed to load slider details', 'error'))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [editId]);

  const persist = async (overrideStatus = null) => {
    if (!formData.title.trim()) {
      addToast('Slider headline is required.', 'error');
      return;
    }
    try {
      setSaving(true);
      const payload = { ...formData, status: overrideStatus || formData.status };
      if (isEditing) {
        await api.put(`/sliders/${editId}`, payload);
        addToast('Slider banner updated.', 'success');
      } else {
        await api.post('/sliders', payload);
        addToast('Slider banner created.', 'success');
      }
      onNavigate('sliders');
    } catch (err) {
      addToast(err.message || 'Failed to save slider banner', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <FormPageShell
      title={isEditing ? `Edit Slider: ${formData.title || '...'}` : 'Create Slider Banner'}
      subtitle="Full-page hero banner configuration with image/video media library support and CTA controls."
      backLabel="All Sliders"
      onCancel={() => onNavigate('sliders')}
      isEditing={isEditing}
      loading={loading}
      saving={saving}
      status={formData.status}
      statusOptions={[
        { value: 'active', label: 'Active' },
        { value: 'inactive', label: 'Inactive' },
      ]}
      onStatusChange={(status) => setFormData((prev) => ({ ...prev, status }))}
      onSaveDraft={() => persist('inactive')}
      onPublish={() => persist('active')}
      onSubmit={() => persist()}
      featuredImage={formData.mediaType === 'image' ? formData.mediaUrl : ''}
      onFeaturedImageChange={(mediaUrl) => setFormData((prev) => ({ ...prev, mediaUrl }))}
      featuredImageLabel="Banner Media Asset"
      aiModuleKey="slider"
      aiModuleLabel="Hero Slider"
      aiCurrentFields={formData}
      aiQuickActions={[
        { label: 'Generate Headline', actionType: 'generate_headline', prompt: 'Create a punchy hero banner headline (title) based on the banner image and context.' },
        { label: 'Generate Subtitle', actionType: 'generate_subtitle', prompt: 'Write a crisp, high-impact hero subtitle matching the headline.' },
        { label: 'Suggest CTA', actionType: 'suggest_cta', prompt: 'Suggest concise, high-converting CTA button text and target route hint.' },
      ]}
      onApplyAiField={(key, value) =>
        setFormData((prev) =>
          mergeAiFormPatch(prev, { [key]: value }, { fieldMap: { headline: 'title', cta: 'ctaText' } })
        )
      }
      onApplyAiAll={(patch) =>
        setFormData((prev) =>
          mergeAiFormPatch(prev, patch, { fieldMap: { headline: 'title', cta: 'ctaText' } })
        )
      }
      aiImageAnalyzeLabel="AI Analyze Banner Visual"
      previewContent={
        <div
          style={{
            position: 'relative',
            borderRadius: '12px',
            overflow: 'hidden',
            minHeight: '260px',
            background: '#0F172A',
            color: '#FFFFFF',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            padding: '40px',
          }}
        >
          {formData.mediaUrl && formData.mediaType === 'image' && (
            <img
              src={resolveMediaUrl(formData.mediaUrl)}
              alt=""
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                opacity: 0.45,
              }}
            />
          )}
          <div style={{ position: 'relative', zIndex: 2, maxWidth: '580px' }}>
            <h2 style={{ fontSize: '28px', fontWeight: 800, marginBottom: '10px' }}>
              {formData.title || 'Hero Banner Headline'}
            </h2>
            <p style={{ fontSize: '15px', opacity: 0.9, marginBottom: '18px' }}>{formData.subtitle}</p>
            {formData.ctaText && (
              <span className="btn btn-primary btn-sm">{formData.ctaText}</span>
            )}
          </div>
        </div>
      }
      sidebarExtra={
        <>
          <div className="form-group">
            <label className="form-label">Media Format</label>
            <select
              className="form-control"
              value={formData.mediaType}
              onChange={(e) => setFormData({ ...formData, mediaType: e.target.value })}
            >
              <option value="image">Image Banner</option>
              <option value="video">Video Background</option>
            </select>
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Slide Order</label>
            <input
              type="number"
              className="form-control"
              value={formData.order}
              onChange={(e) => setFormData({ ...formData, order: Number(e.target.value) })}
            />
          </div>
        </>
      }
    >
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Banner Content & Call-to-Action</h2>
        </div>
        <div className="card-body">
          <div className="form-group">
            <label className="form-label">Slide Headline *</label>
            <input
              type="text"
              className="form-control"
              required
              placeholder="e.g. Modernizing Enterprise Infrastructure"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Subtitle / Supporting Text</label>
            <textarea
              rows={3}
              className="form-control"
              placeholder="Concise hero subtitle shown under the main headline..."
              value={formData.subtitle}
              onChange={(e) => setFormData({ ...formData, subtitle: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Media URL (Image or MP4 Video)</label>
            <input
              type="text"
              className="form-control"
              placeholder="/uploads/... or https://..."
              value={formData.mediaUrl}
              onChange={(e) => setFormData({ ...formData, mediaUrl: e.target.value })}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">CTA Button Label</label>
              <input
                type="text"
                className="form-control"
                value={formData.ctaText}
                onChange={(e) => setFormData({ ...formData, ctaText: e.target.value })}
              />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">CTA Destination Path / URL</label>
              <input
                type="text"
                className="form-control"
                placeholder="/contact or /services"
                value={formData.ctaLink}
                onChange={(e) => setFormData({ ...formData, ctaLink: e.target.value })}
              />
            </div>
          </div>
        </div>
      </div>
    </FormPageShell>
  );
}
