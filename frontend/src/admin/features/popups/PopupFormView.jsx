import React, { useState, useEffect } from 'react';
import { api, resolveMediaUrl } from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { FormPageShell } from '../../components/common/FormPageShell.jsx';
import { mergeAiFormPatch } from '../../components/common/ContextualAiAssistant.jsx';

export function PopupFormView({ editId = null, onNavigate }) {
  const { addToast } = useAuth();
  const isEditing = Boolean(editId);
  const [loading, setLoading] = useState(Boolean(editId));
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    content: '',
    mediaUrl: '',
    ctaText: 'Learn More',
    ctaLink: '',
    frequency: 'once_per_session',
    status: 'inactive',
  });

  useEffect(() => {
    if (!editId) return;
    let active = true;
    setLoading(true);
    api
      .get('/popups')
      .then((res) => {
        if (active && res.success) {
          const found = (res.data || []).find((p) => p._id === editId);
          if (found) {
            setFormData({
              title: found.title || '',
              content: found.content || '',
              mediaUrl: found.mediaUrl || '',
              ctaText: found.ctaText || 'Learn More',
              ctaLink: found.ctaLink || '',
              frequency: found.frequency || 'once_per_session',
              status: found.status || 'inactive',
            });
          } else {
            addToast('Popup campaign not found.', 'error');
          }
        }
      })
      .catch((err) => addToast(err.message || 'Failed to load popup details', 'error'))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [editId]);

  const persist = async (overrideStatus = null) => {
    if (!formData.title.trim()) {
      addToast('Popup heading is required.', 'error');
      return;
    }
    try {
      setSaving(true);
      const payload = { ...formData, status: overrideStatus || formData.status };
      if (isEditing) {
        await api.put(`/popups/${editId}`, payload);
        addToast('Popup updated.', 'success');
      } else {
        await api.post('/popups', payload);
        addToast('Popup created.', 'success');
      }
      onNavigate('popups');
    } catch (err) {
      addToast(err.message || 'Failed to save popup campaign', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <FormPageShell
      title={isEditing ? `Edit Popup: ${formData.title || '...'}` : 'Create Marketing Popup'}
      subtitle="Configure visitor announcements, display rules, CTA action, and optional campaign visual."
      backLabel="All Popups"
      onCancel={() => onNavigate('popups')}
      isEditing={isEditing}
      loading={loading}
      saving={saving}
      status={formData.status}
      statusOptions={[
        { value: 'inactive', label: 'Inactive (Paused)' },
        { value: 'active', label: 'Active (Live on Website)' },
      ]}
      onStatusChange={(status) => setFormData((prev) => ({ ...prev, status }))}
      onSaveDraft={() => persist('inactive')}
      onPublish={() => persist('active')}
      onSubmit={() => persist()}
      featuredImage={formData.mediaUrl}
      onFeaturedImageChange={(mediaUrl) => setFormData((prev) => ({ ...prev, mediaUrl }))}
      featuredImageLabel="Popup Campaign Graphic"
      aiModuleKey="popup"
      aiModuleLabel="Popup Campaign"
      aiCurrentFields={formData}
      aiQuickActions={[
        { label: 'Generate Heading', actionType: 'generate_headline', prompt: 'Write a clear, attention-grabbing popup heading (title).' },
        { label: 'Generate Message', actionType: 'generate_copy', prompt: 'Write a concise, persuasive popup description (content) under 35 words.' },
        { label: 'Suggest CTA & Rules', actionType: 'suggest_rules', prompt: 'Suggest compelling CTA text and best display frequency rule (once_per_session, once_per_day, or always).' },
      ]}
      onApplyAiField={(key, value) =>
        setFormData((prev) =>
          mergeAiFormPatch(prev, { [key]: value }, { fieldMap: { heading: 'title', description: 'content', cta: 'ctaText' } })
        )
      }
      onApplyAiAll={(patch) =>
        setFormData((prev) =>
          mergeAiFormPatch(prev, patch, { fieldMap: { heading: 'title', description: 'content', cta: 'ctaText' } })
        )
      }
      aiImageAnalyzeLabel="AI Analyze Campaign Image"
      previewContent={
        <div
          style={{
            maxWidth: '460px',
            margin: '16px auto',
            padding: '24px',
            borderRadius: '14px',
            border: '1px solid var(--border)',
            boxShadow: 'var(--shadow-lg)',
            textAlign: 'center',
            background: 'var(--surface)',
          }}
        >
          {formData.mediaUrl && (
            <img
              src={resolveMediaUrl(formData.mediaUrl)}
              alt=""
              style={{ width: '100%', maxHeight: '180px', objectFit: 'cover', borderRadius: '8px', marginBottom: '14px' }}
            />
          )}
          <h3 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '8px' }}>
            {formData.title || 'Popup Heading'}
          </h3>
          <p style={{ fontSize: '14px', color: 'var(--text-muted)', marginBottom: '18px' }}>
            {formData.content || 'Announcement message body...'}
          </p>
          <span className="btn btn-primary btn-sm">{formData.ctaText || 'Learn More'}</span>
        </div>
      }
      sidebarExtra={
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">Display Frequency Rule</label>
          <select
            className="form-control"
            value={formData.frequency}
            onChange={(e) => setFormData({ ...formData, frequency: e.target.value })}
          >
            <option value="once_per_session">Once Per Session</option>
            <option value="once_per_day">Once Per Day</option>
            <option value="always">Always Show</option>
          </select>
        </div>
      }
    >
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Popup Campaign Details</h2>
        </div>
        <div className="card-body">
          <div className="form-group">
            <label className="form-label">Popup Heading *</label>
            <input
              type="text"
              className="form-control"
              required
              placeholder="e.g. Q4 Digital Transformation Consultation"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Description / Message</label>
            <textarea
              rows={4}
              className="form-control"
              placeholder="Body copy displayed inside the announcement card..."
              value={formData.content}
              onChange={(e) => setFormData({ ...formData, content: e.target.value })}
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
              <label className="form-label">CTA Link URL</label>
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
    </FormPageShell>
  );
}
