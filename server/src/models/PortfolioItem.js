import mongoose from 'mongoose';

const galleryImageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    caption: { type: String, default: '' },
    altText: { type: String, default: '' },
    isPrimary: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
  },
  { _id: true }
);

const featureItemSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '', trim: true },
    icon: { type: String, default: '' },
    order: { type: Number, default: 0 },
  },
  { _id: true }
);

const reviewItemSchema = new mongoose.Schema(
  {
    reviewerName: { type: String, required: true, trim: true },
    companyName: { type: String, default: '', trim: true },
    reviewerDesignation: { type: String, default: '', trim: true },
    reviewerPhoto: { type: String, default: '' },
    rating: { type: Number, default: 5, min: 1, max: 5 },
    reviewTitle: { type: String, default: '', trim: true },
    reviewDescription: { type: String, default: '', trim: true },
    reviewDate: { type: Date, default: Date.now },
    isFeatured: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
  },
  { _id: true }
);

const faqItemSchema = new mongoose.Schema(
  {
    question: { type: String, required: true, trim: true },
    answer: { type: String, required: true },
    order: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { _id: true }
);

const projectLinksSchema = new mongoose.Schema(
  {
    liveUrl: { type: String, default: '', trim: true },
    githubUrl: { type: String, default: '', trim: true },
    demoUrl: { type: String, default: '', trim: true },
    adminDemoUrl: { type: String, default: '', trim: true },
    documentationUrl: { type: String, default: '', trim: true },
    videoUrl: { type: String, default: '', trim: true },
    clientWebsiteUrl: { type: String, default: '', trim: true },
  },
  { _id: false }
);

const technicalDetailsSchema = new mongoose.Schema(
  {
    // For Projects:
    techStack: [{ type: String }],
    frontendTech: [{ type: String }],
    backendTech: [{ type: String }],
    database: [{ type: String }],
    frameworks: [{ type: String }],
    thirdPartyIntegrations: [{ type: String }],
    hostingProvider: { type: String, default: '', trim: true },
    domainName: { type: String, default: '', trim: true },
    developmentDuration: { type: String, default: '', trim: true },
    projectStartDate: { type: Date, default: null },
    completionDate: { type: Date, default: null },
    clientName: { type: String, default: '', trim: true },
    clientIndustry: { type: String, default: '', trim: true },
    developmentStatus: {
      type: String,
      enum: ['planning', 'in-development', 'testing', 'completed', 'live', 'maintenance'],
      default: 'live',
    },

    // For Products:
    productType: { type: String, default: '', trim: true },
    productVersion: { type: String, default: '1.0.0', trim: true },
    supportedPlatforms: [{ type: String }],
    pricingModel: { type: String, default: 'One-time', trim: true },
    price: { type: Number, default: 0 },
    currency: { type: String, default: 'USD', trim: true },
    licenseType: { type: String, default: 'Commercial', trim: true },
    productAvailability: { type: String, default: 'Available', trim: true },
    releaseDate: { type: Date, default: null },
    downloadUrl: { type: String, default: '', trim: true },
    purchaseUrl: { type: String, default: '', trim: true },
  },
  { _id: false }
);

const seoSchema = new mongoose.Schema(
  {
    metaTitle: { type: String, default: '', trim: true },
    metaDescription: { type: String, default: '', trim: true },
    focusKeywords: [{ type: String }],
    canonicalUrl: { type: String, default: '', trim: true },
    robotsIndex: { type: Boolean, default: true },
    robotsFollow: { type: Boolean, default: true },
    ogTitle: { type: String, default: '', trim: true },
    ogDescription: { type: String, default: '', trim: true },
    ogImage: { type: String, default: '' },
    socialImage: { type: String, default: '' },
  },
  { _id: false }
);

const portfolioItemSchema = new mongoose.Schema(
  {
    itemType: {
      type: String,
      enum: ['project', 'product'],
      required: true,
      default: 'project',
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      index: true,
    },
    category: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    subcategory: {
      type: String,
      default: '',
      trim: true,
    },
    shortDescription: {
      type: String,
      default: '',
      trim: true,
    },
    fullDescription: {
      type: String,
      default: '',
    },
    featuredImage: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: ['draft', 'published', 'archived', 'in-development', 'live', 'completed'],
      default: 'live',
      index: true,
    },
    isFeatured: {
      type: Boolean,
      default: false,
      index: true,
    },
    order: {
      type: Number,
      default: 0,
      index: true,
    },
    internalVisibility: {
      type: String,
      enum: ['public', 'internal-only', 'confidential'],
      default: 'public',
    },
    publishedAt: {
      type: Date,
      default: Date.now,
    },
    projectLinks: {
      type: projectLinksSchema,
      default: () => ({}),
    },
    gallery: [galleryImageSchema],
    features: [featureItemSchema],
    reviews: [reviewItemSchema],
    faqs: [faqItemSchema],
    technicalDetails: {
      type: technicalDetailsSchema,
      default: () => ({}),
    },
    seo: {
      type: seoSchema,
      default: () => ({}),
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

// Compound indexes for high-speed administrative filtering & dashboard aggregations
portfolioItemSchema.index({ itemType: 1, status: 1 });
portfolioItemSchema.index({ itemType: 1, category: 1 });
portfolioItemSchema.index({ isFeatured: 1, order: 1 });

export const PortfolioItem = mongoose.model('PortfolioItem', portfolioItemSchema);
