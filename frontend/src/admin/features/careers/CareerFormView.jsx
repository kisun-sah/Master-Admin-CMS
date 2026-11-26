import React, { useState, useEffect } from 'react';
import { api } from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { FormPageShell } from '../../components/common/FormPageShell.jsx';
import { RichTextEditor } from '../../components/common/RichTextEditor.jsx';
import { SEOPanel } from '../../components/common/SEOPanel.jsx';
import { mergeAiFormPatch } from '../../components/common/ContextualAiAssistant.jsx';

export function CareerFormView({ editId = null, onNavigate }) {
  const { addToast } = useAuth();
  const isEditing = Boolean(editId);
  const [loading, setLoading] = useState(Boolean(editId));
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    slug: '',
    department: 'Engineering',
    employmentType: 'full-time',
    location: 'Headquarters',
    workMode: 'on-site',
    openings: 1,
    experience: '3+ years',
    education: "Bachelor's Degree",
    salaryRange: '',
    shortDescription: '',
    description: '',
    responsibilities: '',
    requirements: '',
    deadline: '',
    featuredImage: '',
    status: 'published',
    seo: { title: '', metaDescription: '', robots: 'index, follow' },
  });

  useEffect(() => {
    if (!editId) return;
    let active = true;
    setLoading(true);
    api
      .get(`/careers/${editId}`)
      .then((res) => {
        if (active && res.success && res.data) {
          const v = res.data;
          setFormData({
            title: v.title || '',
            slug: v.slug || '',
            department: v.department || 'General',
            employmentType: v.employmentType || 'full-time',
            location: v.location || 'Headquarters',
            workMode: v.workMode || 'on-site',
            openings: v.openings || 1,
            experience: v.experience || '',
            education: v.education || '',
            salaryRange: v.salaryRange || '',
            shortDescription: v.shortDescription || '',
            description: v.description || '',
            responsibilities: Array.isArray(v.responsibilities) ? v.responsibilities.join('\n') : '',
            requirements: Array.isArray(v.requirements) ? v.requirements.join('\n') : '',
            deadline: v.deadline ? v.deadline.slice(0, 10) : '',
            featuredImage: v.featuredImage || '',
            status: v.status || 'published',
            seo: v.seo || { title: '', metaDescription: '', robots: 'index, follow' },
          });
        }
      })
      .catch((err) => addToast(err.message || 'Failed to load job vacancy', 'error'))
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
      addToast('Job title is required.', 'error');
      return;
    }
    try {
      setSaving(true);
      const payload = { ...formData, status: overrideStatus || formData.status };
      if (isEditing) {
        await api.put(`/careers/${editId}`, payload);
        addToast('Job vacancy updated successfully!', 'success');
      } else {
        await api.post('/careers', payload);
        addToast('New job vacancy created successfully!', 'success');
      }
      onNavigate('careers');
    } catch (err) {
      addToast(err.message || 'Failed to save job vacancy', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <FormPageShell
      title={isEditing ? `Edit Job Vacancy: ${formData.title || '...'}` : 'Create Job Vacancy'}
      subtitle="Full-page recruitment listing editor with role requirements, compensation, and SEO metadata."
      backLabel="All Job Vacancies"
      onCancel={() => onNavigate('careers')}
      isEditing={isEditing}
      loading={loading}
      saving={saving}
      status={formData.status}
      statusOptions={[
        { value: 'published', label: 'Published (Live for Applications)' },
        { value: 'draft', label: 'Draft (Internal Only)' },
        { value: 'closed', label: 'Closed' },
      ]}
      onStatusChange={(status) => setFormData((prev) => ({ ...prev, status }))}
      onSaveDraft={() => persist('draft')}
      onPublish={() => persist('published')}
      onSubmit={() => persist()}
      featuredImage={formData.featuredImage}
      onFeaturedImageChange={(featuredImage) => setFormData((prev) => ({ ...prev, featuredImage }))}
      featuredImageLabel="Vacancy Banner Image"
      aiModuleKey="career"
      aiModuleLabel="Job Vacancy"
      aiCurrentFields={formData}
      aiQuickActions={[
        { label: 'Format Job Description', actionType: 'improve_copy', prompt: 'Structure the role overview and responsibilities clearly based on the supplied job details.' },
        { label: 'Generate Short Summary', actionType: 'generate_excerpt', prompt: 'Write a concise, compelling shortDescription summarizing this opening.' },
        { label: 'Generate SEO', actionType: 'generate_seo', prompt: 'Generate SEO title and meta description for this career listing.' },
      ]}
      onApplyAiField={(key, value) => setFormData((prev) => mergeAiFormPatch(prev, { [key]: value }))}
      onApplyAiAll={(patch) => setFormData((prev) => mergeAiFormPatch(prev, patch))}
      aiImageAnalyzeLabel="AI Analyze Banner Image"
      sidebarExtra={
        <>
          <div className="form-group">
            <label className="form-label">Department</label>
            <input
              type="text"
              className="form-control"
              value={formData.department}
              onChange={(e) => setFormData({ ...formData, department: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Work Mode</label>
            <select
              className="form-control"
              value={formData.workMode}
              onChange={(e) => setFormData({ ...formData, workMode: e.target.value })}
            >
              <option value="on-site">On-Site</option>
              <option value="hybrid">Hybrid</option>
              <option value="remote">Remote</option>
            </select>
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Application Deadline</label>
            <input
              type="date"
              className="form-control"
              value={formData.deadline}
              onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
            />
          </div>
        </>
      }
    >
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Role Overview</h2>
        </div>
        <div className="card-body">
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '16px' }}>
            <div className="form-group">
              <label className="form-label">Job Title *</label>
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

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px' }}>
            <div className="form-group">
              <label className="form-label">Employment Type</label>
              <select
                className="form-control"
                value={formData.employmentType}
                onChange={(e) => setFormData({ ...formData, employmentType: e.target.value })}
              >
                <option value="full-time">Full-Time</option>
                <option value="part-time">Part-Time</option>
                <option value="contract">Contract</option>
                <option value="internship">Internship</option>
                <option value="temporary">Temporary</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Location</label>
              <input
                type="text"
                className="form-control"
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Openings</label>
              <input
                type="number"
                min="1"
                className="form-control"
                value={formData.openings}
                onChange={(e) => setFormData({ ...formData, openings: parseInt(e.target.value, 10) || 1 })}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px' }}>
            <div className="form-group">
              <label className="form-label">Experience</label>
              <input
                type="text"
                className="form-control"
                value={formData.experience}
                onChange={(e) => setFormData({ ...formData, experience: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Education</label>
              <input
                type="text"
                className="form-control"
                value={formData.education}
                onChange={(e) => setFormData({ ...formData, education: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Salary Range (Optional)</label>
              <input
                type="text"
                className="form-control"
                value={formData.salaryRange}
                onChange={(e) => setFormData({ ...formData, salaryRange: e.target.value })}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Short Summary Description *</label>
            <textarea
              rows={2}
              className="form-control"
              required
              value={formData.shortDescription}
              onChange={(e) => setFormData({ ...formData, shortDescription: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Full Job Description *</label>
            <RichTextEditor
              value={formData.description}
              onChange={(html) => setFormData((prev) => ({ ...prev, description: html }))}
              placeholder="Write detailed role overview, expectations, and benefits..."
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
              <label className="form-label">Responsibilities (One item per line)</label>
              <textarea
                rows={4}
                className="form-control"
                value={formData.responsibilities}
                onChange={(e) => setFormData({ ...formData, responsibilities: e.target.value })}
              />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Requirements (One item per line)</label>
              <textarea
                rows={4}
                className="form-control"
                value={formData.requirements}
                onChange={(e) => setFormData({ ...formData, requirements: e.target.value })}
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
