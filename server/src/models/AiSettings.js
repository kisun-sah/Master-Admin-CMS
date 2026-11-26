import mongoose from 'mongoose';

const aiSettingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'default',
      unique: true,
    },
    activeModel: {
      type: String,
      enum: ['gemini-flash-latest', 'gemini-flash-lite-latest', 'gemini-pro-latest', 'gemini-3-flash-preview', 'gemini-2.5-flash-lite'],
      default: 'gemini-flash-latest',
    },
    systemInstruction: {
      type: String,
      default:
        'You are CRM AI Studio, an enterprise assistant for Master Admin CMS. Ground every answer in verified CRM tool outputs. Never fabricate records, counts, or URLs. Never bypass approval checks for content creation or updates.',
      trim: true,
    },
    temperature: {
      type: Number,
      min: 0,
      max: 1,
      default: 0.4,
    },
    maxOutputTokens: {
      type: Number,
      min: 256,
      max: 8192,
      default: 2048,
    },
    enabledModules: {
      type: [String],
      default: [
        'project',
        'product',
        'blog',
        'slider',
        'popup',
        'page',
        'service',
        'gallery',
        'media',
        'testimonial',
        'team',
        'partner',
        'faq',
        'navigation',
        'career',
      ],
    },
    requireApprovalForWrites: {
      type: Boolean,
      default: true,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

export const AiSettings = mongoose.model('AiSettings', aiSettingsSchema);
