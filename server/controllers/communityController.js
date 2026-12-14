import { CommunityPost, CommunityComment, CommunityReaction, CommunityReport } from '../models/Community.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { badRequest, conflict, forbidden, notFound } from '../utils/AppError.js';
import { escapeRegex } from '../utils/sanitize.js';
import { deleteComment, deletePostCascade } from '../services/accountService.js';

const isMod = (user) => user && ['moderator', 'admin'].includes(user.role);

const serializePost = (p, user, extras = {}) => ({
  id: String(p._id),
  displayName: p.displayName,
  content: p.content,
  tags: p.tags,
  createdAt: p.createdAt,
  edited: p.updatedAt.getTime() - p.createdAt.getTime() > 1000,
  isMine: String(p.author) === String(user._id),
  commentCount: 0,
  reactionCounts: { support: 0, hug: 0, helpful: 0 },
  myReactions: [],
  ...extras,
});

const serializeComment = (c, user) => ({
  id: String(c._id),
  displayName: c.displayName,
  content: c.content,
  createdAt: c.createdAt,
  edited: c.updatedAt.getTime() - c.createdAt.getTime() > 1000,
  isMine: String(c.author) === String(user._id),
});

async function decoratePosts(posts, user) {
  const ids = posts.map((p) => p._id);
  const [comments, reactions, mine] = await Promise.all([
    CommunityComment.aggregate([
      { $match: { post: { $in: ids }, moderationStatus: 'visible' } },
      { $group: { _id: '$post', n: { $sum: 1 } } },
    ]),
    CommunityReaction.aggregate([
      { $match: { post: { $in: ids } } },
      { $group: { _id: { post: '$post', type: '$type' }, n: { $sum: 1 } } },
    ]),
    CommunityReaction.find({ post: { $in: ids }, user: user._id }),
  ]);
  const cMap = new Map(comments.map((c) => [String(c._id), c.n]));
  return posts.map((p) => {
    const reactionCounts = { support: 0, hug: 0, helpful: 0 };
    for (const r of reactions) if (String(r._id.post) === String(p._id)) reactionCounts[r._id.type] = r.n;
    return serializePost(p, user, {
      commentCount: cMap.get(String(p._id)) || 0,
      reactionCounts,
      myReactions: mine.filter((m) => String(m.post) === String(p._id)).map((m) => m.type),
    });
  });
}

async function findVisiblePost(id, user) {
  const post = await CommunityPost.findById(id);
  if (!post || (post.moderationStatus !== 'visible' && !isMod(user))) throw notFound('Post not found.');
  return post;
}

// ---------------- posts ----------------
export const listPosts = asyncHandler(async (req, res) => {
  const { q, tag, mine, page, limit } = req.valid.query;
  const filter = { moderationStatus: 'visible' };
  if (tag) filter.tags = tag;
  if (mine === 'true') filter.author = req.user._id;
  if (q) filter.content = new RegExp(escapeRegex(q), 'i');
  const [rows, total] = await Promise.all([
    CommunityPost.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    CommunityPost.countDocuments(filter),
  ]);
  res.json({ success: true, data: { posts: await decoratePosts(rows, req.user) }, meta: { page, limit, total } });
});

export const createPost = asyncHandler(async (req, res) => {
  const b = req.valid.body;
  const post = await CommunityPost.create({
    author: req.user._id,
    displayName: b.displayName || req.user.displayName,
    content: b.content,
    tags: b.tags || [],
  });
  res.status(201).json({ success: true, data: { post: (await decoratePosts([post], req.user))[0] } });
});

export const getPost = asyncHandler(async (req, res) => {
  const post = await findVisiblePost(req.valid.params.id, req.user);
  const comments = await CommunityComment.find({ post: post._id, moderationStatus: 'visible' }).sort({ createdAt: 1 }).limit(500);
  res.json({
    success: true,
    data: {
      post: (await decoratePosts([post], req.user))[0],
      comments: comments.map((c) => serializeComment(c, req.user)),
    },
  });
});

export const updatePost = asyncHandler(async (req, res) => {
  const post = await findVisiblePost(req.valid.params.id, req.user);
  if (String(post.author) !== String(req.user._id)) throw forbidden('You can only edit your own posts.');
  const b = req.valid.body;
  post.content = b.content;
  if (b.tags) post.tags = b.tags;
  await post.save();
  res.json({ success: true, data: { post: (await decoratePosts([post], req.user))[0] } });
});

export const removePost = asyncHandler(async (req, res) => {
  const post = await CommunityPost.findById(req.valid.params.id);
  if (!post) throw notFound('Post not found.');
  if (String(post.author) !== String(req.user._id)) throw forbidden('You can only delete your own posts.');
  await deletePostCascade(post._id);
  res.json({ success: true, data: { message: 'Post deleted.' } });
});

// ---------------- comments ----------------
export const addComment = asyncHandler(async (req, res) => {
  const post = await findVisiblePost(req.valid.params.id, req.user);
  if (post.moderationStatus !== 'visible') throw notFound('Post not found.');
  const b = req.valid.body;
  const c = await CommunityComment.create({
    post: post._id,
    author: req.user._id,
    displayName: b.displayName || req.user.displayName,
    content: b.content,
  });
  res.status(201).json({ success: true, data: { comment: serializeComment(c, req.user) } });
});

async function ownComment(req) {
  const c = await CommunityComment.findById(req.valid.params.id);
  if (!c || c.moderationStatus !== 'visible') throw notFound('Comment not found.');
  if (String(c.author) !== String(req.user._id)) throw forbidden('You can only change your own comments.');
  return c;
}

export const updateComment = asyncHandler(async (req, res) => {
  const c = await ownComment(req);
  c.content = req.valid.body.content;
  await c.save();
  res.json({ success: true, data: { comment: serializeComment(c, req.user) } });
});

export const removeComment = asyncHandler(async (req, res) => {
  const c = await ownComment(req);
  await deleteComment(c._id);
  res.json({ success: true, data: { message: 'Comment deleted.' } });
});

// ---------------- reactions ----------------
/** Toggle: sending the same reaction again removes it. */
export const toggleReaction = asyncHandler(async (req, res) => {
  const post = await findVisiblePost(req.valid.params.id, req.user);
  if (post.moderationStatus !== 'visible') throw notFound('Post not found.');
  const { type } = req.valid.body;
  const key = { user: req.user._id, post: post._id, type };
  const removed = await CommunityReaction.deleteOne(key);
  if (!removed.deletedCount) await CommunityReaction.updateOne(key, {}, { upsert: true });
  const decorated = (await decoratePosts([post], req.user))[0];
  res.json({ success: true, data: { reactionCounts: decorated.reactionCounts, myReactions: decorated.myReactions } });
});

// ---------------- reports & moderation ----------------
export const createReport = asyncHandler(async (req, res) => {
  const { contentType, contentId, reason, details } = req.valid.body;
  const Model = contentType === 'post' ? CommunityPost : CommunityComment;
  const content = await Model.findById(contentId);
  if (!content || content.moderationStatus !== 'visible') throw notFound('Content not found.');
  if (String(content.author) === String(req.user._id)) throw badRequest('You cannot report your own content.');
  try {
    await CommunityReport.create({ reporter: req.user._id, contentType, contentId, reason, details: details || '' });
  } catch (err) {
    if (err?.code === 11000) throw conflict('You have already reported this content.');
    throw err;
  }
  res.status(201).json({ success: true, data: { message: 'Thank you. A moderator will review your report.' } });
});

export const listReports = asyncHandler(async (req, res) => {
  const { status, page, limit } = req.valid.query;
  const [rows, total] = await Promise.all([
    CommunityReport.find({ status }).sort({ createdAt: 1 }).skip((page - 1) * limit).limit(limit),
    CommunityReport.countDocuments({ status }),
  ]);
  const posts = await CommunityPost.find({ _id: { $in: rows.filter((r) => r.contentType === 'post').map((r) => r.contentId) } });
  const comments = await CommunityComment.find({ _id: { $in: rows.filter((r) => r.contentType === 'comment').map((r) => r.contentId) } });
  const lookup = new Map([...posts, ...comments].map((c) => [String(c._id), c]));
  res.json({
    success: true,
    data: {
      reports: rows.map((r) => {
        const c = lookup.get(String(r.contentId));
        return {
          id: String(r._id),
          contentType: r.contentType,
          contentId: String(r.contentId),
          reason: r.reason,
          details: r.details,
          status: r.status,
          createdAt: r.createdAt,
          content: c ? { displayName: c.displayName, text: c.content, moderationStatus: c.moderationStatus } : null,
        };
      }),
    },
    meta: { page, limit, total },
  });
});

export const reviewReport = asyncHandler(async (req, res) => {
  const report = await CommunityReport.findById(req.valid.params.id);
  if (!report) throw notFound('Report not found.');
  const { action } = req.valid.body;
  if (action === 'remove') {
    const Model = report.contentType === 'post' ? CommunityPost : CommunityComment;
    await Model.updateOne({ _id: report.contentId }, { moderationStatus: 'removed' });
    await CommunityReport.updateMany(
      { contentType: report.contentType, contentId: report.contentId, status: 'open' },
      { status: 'resolved', moderatorAction: 'removed', reviewedBy: req.user._id, reviewedAt: new Date() }
    );
  } else {
    report.status = 'dismissed';
    report.reviewedBy = req.user._id;
    report.reviewedAt = new Date();
    await report.save();
  }
  res.json({ success: true, data: { message: action === 'remove' ? 'Content removed.' : 'Report dismissed.' } });
});
