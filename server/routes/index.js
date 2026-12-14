import { Router } from 'express';
import { requireAuth, optionalAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { authLimiter, communityWriteLimiter, reportLimiter } from '../middleware/rateLimits.js';
import * as V from '../validators/index.js';
import * as auth from '../controllers/authController.js';
import * as tracking from '../controllers/trackingController.js';
import * as insights from '../controllers/insightsController.js';
import * as content from '../controllers/contentController.js';
import * as community from '../controllers/communityController.js';

const router = Router();
const id = { params: V.idParams };

// ---- auth ----
router.post('/auth/register', authLimiter, validate({ body: V.registerBody }), auth.register);
router.post('/auth/login', authLimiter, validate({ body: V.loginBody }), auth.login);
router.post('/auth/refresh', authLimiter, auth.refresh);
router.post('/auth/logout', auth.logout);
router.get('/auth/me', requireAuth, auth.me);

// ---- users ----
router.get('/users/me', requireAuth, auth.me);
router.patch('/users/me', requireAuth, validate({ body: V.updateProfileBody }), auth.updateMe);
router.patch('/users/me/password', authLimiter, requireAuth, validate({ body: V.changePasswordBody }), auth.changePassword);
router.delete('/users/me', authLimiter, requireAuth, validate({ body: V.deleteAccountBody }), auth.deleteMe);

// ---- cycles ----
router.use('/cycles', requireAuth);
router.get('/cycles', validate({ query: V.cycleQuery }), tracking.listCycles);
router.post('/cycles', validate({ body: V.cycleBody }), tracking.createCycle);
router.post('/cycles/toggle-day', validate({ body: V.cycleDayBody }), tracking.toggleCycleDayHandler);
// Phase/calendar endpoints must precede /cycles/:id so "calendar"/"phases"
// are not parsed as ids.
router.get('/cycles/phases', tracking.getPhases);
router.get('/cycles/calendar', validate({ query: V.calendarQuery }), tracking.getCalendar);
router.get('/cycles/:id', validate(id), tracking.getCycle);
router.patch('/cycles/:id', validate({ ...id, body: V.cycleUpdateBody }), tracking.updateCycle);
router.delete('/cycles/:id', validate(id), tracking.deleteCycle);

// ---- daily moods ----
router.use('/moods', requireAuth);
router.get('/moods', validate({ query: V.moodQuery }), tracking.listMoods);
router.post('/moods', validate({ body: V.moodBody }), tracking.createMood);
router.get('/moods/:id', validate(id), tracking.getMood);
router.patch('/moods/:id', validate({ ...id, body: V.moodUpdateBody }), tracking.updateMood);
router.delete('/moods/:id', validate(id), tracking.deleteMood);

// ---- menstrual pain ----
router.use('/pain', requireAuth);
router.get('/pain', validate({ query: V.painQuery }), tracking.listPain);
router.post('/pain', validate({ body: V.painBody }), tracking.createPain);
router.get('/pain/:id', validate(id), tracking.getPain);
router.patch('/pain/:id', validate({ ...id, body: V.painUpdateBody }), tracking.updatePain);
router.delete('/pain/:id', validate(id), tracking.deletePain);

// ---- symptoms ----
router.use('/symptoms', requireAuth);
router.get('/symptoms', validate({ query: V.symptomQuery }), tracking.listSymptoms);
router.post('/symptoms', validate({ body: V.symptomBody }), tracking.createSymptom);
router.get('/symptoms/:id', validate(id), tracking.getSymptom);
router.patch('/symptoms/:id', validate({ ...id, body: V.symptomUpdateBody }), tracking.updateSymptom);
router.delete('/symptoms/:id', validate(id), tracking.deleteSymptom);

// ---- dashboard & insights ----
router.get('/dashboard/summary', requireAuth, insights.dashboardSummary);
router.get('/insights/cycles', requireAuth, validate({ query: V.cycleInsightsQuery }), insights.cycleInsightsHandler);
router.get('/insights/symptoms', requireAuth, validate({ query: V.symptomInsightsQuery }), insights.symptomInsightsHandler);
router.get('/insights/moods', requireAuth, validate({ query: V.moodInsightsQuery }), insights.moodInsightsHandler);
router.get('/insights/pain', requireAuth, validate({ query: V.painInsightsQuery }), insights.painInsightsHandler);

// ---- recommendations ----
router.get('/recommendations', requireAuth, content.listRecommendations);
router.get('/recommendations/mine', requireAuth, content.myRecommendations);
router.post('/recommendations/:id/save', requireAuth, validate(id), content.saveRecommendation);
router.post('/recommendations/:id/dismiss', requireAuth, validate(id), content.dismissRecommendation);
router.delete('/recommendations/:id/state', requireAuth, validate(id), content.clearRecommendationState);

// ---- educational resources (public read; bookmarks need sign-in) ----
router.get('/resources', optionalAuth, validate({ query: V.resourceQuery }), content.listResources);
router.get('/resources/categories', content.resourceCategories);
router.get('/resources/bookmarks', requireAuth, content.myBookmarks);
router.get('/resources/:id', optionalAuth, validate(id), content.getResource);
router.post('/resources/:id/bookmark', requireAuth, validate(id), content.addBookmark);
router.delete('/resources/:id/bookmark', requireAuth, validate(id), content.removeBookmark);

// ---- community ----
router.use('/community', requireAuth);
router.get('/community/posts', validate({ query: V.feedQuery }), community.listPosts);
router.post('/community/posts', communityWriteLimiter, validate({ body: V.postBody }), community.createPost);
router.get('/community/posts/:id', validate(id), community.getPost);
router.patch('/community/posts/:id', validate({ ...id, body: V.postUpdateBody }), community.updatePost);
router.delete('/community/posts/:id', validate(id), community.removePost);
router.post('/community/posts/:id/comments', communityWriteLimiter, validate({ ...id, body: V.commentBody }), community.addComment);
router.post('/community/posts/:id/reactions', communityWriteLimiter, validate({ ...id, body: V.reactionBody }), community.toggleReaction);
router.patch('/community/comments/:id', validate({ ...id, body: V.commentUpdateBody }), community.updateComment);
router.delete('/community/comments/:id', validate(id), community.removeComment);
router.post('/community/reports', reportLimiter, validate({ body: V.reportBody }), community.createReport);
router.get('/community/reports', requireRole('moderator', 'admin'), validate({ query: V.reportQuery }), community.listReports);
router.patch('/community/reports/:id', requireRole('moderator', 'admin'), validate({ ...id, body: V.reportReviewBody }), community.reviewReport);

// ---- telehealth ----
router.get('/telehealth/providers', requireAuth, content.listProviders);
router.post('/telehealth/providers', requireAuth, requireRole('admin'), validate({ body: V.providerBody }), content.createProvider);
router.delete('/telehealth/providers/:id', requireAuth, requireRole('admin'), validate(id), content.deleteProvider);

export default router;
