import React, { useState, useEffect } from 'react';
import {
  FolderKanban,
  Package,
  BookOpen,
  Sliders,
  FileText,
  Briefcase,
  MessageSquarePlus,
  HelpCircle,
  Images,
  Quote,
  Users,
  Handshake,
  UserPlus,
  Image as ImageIcon,
  ShieldCheck,
  CheckCircle2,
  Wand2,
  Loader2,
  AlertTriangle,
  X,
  Check,
  Sparkles,
} from 'lucide-react';
import { api, resolveMediaUrl } from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { MediaPickerModal } from '../../components/common/MediaPickerModal.jsx';
import { RichTextEditor } from '../../components/common/RichTextEditor.jsx';

const GENERATOR_MODULES = [
  { key: 'project', label: 'Project', desc: 'Portfolio showcase project', icon: FolderKanban },
  { key: 'product', label: 'Product', desc: 'Digital or physical product', icon: Package },
  { key: 'blog', label: 'Blog Post', desc: 'Editorial article & SEO', icon: BookOpen },
  { key: 'service', label: 'Service', desc: 'Service offering page', icon: Briefcase },
  { key: 'page', label: 'Page', desc: 'CMS landing or info page', icon: FileText },
  { key: 'slider', label: 'Slider', desc: 'Homepage hero banner', icon: Sliders },
  { key: 'popup', label: 'Popup', desc: 'Announcement campaign popup', icon: MessageSquarePlus },
  { key: 'faq', label: 'FAQ', desc: 'Verified customer Q&A', icon: HelpCircle },
  { key: 'gallery', label: 'Gallery Album', desc: 'Organization photo album', icon: Images },
  { key: 'testimonial', label: 'Testimonial', desc: 'Client quote & rating', icon: Quote },
  { key: 'team', label: 'Team Member', desc: 'Staff profile & bio', icon: Users },
  { key: 'partner', label: 'Partner', desc: 'Brand partner entry', icon: Handshake },
  { key: 'career', label: 'Job Vacancy', desc: 'Open role posting', icon: UserPlus },
];

export function ContentGeneratorTab() {
  const { addToast } = useAuth();
  const [selectedModule, setSelectedModule] = useState('project');
  const [actionMode, setActionMode] = useState('create'); // 'create' | 'update' | 'delete'
  const [targetId, setTargetId] = useState('');
  const [existingRecords, setExistingRecords] = useState([]);
  const [schemaInfo, setSchemaInfo] = useState(null);
  const [loadingSchema, setLoadingSchema] = useState(false);

  const [instruction, setInstruction] = useState('');
  const [category, setCategory] = useState('');
  const [desiredStatus, setDesiredStatus] = useState('draft');
  const [selectedImage, setSelectedImage] = useState('');
  const [isMediaOpen, setIsMediaOpen] = useState(false);

  const [generating, setGenerating] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Pending AI Task & Editable Preview
  const [pendingTask, setPendingTask] = useState(null); // { taskId, moduleKey, draft, validationErrors, warnings, model }
  const [persistedRecord, setPersistedRecord] = useState(null);

  useEffect(() => {
    let active = true;
    async function loadSchema() {
      try {
        setLoadingSchema(true);
        const [schemaRes, overviewRes] = await Promise.all([
          api.get(`/ai/schemas/${selectedModule}`),
          api.get('/ai/intelligence/overview', { module: selectedModule }).catch(() => null),
        ]);
        if (active && schemaRes.success) {
          setSchemaInfo(schemaRes.data);
          setCategory('');
        }
        if (active) {
          setExistingRecords(overviewRes?.data?.moduleRecords || []);
          setTargetId('');
        }
      } catch {
        if (active) {
          setSchemaInfo(null);
          setExistingRecords([]);
        }
      } finally {
        if (active) setLoadingSchema(false);
      }
    }
    loadSchema();
    return () => {
      active = false;
    };
  }, [selectedModule]);

  const handleGenerateDraft = async (e) => {
    e.preventDefault();
    if (actionMode !== 'create' && !targetId) {
      addToast('Please select the existing target record first.', 'error');
      return;
    }
    if (actionMode !== 'delete' && !instruction.trim()) {
      addToast('Please describe the content you want Gemini to prepare.', 'error');
      return;
    }

    try {
      setGenerating(true);
      setPersistedRecord(null);
      const res = await api.post('/ai/generator/draft', {
        moduleKey: selectedModule,
        actionMode: actionMode === 'delete' ? 'delete' : 'upsert',
        targetId: actionMode === 'create' ? null : targetId,
        instruction,
        imageUrl: selectedImage,
        category,
        desiredStatus,
      });

      if (res.success && res.data) {
        setPendingTask(res.data);
        addToast(
          actionMode === 'delete'
            ? 'Delete proposal staged — explicit confirmation required.'
            : 'Draft generated! Review and edit fields below before approving.',
          'success'
        );
      }
    } catch (err) {
      addToast(err.message || 'Draft generation failed', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const updateDraftField = (field, value) => {
    setPendingTask((prev) => ({
      ...prev,
      draft: {
        ...prev.draft,
        [field]: value,
      },
    }));
  };

  const handleApproveAndSave = async () => {
    if (!pendingTask?.taskId) return;
    try {
      setSubmitting(true);
      const isDeleteTask =
        pendingTask.actionType === 'delete' || pendingTask.draft?._action === 'delete';
      const res = await api.post(`/ai/tasks/${pendingTask.taskId}/approve`, {
        editedPayload: isDeleteTask ? null : pendingTask.draft,
      });
      if (res.success) {
        setPersistedRecord(res.data);
        setPendingTask(null);
        addToast(res.data.message || 'Approved and saved to CRM!', 'success');
      }
    } catch (err) {
      addToast(err.message || 'Approval validation failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReject = async () => {
    if (!pendingTask?.taskId) {
      setPendingTask(null);
      return;
    }
    try {
      setSubmitting(true);
      await api.post(`/ai/tasks/${pendingTask.taskId}/reject`, {
        reason: 'Discarded by administrator in Content Generator.',
      });
      setPendingTask(null);
      addToast('Draft rejected — zero changes saved to database.', 'info');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const bodyFieldKey =
    selectedModule === 'blog'
      ? 'body'
      : selectedModule === 'service'
      ? 'content'
      : selectedModule === 'project' || selectedModule === 'product'
      ? 'fullDescription'
      : selectedModule === 'career'
      ? 'description'
      : null;

  const titleFieldKey =
    selectedModule === 'faq'
      ? 'question'
      : selectedModule === 'team' || selectedModule === 'partner'
      ? 'name'
      : selectedModule === 'testimonial'
      ? 'clientName'
      : 'title';

  const summaryFieldKey =
    selectedModule === 'faq'
      ? 'answer'
      : selectedModule === 'popup'
      ? 'content'
      : selectedModule === 'testimonial'
      ? 'quote'
      : selectedModule === 'team'
      ? 'bio'
      : selectedModule === 'gallery'
      ? 'description'
      : selectedModule === 'partner'
      ? 'altText'
      : selectedModule === 'blog' || selectedModule === 'page'
      ? 'excerpt'
      : selectedModule !== 'slider'
      ? 'shortDescription'
      : null;

  return (
    <div className="form-page-grid" style={{ display: 'grid', gridTemplateColumns: '230px minmax(0, 1fr)', gap: '18px', alignItems: 'start' }}>
      {/* Left: Module Selector */}
      <div className="card" style={{ padding: '14px' }}>
        <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '10px', textTransform: 'uppercase' }}>
          Select Target Module
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          {GENERATOR_MODULES.map((mod) => {
            const Icon = mod.icon;
            const active = selectedModule === mod.key;
            return (
              <button
                key={mod.key}
                type="button"
                onClick={() => {
                  setSelectedModule(mod.key);
                  setPendingTask(null);
                  setPersistedRecord(null);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-sm)',
                  border: active ? '1px solid var(--primary)' : '1px solid transparent',
                  background: active ? 'var(--primary-light)' : 'transparent',
                  color: active ? 'var(--primary)' : 'var(--text-main)',
                  textAlign: 'left',
                  cursor: 'pointer',
                }}
              >
                <Icon size={17} />
                <div>
                  <div style={{ fontSize: '13px', fontWeight: 600 }}>{mod.label}</div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{mod.desc}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: Prompt Builder + Editable Approval Preview */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
        <form className="card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }} onSubmit={handleGenerateDraft}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <div>
              <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Wand2 size={18} color="#7C3AED" /> AI Content Generator — {schemaInfo?.label || selectedModule}
              </h3>
              <p style={{ fontSize: '12.5px', color: 'var(--text-muted)', marginTop: '2px' }}>
                Generates a schema-validated preview first. Database writes occur ONLY after you click Approve.
              </p>
            </div>
            <span className="badge badge-info">
              <ShieldCheck size={12} /> Approval Gate Active
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Operation Mode</label>
              <select
                className="form-control"
                value={actionMode}
                onChange={(e) => {
                  setActionMode(e.target.value);
                  setPendingTask(null);
                }}
              >
                <option value="create">Create New Record</option>
                <option value="update">Update Existing Record</option>
                <option value="delete">Delete Existing Record (Approval-Gated)</option>
              </select>
            </div>

            {actionMode !== 'create' && (
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Target Existing Record *</label>
                <select
                  className="form-control"
                  value={targetId}
                  onChange={(e) => setTargetId(e.target.value)}
                >
                  <option value="">Select {selectedModule} record...</option>
                  {existingRecords.map((rec) => (
                    <option key={rec._id} value={rec._id}>
                      {rec.title || rec.question || rec.name || rec.clientName || rec._id} ({rec.status || 'n/a'})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">
              {actionMode === 'delete'
                ? 'Deletion Reason / Note (Optional)'
                : actionMode === 'update'
                ? 'Describe What to Update *'
                : 'Describe What You Want to Create *'}
            </label>
            <textarea
              rows={3}
              className="form-control"
              placeholder={`e.g. ${actionMode === 'delete' ? 'Reason for removing this entry...' : `Create a ${selectedModule} entry with complete details and SEO metadata...`}`}
              value={instruction}
              onChange={(e) => setInstruction(e.target.value)}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Category (Optional)</label>
              {schemaInfo?.referenceData?.categories?.length > 0 ? (
                <select
                  className="form-control"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  <option value="">Auto-select best category</option>
                  {schemaInfo.referenceData.categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  className="form-control"
                  placeholder="Optional category..."
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                />
              )}
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Target Status After Approval</label>
              <select
                className="form-control"
                value={desiredStatus}
                onChange={(e) => setDesiredStatus(e.target.value)}
              >
                <option value="draft">Draft (Safest)</option>
                {selectedModule === 'project' || selectedModule === 'product' ? (
                  <option value="live">Live</option>
                ) : selectedModule === 'slider' ? (
                  <option value="active">Active</option>
                ) : (
                  <option value="published">Published</option>
                )}
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-secondary" onClick={() => setIsMediaOpen(true)}>
                <ImageIcon size={15} /> {selectedImage ? 'Change Image' : 'Attach Media Asset'}
              </button>
              {selectedImage && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <img
                    src={resolveMediaUrl(selectedImage)}
                    alt="Attached"
                    style={{ width: '48px', height: '36px', objectFit: 'cover', borderRadius: '6px', border: '1px solid var(--border)' }}
                  />
                  <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => setSelectedImage('')}>
                    Remove
                  </button>
                </div>
              )}
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={generating || loadingSchema || !schemaInfo}
              style={{
                background: 'linear-gradient(135deg, #3B66D4 0%, #6D28D9 100%)',
                borderColor: 'transparent',
              }}
            >
              {generating ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />}
              {generating ? 'Preparing Schema Draft...' : 'Generate Draft with Gemini'}
            </button>
          </div>
        </form>

        {/* Verified Success Banner */}
        {persistedRecord && (
          <div
            className="card"
            style={{
              padding: '18px',
              borderColor: 'var(--success)',
              background: 'var(--success-bg)',
              color: 'var(--text-main)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '12px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <CheckCircle2 size={22} color="var(--success)" />
              <div>
                <div style={{ fontWeight: 700, fontSize: '14px' }}>{persistedRecord.message}</div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                  Record ID: <code>{persistedRecord.record?._id}</code> • Status: <strong>{persistedRecord.record?.status}</strong>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Editable Preview & Explicit Approval Box */}
        {pendingTask && (
          <div className="card" style={{ padding: '20px', borderColor: '#6D28D9' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '16px', paddingBottom: '12px', borderBottom: '1px solid var(--border)' }}>
              <div>
                <h4 className="card-title">Editable Preview — Pending Your Approval</h4>
                <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                  Model: {pendingTask.model} • Task ID: <code>{pendingTask.taskId}</code>
                </p>
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  type="button"
                  className="btn btn-outline-danger"
                  onClick={handleReject}
                  disabled={submitting}
                >
                  <X size={15} /> Reject
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleApproveAndSave}
                  disabled={submitting}
                >
                  {submitting ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />}
                  {submitting ? 'Saving...' : 'Approve & Save to CRM'}
                </button>
              </div>
            </div>

            {(pendingTask.validationErrors?.length > 0 || pendingTask.warnings?.length > 0) && (
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-sm)',
                  background: pendingTask.validationErrors?.length > 0 ? 'var(--danger-bg)' : 'var(--warning-bg)',
                  color: pendingTask.validationErrors?.length > 0 ? 'var(--danger)' : 'var(--warning)',
                  fontSize: '12.5px',
                  marginBottom: '14px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <AlertTriangle size={16} />
                <div>
                  {pendingTask.validationErrors?.join(' ')} {pendingTask.warnings?.join(' ')}
                </div>
              </div>
            )}

            {pendingTask.actionType === 'delete' || pendingTask.draft?._action === 'delete' ? (
              <div style={{ padding: '12px', borderRadius: 'var(--radius-sm)', background: 'var(--danger-bg)', color: 'var(--danger)', fontSize: '13px' }}>
                Confirm removal of <strong>{pendingTask.draft?.title || pendingTask.targetRecordId}</strong> (ID: <code>{pendingTask.targetRecordId}</code>). Click <strong>Approve &amp; Save to CRM</strong> above to execute and audit-log deletion, or Reject to abort.
              </div>
            ) : (
            <>
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '14px' }}>
              <div className="form-group">
                <label className="form-label">
                  {titleFieldKey === 'question' ? 'Question *' : titleFieldKey === 'name' ? 'Name *' : titleFieldKey === 'clientName' ? 'Client Name *' : 'Title *'}
                </label>
                <input
                  type="text"
                  className="form-control"
                  value={pendingTask.draft[titleFieldKey] || ''}
                  onChange={(e) => updateDraftField(titleFieldKey, e.target.value)}
                />
              </div>
              {'slug' in pendingTask.draft && (
                <div className="form-group">
                  <label className="form-label">URL Slug *</label>
                  <input
                    type="text"
                    className="form-control"
                    value={pendingTask.draft.slug || ''}
                    onChange={(e) => updateDraftField('slug', e.target.value)}
                  />
                </div>
              )}
              {selectedModule === 'slider' && (
                <div className="form-group">
                  <label className="form-label">Media URL *</label>
                  <input
                    type="text"
                    className="form-control"
                    value={pendingTask.draft.mediaUrl || ''}
                    onChange={(e) => updateDraftField('mediaUrl', e.target.value)}
                  />
                </div>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
              {'category' in pendingTask.draft && (
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <input
                    type="text"
                    className="form-control"
                    value={pendingTask.draft.category || ''}
                    onChange={(e) => updateDraftField('category', e.target.value)}
                  />
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Status</label>
                <input
                  type="text"
                  className="form-control"
                  value={pendingTask.draft.status || 'draft'}
                  onChange={(e) => updateDraftField('status', e.target.value)}
                />
              </div>
            </div>

            {summaryFieldKey && (
              <div className="form-group">
                <label className="form-label">
                  {summaryFieldKey === 'answer'
                    ? 'Answer'
                    : summaryFieldKey === 'quote'
                    ? 'Quote'
                    : summaryFieldKey === 'content'
                    ? 'Popup Body'
                    : summaryFieldKey === 'excerpt'
                    ? 'Excerpt'
                    : summaryFieldKey === 'altText'
                    ? 'Alt Text'
                    : 'Short Description / Summary'}
                </label>
                <textarea
                  rows={3}
                  className="form-control"
                  value={pendingTask.draft[summaryFieldKey] || ''}
                  onChange={(e) => updateDraftField(summaryFieldKey, e.target.value)}
                />
              </div>
            )}

            {bodyFieldKey && (
              <div className="form-group">
                <label className="form-label">Rich Body / Full Description</label>
                <RichTextEditor
                  value={pendingTask.draft[bodyFieldKey] || ''}
                  onChange={(html) => updateDraftField(bodyFieldKey, html)}
                />
              </div>
            )}

            {selectedModule === 'slider' && (
              <div className="form-group">
                <label className="form-label">Subtitle</label>
                <input
                  type="text"
                  className="form-control"
                  value={pendingTask.draft.subtitle || ''}
                  onChange={(e) => updateDraftField('subtitle', e.target.value)}
                />
              </div>
            )}
            </>
            )}
          </div>
        )}
      </div>

      <MediaPickerModal
        isOpen={isMediaOpen}
        onClose={() => setIsMediaOpen(false)}
        onSelect={(url) => {
          setSelectedImage(url);
          setIsMediaOpen(false);
        }}
        currentUrl={selectedImage}
      />
    </div>
  );
}
