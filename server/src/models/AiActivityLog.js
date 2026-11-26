import mongoose from 'mongoose';

const aiActivityLogSchema = new mongoose.Schema(
  {
    actorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    actorEmail: {
      type: String,
      default: 'system',
    },
    actorName: {
      type: String,
      default: 'Administrator',
    },
    operation: {
      type: String,
      required: true,
      enum: [
        'assistant_chat',
        'crm_intelligence',
        'media_intelligence',
        'media_autofill',
        'writing_assist',
        'context_assist',
        'draft_generate',
        'record_create',
        'record_update',
        'record_delete',
        'settings_update',
        'connection_test',
      ],
      index: true,
    },
    targetModule: {
      type: String,
      default: 'system',
      index: true,
    },
    promptSummary: {
      type: String,
      default: '',
    },
    toolsUsed: [{ type: String }],
    modelUsed: {
      type: String,
      default: '',
    },
    approvalStatus: {
      type: String,
      enum: ['not_required', 'pending', 'approved', 'rejected'],
      default: 'not_required',
      index: true,
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    approvedAt: {
      type: Date,
      default: null,
    },
    executionStatus: {
      type: String,
      enum: ['pending', 'completed', 'failed', 'blocked'],
      default: 'completed',
      index: true,
    },
    proposedPayload: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    targetRecordId: {
      type: String,
      default: '',
    },
    beforeSnapshot: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    afterSnapshot: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    resultSummary: {
      type: String,
      default: '',
    },
    errorMessage: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

export const AiActivityLog = mongoose.model('AiActivityLog', aiActivityLogSchema);
