import { Router } from 'express';
import * as demo from '../controllers/demoController.js';
import { demoQueryDefaults } from '../validators/index.js';
import { AppError } from '../utils/AppError.js';

/**
 * Read-only demo API.
 *
 * Explicit demo-only access:
 *  - GET routes expose deterministic fixtures; no query parameter can select a
 *    user, account or database record.
 *  - POST /demo/session and DELETE /demo/session only acknowledge client-side
 *    demo state; they write nothing.
 *  - Everything else in this router is a blanket read-only rejection, so a
 *    visitor cannot reach a production mutation through a demo URL.
 */
const router = Router();

router.use(demoQueryDefaults);

// Demo record ids are fixture keys ("demo-resource-3", "demo-post-one-year"),
// never database ids. Restricting the shape guarantees a demo path can never be
// resolved against a real record.
router.param('id', (req, _res, next, id) => {
  if (!/^demo-(resource|post)-[a-z0-9-]+$/i.test(id)) {
    return next(new AppError(404, 'Not found in the demo dataset.', 'NOT_FOUND'));
  }
  next();
});

// session markers
router.post('/session', demo.enterDemo);
router.get('/session', demo.getSession);
router.post('/session/reset', demo.resetDemo);
router.delete('/session', demo.exitDemo);

// tracking
router.get('/cycles', demo.listCycles);
router.get('/cycles/phases', demo.getPhases);
router.get('/cycles/calendar', demo.getCalendar);
router.get('/moods', demo.listMoods);
router.get('/pain', demo.listPain);
router.get('/symptoms', demo.listSymptoms);

// analytics
router.get('/dashboard/summary', demo.dashboardSummary);
router.get('/insights/cycles', demo.cycleInsightsHandler);
router.get('/insights/symptoms', demo.symptomInsightsHandler);
router.get('/insights/moods', demo.moodInsightsHandler);
router.get('/insights/pain', demo.painInsightsHandler);

// content
router.get('/recommendations', demo.listRecommendations);
router.get('/recommendations/mine', demo.myRecommendations);
router.get('/resources', demo.listResources);
router.get('/resources/categories', demo.resourceCategories);
router.get('/resources/bookmarks', demo.myBookmarks);
router.get('/resources/:id', demo.getResource);

// community
router.get('/community/posts', demo.listPosts);
router.get('/community/posts/:id', demo.getPost);

// telehealth
router.get('/telehealth/providers', demo.listProviders);

// Any mutating or unknown demo route is rejected explicitly.
router.all('*', demo.notSupported);

export default router;
