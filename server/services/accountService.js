import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { CycleRecord } from '../models/CycleRecord.js';
import { SymptomRecord } from '../models/SymptomRecord.js';
import { UserRecommendation } from '../models/UserRecommendation.js';
import { Bookmark } from '../models/Bookmark.js';
import { CommunityPost, CommunityComment, CommunityReaction, CommunityReport } from '../models/Community.js';
import { DailyMood } from '../models/DailyMood.js';
import { MenstrualPain } from '../models/MenstrualPain.js';

/** Removes a post and everything hanging off it. */
export async function deletePostCascade(postIds) {
  const ids = [].concat(postIds);
  const commentIds = (await CommunityComment.find({ post: { $in: ids } }).select('_id')).map((c) => c._id);
  await Promise.all([
    CommunityComment.deleteMany({ post: { $in: ids } }),
    CommunityReaction.deleteMany({ post: { $in: ids } }),
    CommunityReport.deleteMany({
      $or: [
        { contentType: 'post', contentId: { $in: ids } },
        { contentType: 'comment', contentId: { $in: commentIds } },
      ],
    }),
    CommunityPost.deleteMany({ _id: { $in: ids } }),
  ]);
}

export async function deleteComment(commentId) {
  await Promise.all([
    CommunityReport.deleteMany({ contentType: 'comment', contentId: commentId }),
    CommunityComment.deleteOne({ _id: commentId }),
  ]);
}

/** Permanently deletes a user and all associated data. */
export async function deleteAccountData(userId) {
  const uid = new mongoose.Types.ObjectId(String(userId));
  const postIds = (await CommunityPost.find({ author: uid }).select('_id')).map((p) => p._id);
  if (postIds.length) await deletePostCascade(postIds);

  const ownComments = (await CommunityComment.find({ author: uid }).select('_id')).map((c) => c._id);
  await Promise.all([
    CommunityReport.deleteMany({
      $or: [{ reporter: uid }, { contentType: 'comment', contentId: { $in: ownComments } }],
    }),
    CommunityComment.deleteMany({ author: uid }),
    CommunityReaction.deleteMany({ user: uid }),
    CycleRecord.deleteMany({ user: uid }),
    SymptomRecord.deleteMany({ user: uid }),
    DailyMood.deleteMany({ user: uid }),
    MenstrualPain.deleteMany({ user: uid }),
    UserRecommendation.deleteMany({ user: uid }),
    Bookmark.deleteMany({ user: uid }),
  ]);
  await User.deleteOne({ _id: uid });
}
