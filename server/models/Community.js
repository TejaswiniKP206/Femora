import mongoose from 'mongoose';

const { Schema } = mongoose;
const ref = (name) => ({ type: Schema.Types.ObjectId, ref: name, required: true });

export const REACTION_TYPES = ['support', 'hug', 'helpful'];
export const REPORT_REASONS = ['harassment', 'spam', 'misinformation', 'privacy', 'self-harm', 'other'];

const postSchema = new Schema(
  {
    author: { ...ref('User'), index: true },
    displayName: { type: String, required: true, maxlength: 40 },
    content: { type: String, required: true, minlength: 3, maxlength: 3000 },
    tags: { type: [String], default: [] },
    moderationStatus: { type: String, enum: ['visible', 'removed'], default: 'visible' },
    removedReason: { type: String, default: '' },
  },
  { timestamps: true }
);
postSchema.index({ moderationStatus: 1, createdAt: -1 });
postSchema.index({ tags: 1 });
postSchema.index({ content: 'text' });

const commentSchema = new Schema(
  {
    post: { ...ref('CommunityPost'), index: true },
    author: { ...ref('User'), index: true },
    displayName: { type: String, required: true, maxlength: 40 },
    content: { type: String, required: true, minlength: 1, maxlength: 1500 },
    moderationStatus: { type: String, enum: ['visible', 'removed'], default: 'visible' },
  },
  { timestamps: true }
);
commentSchema.index({ post: 1, createdAt: 1 });

const reactionSchema = new Schema(
  {
    user: ref('User'),
    post: ref('CommunityPost'),
    type: { type: String, enum: REACTION_TYPES, required: true },
  },
  { timestamps: true }
);
// One reaction of each type per user per post.
reactionSchema.index({ user: 1, post: 1, type: 1 }, { unique: true });
reactionSchema.index({ post: 1 });

const reportSchema = new Schema(
  {
    reporter: ref('User'),
    contentType: { type: String, enum: ['post', 'comment'], required: true },
    contentId: { type: Schema.Types.ObjectId, required: true },
    reason: { type: String, enum: REPORT_REASONS, required: true },
    details: { type: String, maxlength: 500, default: '' },
    status: { type: String, enum: ['open', 'resolved', 'dismissed'], default: 'open' },
    moderatorAction: { type: String, enum: ['none', 'removed'], default: 'none' },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    reviewedAt: { type: Date, default: null },
  },
  { timestamps: true }
);
reportSchema.index({ reporter: 1, contentType: 1, contentId: 1 }, { unique: true });
reportSchema.index({ status: 1, createdAt: -1 });

export const CommunityPost = mongoose.model('CommunityPost', postSchema);
export const CommunityComment = mongoose.model('CommunityComment', commentSchema);
export const CommunityReaction = mongoose.model('CommunityReaction', reactionSchema);
export const CommunityReport = mongoose.model('CommunityReport', reportSchema);
