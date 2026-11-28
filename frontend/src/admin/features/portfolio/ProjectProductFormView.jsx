import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { api, resolveMediaUrl } from '../../lib/api.js';
import { MediaPickerModal } from '../../components/common/MediaPickerModal.jsx';
import { RichTextEditor } from '../../components/common/RichTextEditor.jsx';
import { ContextualAiAssistant, mergeAiFormPatch } from '../../components/common/ContextualAiAssistant.jsx';
import { AiImageAnalyzeButton } from '../../components/common/AiImageAnalyzeButton.jsx';
import {
  Save,
  Rocket,
  ArrowLeft,
  Plus,
  Trash2,
  Star,
  Image as ImageIcon,
  Link as LinkIcon,
  HelpCircle,
  MessageSquareQuote,
  Cpu,
  Globe,
  Sliders,
  CheckCircle,
  ExternalLink,
  Bold,
  Italic,
  Underline,
  List,
  ListOrdered,
  Layers,
  ChevronDown,
  Sparkles,
} from 'lucide-react';

const PRODUCT_SUBCATEGORIES = [
  'E-commerce Website',
  'SaaS Web Platform',
  'Mobile Application',
  'Corporate Enterprise Portal',
  'REST / GraphQL API Service',
  'Cloud Infrastructure & DevOps',
  'AI / Machine Learning Tool',
  'Custom CRM / ERP System',
  'UI/UX Design Template',
  'Other Digital Solution',
];

const PLATFORM_OPTIONS = ['Web', 'iOS', 'Android', 'Windows', 'macOS', 'Linux', 'Cloud / SaaS'];

export function ProjectProductFormView({
  initialItemType = 'project',
  editingItem = null,
  editId = null,
  onClearEditing,
  onNavigate,
}) {
  const { addToast } = useAuth();
  const [activeTab, setActiveTab] = useState('basic');
  const [categories, setCategories] = useState([]);
  const [technologiesList, setTechnologiesList] = useState([]);
  const [saving, setSaving] = useState(false);
  const [aiPanelOpen, setAiPanelOpen] = useState(false);
  const [loadedEditItem, setLoadedEditItem] = useState(null);
  const activeEditingItem = editingItem || loadedEditItem;

  useEffect(() => {
    if (!editId) {
      setLoadedEditItem(null);
      return;
    }
    if (editingItem && editingItem._id === editId) return;
    let active = true;
    api.get(`/projects-products/${editId}`).then((res) => {
      if (active && res.success && res.data) {
        setLoadedEditItem(res.data);
      }
    }).catch((err) => {
      addToast(err.message || 'Failed to load item details', 'error');
    });
    return () => { active = false; };
  }, [editId, editingItem]);

  // Form State
  const [formData, setFormData] = useState({
    itemType: initialItemType || 'project',
    title: '',
    slug: '',
    category: '',
    subcategory: '',
    shortDescription: '',
    fullDescription: '',
    featuredImage: '',
    status: 'live',
    isFeatured: false,
    order: 0,
    internalVisibility: 'public',
    projectLinks: {
      liveUrl: '',
      githubUrl: '',
      demoUrl: '',
      adminDemoUrl: '',
      documentationUrl: '',
      videoUrl: '',
      clientWebsiteUrl: '',
    },
    gallery: [],
    features: [
      { title: 'Responsive Design', description: 'Fully optimized across desktops, tablets, and mobile devices.', icon: 'Layout', order: 1 },
      { title: 'Performance Optimized', description: 'Blazing fast load times and minimal server latency.', icon: 'Zap', order: 2 },
    ],
    reviews: [],
    faqs: [],
    technicalDetails: {
      techStack: [],
      frontendTech: [],
      backendTech: [],
      database: [],
      frameworks: [],
      thirdPartyIntegrations: [],
      hostingProvider: '',
      domainName: '',
      developmentDuration: '',
      projectStartDate: '',
      completionDate: '',
      clientName: '',
      clientIndustry: '',
      developmentStatus: 'live',
      productType: 'E-commerce Website',
      productVersion: '1.0.0',
      supportedPlatforms: ['Web', 'Cloud / SaaS'],
      pricingModel: 'One-time',
      price: 0,
      currency: 'USD',
      licenseType: 'Commercial',
      productAvailability: 'Available',
      downloadUrl: '',
      purchaseUrl: '',
    },
    seo: {
      metaTitle: '',
      metaDescription: '',
      focusKeywords: [],
      canonicalUrl: '',
      robotsIndex: true,
      robotsFollow: true,
      ogTitle: '',
      ogDescription: '',
      ogImage: '',
    },
  });

  // Media Picker state
  const [mediaPickerConfig, setMediaPickerConfig] = useState({
    isOpen: false,
    target: null, // 'featuredImage' | 'gallery' | 'reviewPhoto' | 'ogImage'
    index: null,
  });

  // Load Categories & Technologies on mount
  useEffect(() => {
    const loadPrerequisites = async () => {
      try {
        const [catRes, techRes] = await Promise.all([
          api.get('/projects-products/categories'),
          api.get('/projects-products/technologies'),
        ]);
        if (catRes.success) {
          setCategories(catRes.data || []);
          if (!formData.category && catRes.data?.length > 0) {
            setFormData((prev) => ({ ...prev, category: catRes.data[0].name }));
          }
        }
        if (techRes.success) {
          setTechnologiesList(techRes.data || []);
        }
      } catch (err) {
        console.error('Error fetching taxonomies', err);
      }
    };
    loadPrerequisites();
  }, []);

  // Sync editing item if provided or loaded via URL :id
  useEffect(() => {
    if (activeEditingItem) {
      setFormData({
        itemType: activeEditingItem.itemType || initialItemType || 'project',
        title: activeEditingItem.title || '',
        slug: activeEditingItem.slug || '',
        category: activeEditingItem.category || '',
        subcategory: activeEditingItem.subcategory || '',
        shortDescription: activeEditingItem.shortDescription || '',
        fullDescription: activeEditingItem.fullDescription || '',
        featuredImage: activeEditingItem.featuredImage || '',
        status: activeEditingItem.status || 'live',
        isFeatured: Boolean(activeEditingItem.isFeatured),
        order: activeEditingItem.order ?? 0,
        internalVisibility: activeEditingItem.internalVisibility || 'public',
        projectLinks: { ...(activeEditingItem.projectLinks || {}) },
        gallery: Array.isArray(activeEditingItem.gallery) ? activeEditingItem.gallery : [],
        features: Array.isArray(activeEditingItem.features) ? activeEditingItem.features : [],
        reviews: Array.isArray(activeEditingItem.reviews) ? activeEditingItem.reviews : [],
        faqs: Array.isArray(activeEditingItem.faqs) ? activeEditingItem.faqs : [],
        technicalDetails: {
          techStack: [],
          supportedPlatforms: ['Web'],
          ...(activeEditingItem.technicalDetails || {}),
        },
        seo: {
          robotsIndex: true,
          robotsFollow: true,
          ...(activeEditingItem.seo || {}),
        },
      });
    }
  }, [activeEditingItem, initialItemType]);

  const generateSlug = (val) => {
    return val
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
  };

  const handleTitleChange = (val) => {
    setFormData((prev) => ({
      ...prev,
      title: val,
      slug: activeEditingItem ? prev.slug : generateSlug(val),
    }));
  };

  const handleSave = async (forceStatus = null) => {
    if (!formData.title.trim()) {
      addToast('Title is required', 'error');
      setActiveTab('basic');
      return;
    }
    if (!formData.category.trim()) {
      addToast('Category is required', 'error');
      setActiveTab('basic');
      return;
    }

    const payload = {
      ...formData,
      status: forceStatus || formData.status,
      slug: formData.slug.trim() || generateSlug(formData.title),
    };

    try {
      setSaving(true);
      if (activeEditingItem?._id) {
        await api.put(`/projects-products/${activeEditingItem._id}`, payload);
        addToast(`${payload.itemType === 'product' ? 'Product' : 'Project'} updated successfully!`, 'success');
      } else {
        await api.post('/projects-products', payload);
        addToast(`${payload.itemType === 'product' ? 'Product' : 'Project'} published successfully!`, 'success');
      }
      if (onClearEditing) onClearEditing();
      if (onNavigate) onNavigate(payload.itemType === 'product' ? 'products' : 'projects');
    } catch (err) {
      addToast(err.message || 'Failed to save showcase item', 'error');
    } finally {
      setSaving(false);
    }
  };

  // Media Picker handlers
  const openMediaPicker = (target, index = null) => {
    setMediaPickerConfig({ isOpen: true, target, index });
  };

  const handleMediaSelected = (url) => {
    const { target, index } = mediaPickerConfig;
    if (target === 'featuredImage') {
      setFormData((prev) => ({ ...prev, featuredImage: url }));
    } else if (target === 'gallery') {
      setFormData((prev) => ({
        ...prev,
        gallery: [
          ...prev.gallery,
          { url, caption: '', altText: '', isPrimary: prev.gallery.length === 0, order: prev.gallery.length + 1 },
        ],
      }));
    } else if (target === 'reviewPhoto' && index !== null) {
      const updated = [...formData.reviews];
      if (updated[index]) updated[index].reviewerPhoto = url;
      setFormData((prev) => ({ ...prev, reviews: updated }));
    } else if (target === 'ogImage') {
      setFormData((prev) => ({ ...prev, seo: { ...prev.seo, ogImage: url } }));
    }
    setMediaPickerConfig({ isOpen: false, target: null, index: null });
  };

  // Gallery Helpers
  const removeGalleryImage = (idx) => {
    setFormData((prev) => ({
      ...prev,
      gallery: prev.gallery.filter((_, i) => i !== idx),
    }));
  };

  const setPrimaryGalleryImage = (idx) => {
    setFormData((prev) => ({
      ...prev,
      gallery: prev.gallery.map((img, i) => ({ ...img, isPrimary: i === idx })),
    }));
  };

  // Features Repeater
  const addFeature = () => {
    setFormData((prev) => ({
      ...prev,
      features: [
        ...prev.features,
        { title: '', description: '', icon: 'Check', order: prev.features.length + 1 },
      ],
    }));
  };

  const updateFeature = (idx, field, val) => {
    const updated = [...formData.features];
    updated[idx] = { ...updated[idx], [field]: val };
    setFormData((prev) => ({ ...prev, features: updated }));
  };

  const removeFeature = (idx) => {
    setFormData((prev) => ({
      ...prev,
      features: prev.features.filter((_, i) => i !== idx),
    }));
  };

  // Reviews Repeater
  const addReview = () => {
    setFormData((prev) => ({
      ...prev,
      reviews: [
        ...prev.reviews,
        {
          reviewerName: '',
          companyName: '',
          reviewerDesignation: '',
          reviewerPhoto: '',
          rating: 5,
          reviewTitle: '',
          reviewDescription: '',
          reviewDate: new Date().toISOString().split('T')[0],
          isFeatured: false,
          order: prev.reviews.length + 1,
        },
      ],
    }));
  };

  const updateReview = (idx, field, val) => {
    const updated = [...formData.reviews];
    updated[idx] = { ...updated[idx], [field]: val };
    setFormData((prev) => ({ ...prev, reviews: updated }));
  };

  const removeReview = (idx) => {
    setFormData((prev) => ({
      ...prev,
      reviews: prev.reviews.filter((_, i) => i !== idx),
    }));
  };

  // FAQs Repeater
  const addFaq = () => {
    setFormData((prev) => ({
      ...prev,
      faqs: [
        ...prev.faqs,
        { question: '', answer: '', isActive: true, order: prev.faqs.length + 1 },
      ],
    }));
  };

  const updateFaq = (idx, field, val) => {
    const updated = [...formData.faqs];
    updated[idx] = { ...updated[idx], [field]: val };
    setFormData((prev) => ({ ...prev, faqs: updated }));
  };

  const removeFaq = (idx) => {
    setFormData((prev) => ({
      ...prev,
      faqs: prev.faqs.filter((_, i) => i !== idx),
    }));
  };

  // Tech Stack toggle
  const toggleTechStack = (techName) => {
    setFormData((prev) => {
      const current = prev.technicalDetails?.techStack || [];
      const updated = current.includes(techName)
        ? current.filter((t) => t !== techName)
        : [...current, techName];
      return {
        ...prev,
        technicalDetails: { ...prev.technicalDetails, techStack: updated },
      };
    });
  };

  // Supported platforms toggle
  const togglePlatform = (plat) => {
    setFormData((prev) => {
      const current = prev.technicalDetails?.supportedPlatforms || [];
      const updated = current.includes(plat)
        ? current.filter((p) => p !== plat)
        : [...current, plat];
      return {
        ...prev,
        technicalDetails: { ...prev.technicalDetails, supportedPlatforms: updated },
      };
    });
  };

  // Text formatting insertion helper for fullDescription
  const insertFormatting = (tag) => {
    const textarea = document.getElementById('fullDescriptionTextarea');
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = textarea.value.substring(start, end);

    let replacement = '';
    switch (tag) {
      case 'b':
        replacement = `<strong>${selected || 'bold text'}</strong>`;
        break;
      case 'i':
        replacement = `<em>${selected || 'italic text'}</em>`;
        break;
      case 'u':
        replacement = `<u>${selected || 'underlined text'}</u>`;
        break;
      case 'link':
        replacement = `<a href="https://example.com">${selected || 'link text'}</a>`;
        break;
      case 'ul':
        replacement = `\n<ul>\n  <li>${selected || 'List item'}</li>\n</ul>\n`;
        break;
      case 'ol':
        replacement = `\n<ol>\n  <li>${selected || 'Ordered item'}</li>\n</ol>\n`;
        break;
      case 'p':
        replacement = `\n<p>${selected || 'Paragraph content'}</p>\n`;
        break;
      default:
        replacement = selected;
    }

    const newVal = textarea.value.substring(0, start) + replacement + textarea.value.substring(end);
    setFormData((prev) => ({ ...prev, fullDescription: newVal }));
  };

  const isProduct = formData.itemType === 'product';

  const statusColorMap = {
    live: '#10B981',
    published: '#10B981',
    completed: '#3B82F6',
    'in-development': '#F59E0B',
    draft: '#6B7280',
    archived: '#EF4444',
  };

  return (
    <div>
      {/* Top Header Card Matching Design Reference */}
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
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
            {onNavigate && (
              <button
                className="btn btn-secondary"
                style={{ padding: '4px 10px', fontSize: '12px' }}
                onClick={() => {
                  if (onClearEditing) onClearEditing();
                  onNavigate('projects-products');
                }}
              >
                <ArrowLeft size={14} /> Back to All Showcase
              </button>
            )}
            <span
              style={{
                fontSize: '11px',
                fontWeight: 700,
                textTransform: 'uppercase',
                padding: '2px 8px',
                borderRadius: '4px',
                backgroundColor: isProduct ? 'rgba(59, 102, 212, 0.1)' : 'rgba(16, 185, 129, 0.1)',
                color: isProduct ? 'var(--primary)' : '#10B981',
              }}
            >
              {isProduct ? 'Digital Product' : 'Client Project'}
            </span>
          </div>

          <h1 style={{ fontSize: '22px', fontWeight: 700, color: 'var(--text-main)' }}>
            {editingItem ? `Edit ${isProduct ? 'Product' : 'Project'}: ${formData.title || 'Untitled'}` : `Add New ${isProduct ? 'Product' : 'Project'}`}
          </h1>
          <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '2px' }}>
            Manage {isProduct ? 'product' : 'project'} information, media, features, reviews, FAQs and technical details.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`btn ${aiPanelOpen ? 'btn-primary' : 'btn-secondary'}`}
            style={
              aiPanelOpen
                ? { display: 'flex', alignItems: 'center', gap: '6px' }
                : { display: 'flex', alignItems: 'center', gap: '6px', borderColor: 'rgba(124, 58, 237, 0.35)', color: '#7C3AED' }
            }
            onClick={() => setAiPanelOpen((prev) => !prev)}
          >
            <Sparkles size={16} /> AI Assistant
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
            onClick={() => handleSave('draft')}
            disabled={saving}
          >
            <Save size={16} /> Save Draft
          </button>
          <button
            type="button"
            className="btn btn-primary"
            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
            onClick={() => handleSave('live')}
            disabled={saving}
          >
            <Rocket size={16} /> {saving ? 'Saving...' : editingItem ? 'Update Showcase' : `Publish ${isProduct ? 'Product' : 'Project'}`}
          </button>
        </div>
      </div>

      {/* Main Tabbed Form Container + Optional Contextual AI Sidebar */}
      <div
        className="form-page-grid"
        style={{
          display: 'grid',
          gridTemplateColumns: aiPanelOpen ? 'minmax(0, 1fr) 360px' : 'minmax(0, 1fr)',
          gap: '20px',
          alignItems: 'start',
        }}
      >
        <div className="card">
        {/* Tab Navigation Header */}
        <div className="tabs-header" style={{ padding: '0 20px', marginBottom: 0, overflowX: 'auto' }}>
          <button
            className={`tab-btn ${activeTab === 'basic' ? 'active' : ''}`}
            onClick={() => setActiveTab('basic')}
          >
            Basic Information
          </button>
          <button
            className={`tab-btn ${activeTab === 'links' ? 'active' : ''}`}
            onClick={() => setActiveTab('links')}
          >
            Project Links
          </button>
          <button
            className={`tab-btn ${activeTab === 'gallery' ? 'active' : ''}`}
            onClick={() => setActiveTab('gallery')}
          >
            Media Gallery {formData.gallery.length > 0 && `(${formData.gallery.length})`}
          </button>
          <button
            className={`tab-btn ${activeTab === 'features' ? 'active' : ''}`}
            onClick={() => setActiveTab('features')}
          >
            Features {formData.features.length > 0 && `(${formData.features.length})`}
          </button>
          <button
            className={`tab-btn ${activeTab === 'reviews' ? 'active' : ''}`}
            onClick={() => setActiveTab('reviews')}
          >
            Reviews {formData.reviews.length > 0 && `(${formData.reviews.length})`}
          </button>
          <button
            className={`tab-btn ${activeTab === 'faqs' ? 'active' : ''}`}
            onClick={() => setActiveTab('faqs')}
          >
            FAQs {formData.faqs.length > 0 && `(${formData.faqs.length})`}
          </button>
          <button
            className={`tab-btn ${activeTab === 'technical' ? 'active' : ''}`}
            onClick={() => setActiveTab('technical')}
          >
            Technical Details
          </button>
          <button
            className={`tab-btn ${activeTab === 'seo' ? 'active' : ''}`}
            onClick={() => setActiveTab('seo')}
          >
            SEO & Metadata
          </button>
          <button
            className={`tab-btn ${activeTab === 'publishing' ? 'active' : ''}`}
            onClick={() => setActiveTab('publishing')}
          >
            Publishing Settings
          </button>
        </div>

        {/* Tab Body Content */}
        <div style={{ padding: '24px' }}>
          {/* TAB 1: BASIC INFORMATION */}
          {activeTab === 'basic' && (
            <div>
              {/* Type Switcher */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '12px 16px',
                  backgroundColor: 'var(--bg-subtle, #F8FAFC)',
                  borderRadius: 'var(--radius-sm, 6px)',
                  marginBottom: '20px',
                  border: '1px solid var(--border)',
                }}
              >
                <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-main)' }}>
                  Entry Type:
                </span>
                <button
                  type="button"
                  className={`btn ${formData.itemType === 'project' ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ padding: '4px 12px', fontSize: '12px' }}
                  onClick={() => setFormData({ ...formData, itemType: 'project' })}
                >
                  Client Project
                </button>
                <button
                  type="button"
                  className={`btn ${formData.itemType === 'product' ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ padding: '4px 12px', fontSize: '12px' }}
                  onClick={() => setFormData({ ...formData, itemType: 'product' })}
                >
                  Digital Product / Software
                </button>
              </div>

              {/* Top 3-Column Inputs matching screenshot */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px', marginBottom: '20px' }}>
                <div className="form-group">
                  <label className="form-label">{isProduct ? 'Product Title' : 'Project Title'} *</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder={isProduct ? 'e.g. MERN E-commerce Platform' : 'e.g. Fintech Mobile App Revamp'}
                    value={formData.title}
                    onChange={(e) => handleTitleChange(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">{isProduct ? 'Product Category' : 'Project Category'} *</label>
                  <select
                    className="form-control"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  >
                    <option value="">Select Category</option>
                    {categories.map((c) => (
                      <option key={c._id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                    {categories.length === 0 && (
                      <>
                        <option value="Website Development">Website Development</option>
                        <option value="Mobile Applications">Mobile Applications</option>
                        <option value="SaaS Platforms">SaaS Platforms</option>
                        <option value="Cloud Solutions">Cloud Solutions</option>
                      </>
                    )}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">{isProduct ? 'Product Type' : 'Subcategory / Discipline'} *</label>
                  <select
                    className="form-control"
                    value={formData.subcategory}
                    onChange={(e) => setFormData({ ...formData, subcategory: e.target.value })}
                  >
                    <option value="">Select Type</option>
                    {PRODUCT_SUBCATEGORIES.map((sub) => (
                      <option key={sub} value={sub}>
                        {sub}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Second Row: Slug, Status, Featured Toggle */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px', marginBottom: '24px', alignItems: 'center' }}>
                <div className="form-group">
                  <label className="form-label">URL Slug *</label>
                  <input
                    type="text"
                    className="form-control"
                    value={formData.slug}
                    onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                    placeholder="mern-ecommerce-platform"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Project Status *</label>
                  <div style={{ position: 'relative' }}>
                    <span
                      style={{
                        position: 'absolute',
                        left: '12px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        width: '8px',
                        height: '8px',
                        borderRadius: '50%',
                        backgroundColor: statusColorMap[formData.status] || '#10B981',
                      }}
                    />
                    <select
                      className="form-control"
                      style={{ paddingLeft: '28px' }}
                      value={formData.status}
                      onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    >
                      <option value="live">Live</option>
                      <option value="completed">Completed</option>
                      <option value="in-development">In Development</option>
                      <option value="draft">Draft</option>
                      <option value="published">Published</option>
                      <option value="archived">Archived</option>
                    </select>
                  </div>
                </div>

                <div className="form-group" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                  <label className="form-label">{isProduct ? 'Featured Product' : 'Featured Project'}</label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', marginTop: '4px' }}>
                    <input
                      type="checkbox"
                      checked={formData.isFeatured}
                      onChange={(e) => setFormData({ ...formData, isFeatured: e.target.checked })}
                      style={{ width: '18px', height: '18px', cursor: 'pointer', accentColor: 'var(--primary)' }}
                    />
                    <span style={{ fontSize: '13px', color: 'var(--text-main)', fontWeight: 500 }}>
                      Highlight on Homepage Showcase
                    </span>
                  </label>
                </div>
              </div>

              {/* Split Row: Left Descriptions vs Right Featured Image */}
              <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.4fr) minmax(0, 1fr)', gap: '24px' }}>
                <div>
                  <div className="form-group" style={{ marginBottom: '20px' }}>
                    <label className="form-label">Short Description *</label>
                    <textarea
                      className="form-control"
                      rows={3}
                      placeholder="A scalable, modern solution built for growing businesses..."
                      value={formData.shortDescription}
                      onChange={(e) => setFormData({ ...formData, shortDescription: e.target.value })}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Full Description *</label>
                    <RichTextEditor
                      value={formData.fullDescription}
                      onChange={(html) => setFormData((prev) => ({ ...prev, fullDescription: html }))}
                      placeholder="Provide comprehensive details regarding the problem, architecture, technologies, delivery milestones, and results..."
                      enableAiAssistant={true}
                      articleContext={{
                        title: formData.title,
                        excerpt: formData.shortDescription,
                        featuredImage: formData.featuredImage,
                      }}
                    />
                  </div>
                </div>

                {/* Right: Featured Image Box */}
                <div>
                  <label className="form-label">Featured Image</label>
                  <div
                    style={{
                      border: '1px dashed var(--border)',
                      borderRadius: 'var(--radius, 8px)',
                      padding: '16px',
                      backgroundColor: 'var(--bg-subtle, #FAFAFA)',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      minHeight: '260px',
                      position: 'relative',
                    }}
                  >
                    {formData.featuredImage ? (
                      <div style={{ width: '100%', textAlign: 'center' }}>
                        <img
                          src={resolveMediaUrl(formData.featuredImage)}
                          alt="Featured Preview"
                          style={{
                            maxWidth: '100%',
                            maxHeight: '200px',
                            objectFit: 'contain',
                            borderRadius: '6px',
                            boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
                          }}
                        />
                        <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', marginTop: '12px' }}>
                          <button
                            type="button"
                            className="btn btn-secondary"
                            style={{ fontSize: '12px', padding: '6px 12px' }}
                            onClick={() => openMediaPicker('featuredImage')}
                          >
                            <ImageIcon size={14} /> Change Image
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger"
                            style={{ fontSize: '12px', padding: '6px 12px' }}
                            onClick={() => setFormData({ ...formData, featuredImage: '' })}
                          >
                            <Trash2 size={14} /> Remove
                          </button>
                        </div>
                        <div style={{ marginTop: '10px' }}>
                          <AiImageAnalyzeButton
                            moduleKey={isProduct ? 'product' : 'project'}
                            imageUrl={formData.featuredImage}
                            currentFields={{
                              title: formData.title,
                              category: formData.category,
                              subcategory: formData.subcategory,
                              shortDescription: formData.shortDescription,
                            }}
                            onApplySuggestions={(patch) =>
                              setFormData((prev) => mergeAiFormPatch(prev, patch, { seoMode: 'portfolio' }))
                            }
                            label={isProduct ? 'AI Analyze Product Image' : 'AI Analyze Project Image'}
                          />
                        </div>
                      </div>
                    ) : (
                      <div style={{ textAlign: 'center' }}>
                        <div
                          style={{
                            width: '48px',
                            height: '48px',
                            borderRadius: '50%',
                            backgroundColor: 'var(--primary-subtle, #EEF2FF)',
                            color: 'var(--primary)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            margin: '0 auto 12px',
                          }}
                        >
                          <ImageIcon size={24} />
                        </div>
                        <p style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-main)', marginBottom: '4px' }}>
                          No Featured Image Selected
                        </p>
                        <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '16px' }}>
                          Select a high-resolution hero screenshot or product mock
                        </p>
                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={() => openMediaPicker('featuredImage')}
                        >
                          <ImageIcon size={16} /> Browse Media
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: PROJECT LINKS */}
          {activeTab === 'links' && (
            <div>
              <h2 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '6px', color: 'var(--text-main)' }}>
                Direct URLs & Repositories
              </h2>
              <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '20px' }}>
                Provide production web links, source code repositories, and interactive sandboxes.
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px' }}>
                <div className="form-group">
                  <label className="form-label">Live Website URL</label>
                  <input
                    type="url"
                    className="form-control"
                    placeholder="https://example.com"
                    value={formData.projectLinks.liveUrl}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        projectLinks: { ...formData.projectLinks, liveUrl: e.target.value },
                      })
                    }
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">GitHub Repository URL</label>
                  <input
                    type="url"
                    className="form-control"
                    placeholder="https://github.com/organization/repo"
                    value={formData.projectLinks.githubUrl}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        projectLinks: { ...formData.projectLinks, githubUrl: e.target.value },
                      })
                    }
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Demo / Sandbox URL</label>
                  <input
                    type="url"
                    className="form-control"
                    placeholder="https://demo.example.com"
                    value={formData.projectLinks.demoUrl}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        projectLinks: { ...formData.projectLinks, demoUrl: e.target.value },
                      })
                    }
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Admin Demo URL</label>
                  <input
                    type="url"
                    className="form-control"
                    placeholder="https://demo.example.com/admin"
                    value={formData.projectLinks.adminDemoUrl}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        projectLinks: { ...formData.projectLinks, adminDemoUrl: e.target.value },
                      })
                    }
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Documentation URL</label>
                  <input
                    type="url"
                    className="form-control"
                    placeholder="https://docs.example.com"
                    value={formData.projectLinks.documentationUrl}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        projectLinks: { ...formData.projectLinks, documentationUrl: e.target.value },
                      })
                    }
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Video Demonstration URL</label>
                  <input
                    type="url"
                    className="form-control"
                    placeholder="https://youtube.com/watch?v=..."
                    value={formData.projectLinks.videoUrl}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        projectLinks: { ...formData.projectLinks, videoUrl: e.target.value },
                      })
                    }
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Client Company Website URL</label>
                  <input
                    type="url"
                    className="form-control"
                    placeholder="https://client-company.com"
                    value={formData.projectLinks.clientWebsiteUrl}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        projectLinks: { ...formData.projectLinks, clientWebsiteUrl: e.target.value },
                      })
                    }
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: MEDIA GALLERY */}
          {activeTab === 'gallery' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <div>
                  <h2 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-main)' }}>
                    Visual Media Gallery
                  </h2>
                  <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                    Add multiple screenshots, design flows, UI views, and product showcases.
                  </p>
                </div>

                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => openMediaPicker('gallery')}
                >
                  <Plus size={16} /> Add Image from Library
                </button>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
                  gap: '16px',
                }}
              >
                {formData.gallery.map((img, idx) => (
                  <div
                    key={idx}
                    style={{
                      border: '1px solid var(--border)',
                      borderRadius: 'var(--radius, 8px)',
                      overflow: 'hidden',
                      backgroundColor: 'var(--surface)',
                      position: 'relative',
                    }}
                  >
                    <div style={{ position: 'relative', height: '140px', backgroundColor: 'var(--bg-canvas)' }}>
                      <img
                        src={resolveMediaUrl(img.url)}
                        alt={img.caption || `Gallery ${idx}`}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                      <button
                        type="button"
                        onClick={() => removeGalleryImage(idx)}
                        style={{
                          position: 'absolute',
                          top: '6px',
                          right: '6px',
                          width: '24px',
                          height: '24px',
                          borderRadius: '50%',
                          backgroundColor: 'rgba(239, 68, 68, 0.9)',
                          color: '#FFF',
                          border: 'none',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                        }}
                        title="Remove Image"
                      >
                        <Trash2 size={12} />
                      </button>

                      {img.isPrimary && (
                        <span
                          style={{
                            position: 'absolute',
                            bottom: '6px',
                            left: '6px',
                            fontSize: '11px',
                            fontWeight: 600,
                            padding: '2px 6px',
                            borderRadius: '4px',
                            backgroundColor: 'var(--primary)',
                            color: '#FFF',
                          }}
                        >
                          Primary
                        </span>
                      )}
                    </div>

                    <div style={{ padding: '10px' }}>
                      <input
                        type="text"
                        className="form-control"
                        style={{ fontSize: '12px', padding: '4px 8px', marginBottom: '8px' }}
                        placeholder="Caption / Description..."
                        value={img.caption || ''}
                        onChange={(e) => {
                          const updated = [...formData.gallery];
                          updated[idx].caption = e.target.value;
                          setFormData({ ...formData, gallery: updated });
                        }}
                      />
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          style={{ fontSize: '11px', padding: '3px 8px' }}
                          onClick={() => setPrimaryGalleryImage(idx)}
                          disabled={img.isPrimary}
                        >
                          <Star size={12} /> {img.isPrimary ? 'Primary Set' : 'Set as Primary'}
                        </button>
                        <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>#{idx + 1}</span>
                      </div>
                    </div>
                  </div>
                ))}

                {/* Add Card Tile */}
                <div
                  onClick={() => openMediaPicker('gallery')}
                  style={{
                    border: '2px dashed var(--border)',
                    borderRadius: 'var(--radius, 8px)',
                    height: '200px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    backgroundColor: 'var(--bg-subtle, #FAFAFA)',
                    transition: 'all 0.2s',
                  }}
                >
                  <Plus size={24} style={{ color: 'var(--primary)', marginBottom: '8px' }} />
                  <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--primary)' }}>
                    Add Images
                  </span>
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
                    Upload or choose from Media Library
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: FEATURES REPEATER */}
          {activeTab === 'features' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <div>
                  <h2 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-main)' }}>
                    Key Features & Capabilities
                  </h2>
                  <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                    Highlight core technical and business capabilities delivered by this product or project.
                  </p>
                </div>

                <button type="button" className="btn btn-primary" onClick={addFeature}>
                  <Plus size={16} /> Add Feature
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {formData.features.map((feat, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      padding: '12px 16px',
                      border: '1px solid var(--border)',
                      borderRadius: 'var(--radius-sm, 6px)',
                      backgroundColor: 'var(--surface)',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '12px',
                        fontWeight: 700,
                        color: 'var(--text-subtle)',
                        width: '24px',
                      }}
                    >
                      :: {idx + 1}
                    </span>

                    <div style={{ flex: '1 1 240px' }}>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Feature Title (e.g. Real-Time Analytics)"
                        value={feat.title}
                        onChange={(e) => updateFeature(idx, 'title', e.target.value)}
                        required
                      />
                    </div>

                    <div style={{ flex: '2 1 360px' }}>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Feature Description (e.g. Sub-second dashboards powered by ClickHouse)"
                        value={feat.description}
                        onChange={(e) => updateFeature(idx, 'description', e.target.value)}
                      />
                    </div>

                    <button
                      type="button"
                      className="btn-icon text-danger"
                      onClick={() => removeFeature(idx)}
                      title="Delete Feature"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}

                {formData.features.length === 0 && (
                  <div style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
                    No features configured. Click "Add Feature" above to specify key capabilities.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 5: REVIEWS & TESTIMONIALS */}
          {activeTab === 'reviews' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <div>
                  <h2 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-main)' }}>
                    Client Reviews & Testimonials
                  </h2>
                  <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                    Manage client feedback, ratings, and quotes attributed to this solution.
                  </p>
                </div>

                <button type="button" className="btn btn-primary" onClick={addReview}>
                  <Plus size={16} /> Add Client Review
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {formData.reviews.map((rev, idx) => (
                  <div
                    key={idx}
                    style={{
                      border: '1px solid var(--border)',
                      borderRadius: 'var(--radius-sm, 6px)',
                      padding: '16px',
                      backgroundColor: 'var(--surface)',
                    }}
                  >
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px', marginBottom: '12px' }}>
                      <div className="form-group">
                        <label className="form-label">Reviewer Name *</label>
                        <input
                          type="text"
                          className="form-control"
                          placeholder="e.g. Sarah Jenkins"
                          value={rev.reviewerName}
                          onChange={(e) => updateReview(idx, 'reviewerName', e.target.value)}
                          required
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label">Company Name</label>
                        <input
                          type="text"
                          className="form-control"
                          placeholder="e.g. Acme Corp"
                          value={rev.companyName}
                          onChange={(e) => updateReview(idx, 'companyName', e.target.value)}
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label">Designation / Role</label>
                        <input
                          type="text"
                          className="form-control"
                          placeholder="e.g. Chief Technology Officer"
                          value={rev.reviewerDesignation}
                          onChange={(e) => updateReview(idx, 'reviewerDesignation', e.target.value)}
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label">Star Rating (1-5)</label>
                        <select
                          className="form-control"
                          value={rev.rating}
                          onChange={(e) => updateReview(idx, 'rating', Number(e.target.value) || 5)}
                        >
                          <option value={5}>★★★★★ (5 Stars)</option>
                          <option value={4}>★★★★☆ (4 Stars)</option>
                          <option value={3}>★★★☆☆ (3 Stars)</option>
                          <option value={2}>★★☆☆☆ (2 Stars)</option>
                          <option value={1}>★☆☆☆☆ (1 Star)</option>
                        </select>
                      </div>
                    </div>

                    <div className="form-group" style={{ marginBottom: '12px' }}>
                      <label className="form-label">Review Testimonial Text</label>
                      <textarea
                        className="form-control"
                        rows={2}
                        placeholder="The team delivered exceptional results ahead of schedule..."
                        value={rev.reviewDescription}
                        onChange={(e) => updateReview(idx, 'reviewDescription', e.target.value)}
                      />
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={rev.isFeatured}
                          onChange={(e) => updateReview(idx, 'isFeatured', e.target.checked)}
                          style={{ accentColor: 'var(--primary)' }}
                        />
                        Highlight as Featured Testimonial
                      </label>

                      <button
                        type="button"
                        className="btn btn-danger"
                        style={{ fontSize: '12px', padding: '4px 10px' }}
                        onClick={() => removeReview(idx)}
                      >
                        <Trash2 size={14} /> Remove Review
                      </button>
                    </div>
                  </div>
                ))}

                {formData.reviews.length === 0 && (
                  <div style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
                    No reviews added yet. Click "Add Client Review" to showcase client testimonials.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 6: FAQS */}
          {activeTab === 'faqs' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <div>
                  <h2 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-main)' }}>
                    Frequently Asked Questions
                  </h2>
                  <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                    Address common client or buyer inquiries regarding licensing, deployment, and customization.
                  </p>
                </div>

                <button type="button" className="btn btn-primary" onClick={addFaq}>
                  <Plus size={16} /> Add FAQ
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {formData.faqs.map((faq, idx) => (
                  <div
                    key={idx}
                    style={{
                      border: '1px solid var(--border)',
                      borderRadius: 'var(--radius-sm, 6px)',
                      padding: '16px',
                      backgroundColor: 'var(--surface)',
                    }}
                  >
                    <div className="form-group" style={{ marginBottom: '12px' }}>
                      <label className="form-label">Question #{idx + 1} *</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="e.g. Can this system integrate with existing SAP ERP?"
                        value={faq.question}
                        onChange={(e) => updateFaq(idx, 'question', e.target.value)}
                        required
                      />
                    </div>

                    <div className="form-group" style={{ marginBottom: '12px' }}>
                      <label className="form-label">Answer *</label>
                      <textarea
                        className="form-control"
                        rows={2}
                        placeholder="Yes, our architecture exposes clean RESTful webhooks..."
                        value={faq.answer}
                        onChange={(e) => updateFaq(idx, 'answer', e.target.value)}
                        required
                      />
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={faq.isActive}
                          onChange={(e) => updateFaq(idx, 'isActive', e.target.checked)}
                          style={{ accentColor: 'var(--primary)' }}
                        />
                        Active / Visible
                      </label>

                      <button
                        type="button"
                        className="btn btn-danger"
                        style={{ fontSize: '12px', padding: '4px 10px' }}
                        onClick={() => removeFaq(idx)}
                      >
                        <Trash2 size={14} /> Remove FAQ
                      </button>
                    </div>
                  </div>
                ))}

                {formData.faqs.length === 0 && (
                  <div style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
                    No FAQs added yet. Click "Add FAQ" to address common customer questions.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 7: TECHNICAL DETAILS */}
          {activeTab === 'technical' && (
            <div>
              <h2 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '6px', color: 'var(--text-main)' }}>
                {isProduct ? 'Product Specifications & Pricing' : 'Project Architecture & Tech Stack'}
              </h2>
              <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '20px' }}>
                Configure {isProduct ? 'versions, platform availability, licensing, and pricing' : 'technologies used, delivery dates, and client information'}.
              </p>

              {/* Technologies Picker Pills */}
              <div className="form-group" style={{ marginBottom: '24px' }}>
                <label className="form-label">Linked Technologies</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '6px' }}>
                  {technologiesList.map((t) => {
                    const isSelected = formData.technicalDetails.techStack?.includes(t.name);
                    return (
                      <button
                        key={t._id}
                        type="button"
                        onClick={() => toggleTechStack(t.name)}
                        style={{
                          padding: '4px 10px',
                          borderRadius: '16px',
                          fontSize: '12px',
                          fontWeight: 500,
                          cursor: 'pointer',
                          border: isSelected ? '1px solid var(--primary)' : '1px solid var(--border)',
                          backgroundColor: isSelected ? 'var(--primary)' : 'var(--bg-subtle, #F8FAFC)',
                          color: isSelected ? '#FFF' : 'var(--text-main)',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                        }}
                      >
                        <Cpu size={12} /> {t.name}
                      </button>
                    );
                  })}
                  {technologiesList.length === 0 && (
                    <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                      No technologies loaded. You can add them under Content Engine &gt; Technologies.
                    </span>
                  )}
                </div>
              </div>

              {/* Conditional Fields: Project vs Product */}
              {!isProduct ? (
                /* PROJECT SPECIFIC FIELDS */
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>
                  <div className="form-group">
                    <label className="form-label">Client Name</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. Apex Enterprise"
                      value={formData.technicalDetails.clientName || ''}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          technicalDetails: { ...formData.technicalDetails, clientName: e.target.value },
                        })
                      }
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Client Industry</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. Healthcare, Fintech, Logistics"
                      value={formData.technicalDetails.clientIndustry || ''}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          technicalDetails: { ...formData.technicalDetails, clientIndustry: e.target.value },
                        })
                      }
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Development Duration</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. 4 Months (Agile Sprints)"
                      value={formData.technicalDetails.developmentDuration || ''}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          technicalDetails: { ...formData.technicalDetails, developmentDuration: e.target.value },
                        })
                      }
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Hosting Provider</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. AWS, Render, Vercel"
                      value={formData.technicalDetails.hostingProvider || ''}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          technicalDetails: { ...formData.technicalDetails, hostingProvider: e.target.value },
                        })
                      }
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Custom Domain</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. app.apexsolutions.io"
                      value={formData.technicalDetails.domainName || ''}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          technicalDetails: { ...formData.technicalDetails, domainName: e.target.value },
                        })
                      }
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Development Lifecycle Status</label>
                    <select
                      className="form-control"
                      value={formData.technicalDetails.developmentStatus || 'live'}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          technicalDetails: { ...formData.technicalDetails, developmentStatus: e.target.value },
                        })
                      }
                    >
                      <option value="planning">Planning Phase</option>
                      <option value="in-development">In Active Development</option>
                      <option value="testing">QA / Beta Testing</option>
                      <option value="completed">Completed & Handed Off</option>
                      <option value="live">Live in Production</option>
                      <option value="maintenance">Long-Term Maintenance</option>
                    </select>
                  </div>
                </div>
              ) : (
                /* PRODUCT SPECIFIC FIELDS */
                <div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px', marginBottom: '20px' }}>
                    <div className="form-group">
                      <label className="form-label">Product Version</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="v1.0.0"
                        value={formData.technicalDetails.productVersion || '1.0.0'}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            technicalDetails: { ...formData.technicalDetails, productVersion: e.target.value },
                          })
                        }
                      />
                    </div>

                    <div className="form-group">
                      <label className="form-label">Pricing Model</label>
                      <select
                        className="form-control"
                        value={formData.technicalDetails.pricingModel || 'One-time'}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            technicalDetails: { ...formData.technicalDetails, pricingModel: e.target.value },
                          })
                        }
                      >
                        <option value="One-time">One-time Purchase</option>
                        <option value="Subscription">Monthly / Annual Subscription</option>
                        <option value="Freemium">Freemium</option>
                        <option value="Open Source">Open Source</option>
                        <option value="Enterprise Quote">Enterprise Quote Only</option>
                      </select>
                    </div>

                    <div className="form-group">
                      <label className="form-label">Price & Currency</label>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <input
                          type="number"
                          className="form-control"
                          placeholder="Price"
                          value={formData.technicalDetails.price ?? 0}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              technicalDetails: { ...formData.technicalDetails, price: Number(e.target.value) || 0 },
                            })
                          }
                        />
                        <select
                          className="form-control"
                          style={{ width: '90px' }}
                          value={formData.technicalDetails.currency || 'USD'}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              technicalDetails: { ...formData.technicalDetails, currency: e.target.value },
                            })
                          }
                        >
                          <option value="USD">USD ($)</option>
                          <option value="EUR">EUR (€)</option>
                          <option value="NPR">NPR (Rs)</option>
                          <option value="INR">INR (₹)</option>
                        </select>
                      </div>
                    </div>

                    <div className="form-group">
                      <label className="form-label">License Type</label>
                      <select
                        className="form-control"
                        value={formData.technicalDetails.licenseType || 'Commercial'}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            technicalDetails: { ...formData.technicalDetails, licenseType: e.target.value },
                          })
                        }
                      >
                        <option value="Commercial">Commercial Single License</option>
                        <option value="Extended Commercial">Extended Commercial / Unlimited</option>
                        <option value="MIT">MIT License</option>
                        <option value="GPL">GNU GPL v3</option>
                        <option value="Proprietary">Proprietary / Custom</option>
                      </select>
                    </div>

                    <div className="form-group">
                      <label className="form-label">Purchase / Checkout URL</label>
                      <input
                        type="url"
                        className="form-control"
                        placeholder="https://buy.stripe.com/..."
                        value={formData.technicalDetails.purchaseUrl || ''}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            technicalDetails: { ...formData.technicalDetails, purchaseUrl: e.target.value },
                          })
                        }
                      />
                    </div>

                    <div className="form-group">
                      <label className="form-label">Software Download URL</label>
                      <input
                        type="url"
                        className="form-control"
                        placeholder="https://releases.example.com/download"
                        value={formData.technicalDetails.downloadUrl || ''}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            technicalDetails: { ...formData.technicalDetails, downloadUrl: e.target.value },
                          })
                        }
                      />
                    </div>
                  </div>

                  {/* Supported Platforms */}
                  <div className="form-group">
                    <label className="form-label">Supported Platforms</label>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '6px' }}>
                      {PLATFORM_OPTIONS.map((plat) => {
                        const isSelected = formData.technicalDetails.supportedPlatforms?.includes(plat);
                        return (
                          <button
                            key={plat}
                            type="button"
                            onClick={() => togglePlatform(plat)}
                            style={{
                              padding: '4px 10px',
                              borderRadius: '4px',
                              fontSize: '12px',
                              cursor: 'pointer',
                              border: isSelected ? '1px solid var(--primary)' : '1px solid var(--border)',
                              backgroundColor: isSelected ? 'var(--primary)' : 'var(--bg-subtle, #F8FAFC)',
                              color: isSelected ? '#FFF' : 'var(--text-main)',
                            }}
                          >
                            {plat}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 8: SEO & METADATA */}
          {activeTab === 'seo' && (
            <div>
              <h2 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '6px', color: 'var(--text-main)' }}>
                Search Engine Optimization & Social Sharing
              </h2>
              <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '20px' }}>
                Ensure maximum discoverability with automated OpenGraph tags, meta snippets, and canonical links.
              </p>

              <div className="form-group" style={{ marginBottom: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <label className="form-label">Meta Title</label>
                  <small style={{ color: 'var(--text-muted)' }}>
                    {(formData.seo.metaTitle || '').length} / 60 characters
                  </small>
                </div>
                <input
                  type="text"
                  className="form-control"
                  placeholder={formData.title || 'Page Title | Brand Name'}
                  value={formData.seo.metaTitle || ''}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      seo: { ...formData.seo, metaTitle: e.target.value },
                    })
                  }
                />
              </div>

              <div className="form-group" style={{ marginBottom: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <label className="form-label">Meta Description</label>
                  <small style={{ color: 'var(--text-muted)' }}>
                    {(formData.seo.metaDescription || '').length} / 160 characters
                  </small>
                </div>
                <textarea
                  className="form-control"
                  rows={3}
                  placeholder={formData.shortDescription || 'Concise description for Google search snippets...'}
                  value={formData.seo.metaDescription || ''}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      seo: { ...formData.seo, metaDescription: e.target.value },
                    })
                  }
                />
              </div>

              <div className="form-group" style={{ marginBottom: '16px' }}>
                <label className="form-label">Canonical URL</label>
                <input
                  type="url"
                  className="form-control"
                  placeholder="https://example.com/showcase/slug"
                  value={formData.seo.canonicalUrl || ''}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      seo: { ...formData.seo, canonicalUrl: e.target.value },
                    })
                  }
                />
              </div>

              <div style={{ display: 'flex', gap: '24px', marginBottom: '20px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '13px' }}>
                  <input
                    type="checkbox"
                    checked={formData.seo.robotsIndex !== false}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        seo: { ...formData.seo, robotsIndex: e.target.checked },
                      })
                    }
                    style={{ accentColor: 'var(--primary)' }}
                  />
                  Allow Indexing (robots index)
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '13px' }}>
                  <input
                    type="checkbox"
                    checked={formData.seo.robotsFollow !== false}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        seo: { ...formData.seo, robotsFollow: e.target.checked },
                      })
                    }
                    style={{ accentColor: 'var(--primary)' }}
                  />
                  Follow Links (robots follow)
                </label>
              </div>

              {/* Social OG Card */}
              <div
                style={{
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-sm, 6px)',
                  padding: '16px',
                  backgroundColor: 'var(--bg-subtle, #FAFAFA)',
                }}
              >
                <h3 style={{ fontSize: '14px', fontWeight: 600, marginBottom: '12px', color: 'var(--text-main)' }}>
                  OpenGraph Social Media Preview
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.5fr) minmax(0, 1fr)', gap: '16px' }}>
                  <div>
                    <div className="form-group" style={{ marginBottom: '12px' }}>
                      <label className="form-label">OG Title</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder={formData.seo.metaTitle || formData.title}
                        value={formData.seo.ogTitle || ''}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            seo: { ...formData.seo, ogTitle: e.target.value },
                          })
                        }
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">OG Description</label>
                      <textarea
                        className="form-control"
                        rows={2}
                        placeholder={formData.seo.metaDescription || formData.shortDescription}
                        value={formData.seo.ogDescription || ''}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            seo: { ...formData.seo, ogDescription: e.target.value },
                          })
                        }
                      />
                    </div>
                  </div>

                  <div>
                    <label className="form-label">OG Image</label>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Image URL"
                        value={formData.seo.ogImage || formData.featuredImage}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            seo: { ...formData.seo, ogImage: e.target.value },
                          })
                        }
                      />
                      <button
                        type="button"
                        className="btn btn-secondary"
                        style={{ whiteSpace: 'nowrap' }}
                        onClick={() => openMediaPicker('ogImage')}
                      >
                        Browse
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 9: PUBLISHING SETTINGS */}
          {activeTab === 'publishing' && (
            <div>
              <h2 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '6px', color: 'var(--text-main)' }}>
                Publishing Governance & Visibility
              </h2>
              <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '20px' }}>
                Manage workflow states, internal access privileges, sorting indices, and system timestamps.
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px', marginBottom: '24px' }}>
                <div className="form-group">
                  <label className="form-label">Workflow Status</label>
                  <select
                    className="form-control"
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  >
                    <option value="live">Live in Production</option>
                    <option value="published">Published</option>
                    <option value="completed">Completed Showcase</option>
                    <option value="in-development">Under Active Development</option>
                    <option value="draft">Internal Draft</option>
                    <option value="archived">Archived / Deprecated</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Internal Visibility</label>
                  <select
                    className="form-control"
                    value={formData.internalVisibility}
                    onChange={(e) => setFormData({ ...formData, internalVisibility: e.target.value })}
                  >
                    <option value="public">Public (Visible to everyone)</option>
                    <option value="internal-only">Internal Only (Requires authentication)</option>
                    <option value="confidential">Confidential / NDA Gated</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Display Order Priority</label>
                  <input
                    type="number"
                    className="form-control"
                    value={formData.order}
                    onChange={(e) => setFormData({ ...formData, order: Number(e.target.value) || 0 })}
                  />
                  <small style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                    Lower numbers appear earlier in catalog listings.
                  </small>
                </div>
              </div>

              {/* Timestamp Audit Box */}
              {editingItem && (
                <div
                  style={{
                    backgroundColor: 'var(--bg-subtle, #F8FAFC)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-sm, 6px)',
                    padding: '16px',
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '24px',
                    fontSize: '13px',
                    color: 'var(--text-muted)',
                  }}
                >
                  <div>
                    <span style={{ fontWeight: 600, color: 'var(--text-main)', display: 'block' }}>
                      Created At:
                    </span>
                    {editingItem.createdAt ? new Date(editingItem.createdAt).toLocaleString() : '—'}
                  </div>
                  <div>
                    <span style={{ fontWeight: 600, color: 'var(--text-main)', display: 'block' }}>
                      Last Updated:
                    </span>
                    {editingItem.updatedAt ? new Date(editingItem.updatedAt).toLocaleString() : '—'}
                  </div>
                  <div>
                    <span style={{ fontWeight: 600, color: 'var(--text-main)', display: 'block' }}>
                      Database ID:
                    </span>
                    <code>{editingItem._id}</code>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

        {aiPanelOpen && (
          <ContextualAiAssistant
            isOpen={aiPanelOpen}
            onClose={() => setAiPanelOpen(false)}
            moduleKey={isProduct ? 'product' : 'project'}
            moduleLabel={isProduct ? 'Digital Product' : 'Project Showcase'}
            imageUrl={formData.featuredImage}
            currentFields={{
              itemType: formData.itemType,
              title: formData.title,
              category: formData.category,
              subcategory: formData.subcategory,
              shortDescription: formData.shortDescription,
              fullDescription: formData.fullDescription,
              features: formData.features,
              faqs: formData.faqs,
              seo: formData.seo,
            }}
            quickActions={
              isProduct
                ? [
                    { label: 'Improve Product Copy', actionType: 'improve_copy', prompt: 'Improve shortDescription and fullDescription strictly from supplied details and product image without inventing technical specs.' },
                    { label: 'Generate Highlights', actionType: 'generate_features', prompt: 'Suggest structured key product highlights (features array of { title, description }) supported by provided info.' },
                    { label: 'Generate SEO', actionType: 'generate_seo', prompt: 'Generate SEO metaTitle, metaDescription, and focusKeywords for this product.' },
                  ]
                : [
                    { label: 'Improve Description', actionType: 'improve_copy', prompt: 'Improve project shortDescription and semantic HTML fullDescription cleanly.' },
                    { label: 'Suggest Key Features', actionType: 'generate_features', prompt: 'Suggest structured project features ({ title, description }) based on project summary and category.' },
                    { label: 'Generate FAQs', actionType: 'generate_faqs', prompt: 'Create 3 concise project FAQs ({ question, answer }) grounded in supplied project details.' },
                    { label: 'Generate SEO', actionType: 'generate_seo', prompt: 'Generate SEO metaTitle, metaDescription, and focusKeywords for this project.' },
                  ]
            }
            onApplyField={(key, val) =>
              setFormData((prev) => mergeAiFormPatch(prev, { [key]: val }, { seoMode: 'portfolio' }))
            }
            onApplyAll={(patch) =>
              setFormData((prev) => mergeAiFormPatch(prev, patch, { seoMode: 'portfolio' }))
            }
          />
        )}
      </div>

      {/* Global Media Picker Modal */}
      <MediaPickerModal
        isOpen={mediaPickerConfig.isOpen}
        onClose={() => setMediaPickerConfig({ isOpen: false, target: null, index: null })}
        onSelect={handleMediaSelected}
      />
    </div>
  );
}
