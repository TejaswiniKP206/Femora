import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import { setupDb, clearDb, closeDb, client, signUp, signUpWithRole, isoDaysAgo } from './helpers.js';
import { User } from '../models/User.js';
import { CycleRecord } from '../models/CycleRecord.js';
import { SymptomRecord } from '../models/SymptomRecord.js';
import { Bookmark } from '../models/Bookmark.js';
import { UserRecommendation } from '../models/UserRecommendation.js';
import { CommunityPost, CommunityComment, CommunityReaction, CommunityReport } from '../models/Community.js';
import { EducationalResource } from '../models/EducationalResource.js';
import { TelehealthProvider } from '../models/TelehealthProvider.js';
import { seedReferenceContent } from '../services/seedService.js';

beforeAll(setupDb);
beforeEach(clearDb);
afterAll(closeDb);

const newPost = (c, content = 'Synthetic post about routines') => c.post('/api/community/posts').send({ content });

describe('posts & comments', () => {
  it('creates a post using a pseudonym and never leaks author identity', async () => {
    const { c, user } = await signUp();
    const res = await newPost(c).then(async (r) => r);
    expect(res.status).toBe(201);
    const post = res.body.data.post;
    const feed = await c.get('/api/community/posts');
    expect(feed.body.data.posts).toHaveLength(1);
    const raw = JSON.stringify(feed.body);
    expect(raw).not.toContain(user.email);
    expect(raw).not.toContain(user.id);
    expect(post.isMine).toBe(true);

    const pseud = await c.post('/api/community/posts').send({ content: 'Anonymous thought here', displayName: 'QuietOwl' });
    expect(pseud.body.data.post.displayName).toBe('QuietOwl');
  });

  it('sanitises HTML and validates length', async () => {
    const { c } = await signUp();
    const res = await c.post('/api/community/posts').send({ content: 'Hello <script>alert(1)</script> world', tags: ['Sleep!', 'a b'] });
    expect(res.body.data.post.content).not.toMatch(/<script>/);
    expect(res.body.data.post.tags).toEqual(['sleep', 'ab']);
    expect((await c.post('/api/community/posts').send({ content: 'hi' })).status).toBe(400);
    expect((await c.post('/api/community/posts').send({ content: 'x'.repeat(3001) })).status).toBe(400);
  });

  it('only the author can edit or delete a post', async () => {
    const a = await signUp();
    const b = await signUp();
    const id = (await newPost(a.c)).body.data.post.id;
    expect((await b.c.patch(`/api/community/posts/${id}`).send({ content: 'hijacked text' })).status).toBe(403);
    expect((await b.c.delete(`/api/community/posts/${id}`)).status).toBe(403);
    const upd = await a.c.patch(`/api/community/posts/${id}`).send({ content: 'edited text here' });
    expect(upd.status).toBe(200);
    expect((await a.c.delete(`/api/community/posts/${id}`)).status).toBe(200);
    expect((await a.c.get(`/api/community/posts/${id}`)).status).toBe(404);
  });

  it('supports comments with ownership rules and cascades on post delete', async () => {
    const a = await signUp();
    const b = await signUp();
    const id = (await newPost(a.c)).body.data.post.id;
    const cm = await b.c.post(`/api/community/posts/${id}/comments`).send({ content: 'Thanks for sharing' });
    expect(cm.status).toBe(201);
    const cid = cm.body.data.comment.id;
    expect((await a.c.patch(`/api/community/comments/${cid}`).send({ content: 'nope nope' })).status).toBe(403);
    expect((await a.c.delete(`/api/community/comments/${cid}`)).status).toBe(403);
    expect((await b.c.patch(`/api/community/comments/${cid}`).send({ content: 'updated reply' })).status).toBe(200);
    const detail = await a.c.get(`/api/community/posts/${id}`);
    expect(detail.body.data.comments).toHaveLength(1);
    await a.c.delete(`/api/community/posts/${id}`);
    expect(await CommunityComment.countDocuments()).toBe(0);
  });

  it('toggles reactions without duplicates', async () => {
    const { c } = await signUp();
    const id = (await newPost(c)).body.data.post.id;
    const r1 = await c.post(`/api/community/posts/${id}/reactions`).send({ type: 'support' });
    expect(r1.body.data.reactionCounts.support).toBe(1);
    const r2 = await c.post(`/api/community/posts/${id}/reactions`).send({ type: 'support' });
    expect(r2.body.data.reactionCounts.support).toBe(0);
    expect((await c.post(`/api/community/posts/${id}/reactions`).send({ type: 'bogus' })).status).toBe(400);
    expect(await CommunityReaction.countDocuments()).toBe(0);
  });

  it('searches and paginates the feed', async () => {
    const { c } = await signUp();
    for (let i = 0; i < 3; i++) await newPost(c, `Post number ${i} about sleep`);
    await newPost(c, 'Something about nutrition');
    expect((await c.get('/api/community/posts?q=nutrition')).body.meta.total).toBe(1);
    const page = await c.get('/api/community/posts?limit=2&page=2');
    expect(page.body.data.posts).toHaveLength(2);
    expect(page.body.meta.total).toBe(4);
  });

  it('requires authentication', async () => {
    expect((await client().get('/api/community/posts')).status).toBe(401);
  });
});

describe('reporting & moderation', () => {
  it('lets users report others’ content once, but not their own', async () => {
    const a = await signUp();
    const b = await signUp();
    const id = (await newPost(a.c)).body.data.post.id;
    const rep = { contentType: 'post', contentId: id, reason: 'spam' };
    expect((await b.c.post('/api/community/reports').send(rep)).status).toBe(201);
    expect((await b.c.post('/api/community/reports').send(rep)).status).toBe(409);
    expect((await a.c.post('/api/community/reports').send(rep)).status).toBe(400);
    expect((await b.c.post('/api/community/reports').send({ ...rep, reason: 'nope' })).status).toBe(400);
  });

  it('only moderators can list and act on reports; removal hides content', async () => {
    const a = await signUp();
    const b = await signUp();
    const mod = await signUpWithRole('moderator');
    const id = (await newPost(a.c)).body.data.post.id;
    await b.c.post('/api/community/reports').send({ contentType: 'post', contentId: id, reason: 'harassment' });

    expect((await b.c.get('/api/community/reports')).status).toBe(403);
    const list = await mod.c.get('/api/community/reports');
    expect(list.body.data.reports).toHaveLength(1);
    const rid = list.body.data.reports[0].id;
    expect((await b.c.patch(`/api/community/reports/${rid}`).send({ action: 'remove' })).status).toBe(403);

    expect((await mod.c.patch(`/api/community/reports/${rid}`).send({ action: 'remove' })).status).toBe(200);
    expect((await b.c.get('/api/community/posts')).body.data.posts).toHaveLength(0);
    expect((await a.c.get(`/api/community/posts/${id}`)).status).toBe(404);
    expect((await CommunityReport.findById(rid)).status).toBe('resolved');
  });

  it('dismissing a report keeps content visible', async () => {
    const a = await signUp();
    const b = await signUp();
    const mod = await signUpWithRole('moderator');
    const id = (await newPost(a.c)).body.data.post.id;
    await b.c.post('/api/community/reports').send({ contentType: 'post', contentId: id, reason: 'other' });
    const rid = (await mod.c.get('/api/community/reports')).body.data.reports[0].id;
    await mod.c.patch(`/api/community/reports/${rid}`).send({ action: 'dismiss' });
    expect((await b.c.get('/api/community/posts')).body.data.posts).toHaveLength(1);
    expect((await CommunityReport.findById(rid)).status).toBe('dismissed');
  });
});

describe('resources & bookmarks', () => {
  it('lists public resources with sources, supports search and bookmarks', async () => {
    await seedReferenceContent();
    const anon = await client().get('/api/resources?q=sleep');
    expect(anon.status).toBe(200);
    expect(anon.body.data.resources.length).toBeGreaterThan(0);
    expect(anon.body.data.resources.every((r) => r.sourceUrl.startsWith('https://') && r.reviewDate)).toBe(true);

    const { c } = await signUp();
    const id = (await c.get('/api/resources')).body.data.resources[0].id;
    expect((await c.post(`/api/resources/${id}/bookmark`).send()).status).toBe(201);
    expect((await c.get('/api/resources/bookmarks')).body.data.resources).toHaveLength(1);
    expect((await c.get(`/api/resources/${id}`)).body.data.resource.bookmarked).toBe(true);
    await c.delete(`/api/resources/${id}/bookmark`);
    expect((await c.get('/api/resources/bookmarks')).body.data.resources).toHaveLength(0);
    expect((await client().post(`/api/resources/${id}/bookmark`).send()).status).toBe(401);
    expect((await c.get('/api/resources?category=nope')).status).toBe(400);
  });
});

describe('telehealth', () => {
  it('shows an honest empty state when nothing is configured', async () => {
    const { c } = await signUp();
    const res = await c.get('/api/telehealth/providers');
    expect(res.body.data.configured).toBe(false);
    expect(res.body.data.providers).toEqual([]);
  });

  it('only admins can add providers; only verified ones are listed; http links are rejected', async () => {
    const user = await signUp();
    const admin = await signUpWithRole('admin');
    const p = { name: 'Example Clinic', specialty: 'Endocrinology', description: 'Synthetic test listing only.', bookingUrl: 'https://clinic.example.test/book' };
    expect((await user.c.post('/api/telehealth/providers').send(p)).status).toBe(403);
    expect((await admin.c.post('/api/telehealth/providers').send({ ...p, bookingUrl: 'http://insecure.test' })).status).toBe(400);
    await admin.c.post('/api/telehealth/providers').send(p); // unverified
    await admin.c.post('/api/telehealth/providers').send({ ...p, name: 'Verified Clinic', verificationStatus: 'verified' });
    const list = (await user.c.get('/api/telehealth/providers')).body.data;
    expect(list.providers.map((x) => x.name)).toEqual(['Verified Clinic']);
    expect(list.configured).toBe(true);
    expect(await TelehealthProvider.countDocuments()).toBe(2);
  });
});

describe('account deletion', () => {
  it('requires the password and removes the user and all associated data', async () => {
    await seedReferenceContent();
    const a = await signUp();
    const b = await signUp();
    await a.c.post('/api/cycles').send({ startDate: isoDaysAgo(10), endDate: isoDaysAgo(6) });
    await a.c.post('/api/symptoms').send({ category: 'mood', severity: 2, recordedAt: new Date().toISOString() });
    const resId = (await a.c.get('/api/resources')).body.data.resources[0].id;
    await a.c.post(`/api/resources/${resId}/bookmark`).send();
    const recId = (await a.c.get('/api/recommendations')).body.data.recommendations[0].id;
    await a.c.post(`/api/recommendations/${recId}/save`).send();
    const postId = (await newPost(a.c)).body.data.post.id;
    const bPost = (await newPost(b.c)).body.data.post.id;
    await a.c.post(`/api/community/posts/${bPost}/comments`).send({ content: 'my comment' });
    await a.c.post(`/api/community/posts/${bPost}/reactions`).send({ type: 'hug' });
    await b.c.post(`/api/community/posts/${postId}/comments`).send({ content: 'reply to a' });

    expect((await a.c.delete('/api/users/me').send({ password: 'Wrong-pass-123' })).status).toBe(401);
    expect(await User.findById(a.user.id)).not.toBeNull();

    const del = await a.c.delete('/api/users/me').send({ password: a.body.password });
    expect(del.status).toBe(200);

    expect(await User.findById(a.user.id)).toBeNull();
    for (const M of [CycleRecord, SymptomRecord, Bookmark, UserRecommendation]) {
      expect(await M.countDocuments({ [M === Bookmark || M === UserRecommendation ? 'user' : 'user']: a.user.id })).toBe(0);
    }
    expect(await CommunityPost.countDocuments({ author: a.user.id })).toBe(0);
    expect(await CommunityComment.countDocuments({ author: a.user.id })).toBe(0);
    expect(await CommunityReaction.countDocuments({ user: a.user.id })).toBe(0);
    expect(await CommunityComment.countDocuments({ post: postId })).toBe(0);
    // other user's data is untouched
    expect(await CommunityPost.findById(bPost)).not.toBeNull();
    expect(await EducationalResource.countDocuments()).toBeGreaterThan(0);
    expect((await a.c.get('/api/auth/me')).status).toBe(401);
  });
});
