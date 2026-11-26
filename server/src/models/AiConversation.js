import mongoose from 'mongoose';

const attachmentSchema = new mongoose.Schema(
  {
    mediaId: { type: String, default: '' },
    url: { type: String, default: '' },
    name: { type: String, default: '' },
  },
  { _id: false }
);

const messageSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ['user', 'assistant'],
      required: true,
    },
    content: {
      type: String,
      required: true,
    },
    attachments: [attachmentSchema],
    toolsUsed: [{ type: String }],
    draftActivityId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AiActivityLog',
      default: null,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const aiConversationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    userEmail: {
      type: String,
      default: '',
    },
    title: {
      type: String,
      default: 'New AI Conversation',
      trim: true,
    },
    messages: [messageSchema],
    lastActiveAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  { timestamps: true }
);

export const AiConversation = mongoose.model('AiConversation', aiConversationSchema);
