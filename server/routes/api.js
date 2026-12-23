const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const rateLimit = require('express-rate-limit');
const requireAdmin = require('../middleware/auth');
const M = require('../models');

const router = express.Router();

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const publicCache = (req, res, next) => {
  res.set('Cache-Control', 'public, max-age=0, must-revalidate');
  next();
};

const pick = (obj, keys) => {
  const out = {};
  const src = obj && typeof obj === 'object' ? obj : {};
  for (const k of keys) {
    if (src[k] !== undefined) out[k] = src[k];
  }
  return out;
};

const readLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many requests, please try again shortly' },
});
router.use(readLimiter);

function checkSchedule(req, res, next) {
  const { startTime, endTime } = req.body || {};
  if (startTime === undefined && endTime === undefined) return next();
  if (startTime === null && endTime === null) return next();
  const valid = v => typeof v === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(v);
  if (!valid(startTime) || !valid(endTime) || endTime <= startTime) {
    return res.status(400).json({ message: 'Enter a valid start and later end time on the same day.' });
  }
  next();
}
router.post('/events', requireAdmin, checkSchedule);
router.put('/events/:id', requireAdmin, checkSchedule);

// ---------- Auth ----------
const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20, message: { message: 'Too many attempts, try later' } });

router.post('/auth/login', loginLimiter, wrap(async (req, res) => {
  const { email, password } = req.body || {};
  const admin = await M.Admin.findOne({ email: String(email || '').trim().toLowerCase() });
  if (!admin || !(await bcrypt.compare(String(password || ''), admin.passwordHash))) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }
  const token = jwt.sign({ id: admin._id, email: admin.email }, process.env.JWT_SECRET, { expiresIn: '8h' });
  res.json({ token, email: admin.email });
}));

// ---------- Generic content CRUD (public read, admin write) ----------
const content = {
  ...require('../models/learning'),
  projects: {
    model: M.Project,
    sort: { featured: -1, createdAt: -1 },
    fields: ['title', 'description', 'category', 'techStack', 'team', 'guide', 'batch', 'type', 'githubUrl', 'demoUrl', 'image', 'featured'],
  },
  apps: {
    model: M.App,
    sort: { createdAt: -1 },
    fields: ['name', 'tagline', 'description', 'icon', 'developers', 'rating', 'downloads', 'playStoreUrl', 'demoUrl'],
  },
  events: {
    model: M.Event,
    sort: { date: -1 },
    fields: ['title', 'description', 'type', 'date', 'startTime', 'endTime', 'capacity', 'deadline', 'venue', 'registrationUrl', 'image'],
  },
  achievements: {
    model: M.Achievement,
    sort: { date: -1 },
    fields: ['title', 'description', 'category', 'winners', 'date', 'image'],
  },
  faculty: {
    model: M.Faculty,
    sort: { order: 1, name: 1 },
    fields: ['name', 'designation', 'qualification', 'specialization', 'email', 'phone', 'order'],
  },
  alumni: {
    model: M.Alumni,
    sort: { createdAt: -1 },
    fields: ['name', 'batch', 'company', 'role', 'story', 'photo', 'linkedin'],
  },
};

for (const [path, { model, sort, fields, moderated }] of Object.entries(content)) {
  if (moderated) {
    router.get(`/admin/${path}`, requireAdmin, wrap(async (req, res) => {
      res.set('Cache-Control', 'private, no-store');
      res.json(await model.find().sort(sort).lean());
    }));
  }
  router.get(`/${path}`, publicCache, wrap(async (req, res) => {
    const filter = moderated ? { published: true } : {};
    if (path === 'projects') {
      const { category, batch, type, q, featured } = req.query;
      if (category && category !== 'All') filter.category = String(category);
      if (batch) filter.batch = String(batch);
      if (type) filter.type = String(type);
      if (featured === 'true') filter.featured = true;
      if (q) {
        const rx = new RegExp(String(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
        filter.$or = [{ title: rx }, { description: rx }, { techStack: rx }];
      }
    }
    res.json(await model.find(filter).sort(sort).limit(500).lean());
  }));

  router.get(`/${path}/:id`, publicCache, wrap(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Not found' });
    }
    const doc = await model.findOne({ _id: req.params.id, ...(moderated ? {published:true} : {}) }).lean();
    if (!doc) return res.status(404).json({ message: 'Not found' });
    res.json(doc);
  }));

  router.post(`/${path}`, requireAdmin, wrap(async (req, res) => {
    res.status(201).json(await model.create(pick(req.body, fields)));
  }));

  router.put(`/${path}/:id`, requireAdmin, wrap(async (req, res) => {
    if (path === 'events') {
      const event = await model.findById(req.params.id);
      if (!event) return res.status(404).json({ message: 'Event not found' });
      event.set(pick(req.body, fields));
      try { await event.save(); }
      catch (err) {
        if (err.name !== 'VersionError') throw err;
        return res.status(409).json({ message: 'Event changed. Refresh and try again.' });
      }
      return res.json(event);
    }
    const doc = await model.findByIdAndUpdate(req.params.id, pick(req.body, fields), { new: true, runValidators: true });
    if (!doc) return res.status(404).json({ message: 'Not found' });
    res.json(doc);
  }));

  router.delete(`/${path}/:id`, requireAdmin, wrap(async (req, res) => {
    const doc = await model.findByIdAndDelete(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Not found' });
    res.json({ ok: true });
  }));
}

// ---------- Ideas ----------
const submitLimiter = rateLimit({ windowMs: 60 * 60 * 1000, max: 15, message: { message: 'Too many submissions, try later' } });
const trackLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 40, message: { message: 'Too many tracking attempts, try later' } });

router.post('/ideas', submitLimiter, wrap(async (req, res) => {
  const { title, problem, solution, domain, techStack, submittedBy, email, batch } = req.body || {};
  const idea = await M.Idea.create({ title, problem, solution, domain, techStack, submittedBy, email, batch });
  res.status(201).json({ ok: true, id: idea._id });
}));

// Public tracking: only needs the idea id (given to student after submit) + email
router.get('/ideas/track/:id', trackLimiter, wrap(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ message: 'No idea found for this ID and email' });
  }
  const idea = await M.Idea.findById(req.params.id).lean();
  if (!idea || idea.email !== String(req.query.email || '').trim().toLowerCase()) {
    return res.status(404).json({ message: 'No idea found for this ID and email' });
  }
  res.json({ title: idea.title, status: idea.status, adminNote: idea.adminNote, updatedAt: idea.updatedAt });
}));

router.get('/ideas', requireAdmin, wrap(async (req, res) => {
  res.set('Cache-Control', 'private, no-store');
  const filter = req.query.status ? { status: String(req.query.status) } : {};
  res.json(await M.Idea.find(filter).sort({ createdAt: -1 }).limit(1000).lean());
}));

router.patch('/ideas/:id', requireAdmin, wrap(async (req, res) => {
  const { status, adminNote } = req.body || {};
  const update = {};
  if (status !== undefined) update.status = status;
  if (adminNote !== undefined) update.adminNote = adminNote;
  const doc = await M.Idea.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true });
  if (!doc) return res.status(404).json({ message: 'Not found' });
  res.json(doc);
}));

router.delete('/ideas/:id', requireAdmin, wrap(async (req, res) => {
  const doc = await M.Idea.findByIdAndDelete(req.params.id);
  if (!doc) return res.status(404).json({ message: 'Not found' });
  res.json({ ok: true });
}));

// Private suggestions stay outside the public review moderation workflow.
router.post('/website-feedback', submitLimiter, wrap(async (req, res) => {
  const { category, message } = req.body || {};
  if (typeof category !== 'string' || typeof message !== 'string') {
    return res.status(400).json({ message: 'Choose a topic and enter your suggestion.' });
  }
  const item = new M.WebsiteSuggestion({ category, message });
  if (item.validateSync()) return res.status(400).json({ message: 'Choose a valid topic and enter 10–1,000 characters.' });
  await item.save();
  res.status(201).json({ submitted: true });
}));

router.get('/admin/website-feedback', requireAdmin, wrap(async (req, res) => {
  res.set('Cache-Control', 'private, no-store');
  res.json(await M.WebsiteSuggestion.find().sort({ createdAt: -1 }).limit(250).lean());
}));

// ---------- Feedback ----------
router.get('/feedback', publicCache, wrap(async (req, res) => {
  const [items, stats] = await Promise.all([
    M.Feedback.find({ approved: true }).sort({ createdAt: -1 }).limit(100).lean(),
    M.Feedback.aggregate([
      { $match: { approved: true } },
      { $group: { _id: null, average: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]),
  ]);
  const summary = stats[0] || { average: 0, count: 0 };
  res.json({
    average: Math.round((summary.average || 0) * 10) / 10,
    count: summary.count || 0,
    items,
  });
}));

router.post('/feedback', submitLimiter, wrap(async (req, res) => {
  const { name, batch, rating, message } = req.body || {};
  await M.Feedback.create({ name, batch, rating, message, approved: false });
  res.status(201).json({ ok: true });
}));

router.get('/admin/feedback', requireAdmin, wrap(async (req, res) => {
  res.set('Cache-Control', 'private, no-store');
  res.json(await M.Feedback.find().sort({ createdAt: -1 }).limit(1000).lean());
}));

router.patch('/feedback/:id', requireAdmin, wrap(async (req, res) => {
  const doc = await M.Feedback.findByIdAndUpdate(
    req.params.id,
    { approved: Boolean(req.body?.approved) },
    { new: true }
  );
  if (!doc) return res.status(404).json({ message: 'Not found' });
  res.json(doc);
}));

router.delete('/feedback/:id', requireAdmin, wrap(async (req, res) => {
  const doc = await M.Feedback.findByIdAndDelete(req.params.id);
  if (!doc) return res.status(404).json({ message: 'Not found' });
  res.json({ ok: true });
}));

const campus = require('./campus');
campus.install(router, wrap, submitLimiter);
require('./students')(router, wrap);
require('./analytics')(router, wrap);

// ---------- Stats ----------
router.get('/stats', publicCache, wrap(async (req, res) => {
  const [projects, apps, awards, events, faculty, alumni, spotlight] = await Promise.all([
    M.Project.countDocuments(), M.App.countDocuments(), M.Achievement.countDocuments(),
    M.Event.countDocuments(), M.Faculty.countDocuments(), M.Alumni.countDocuments(), campus.spotlight(),
  ]);
  res.json({ projects, apps, awards, events, faculty, alumni, spotlight });
}));

router.get('/admin/stats', requireAdmin, wrap(async (req, res) => {
  res.set('Cache-Control', 'private, no-store');
  const [projects, apps, ideas, pendingIdeas, feedback, pendingFeedback, awards, events, attendance] = await Promise.all([
    M.Project.countDocuments(), M.App.countDocuments(), M.Idea.countDocuments(),
    M.Idea.countDocuments({ status: 'Submitted' }), M.Feedback.countDocuments(),
    M.Feedback.countDocuments({ approved: false }), M.Achievement.countDocuments(), M.Event.countDocuments(),
    M.Event.aggregate([{ $group: { _id: null, total: { $sum: '$registered' } } }]),
  ]);
  const byCategory = await M.Project.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }, { $sort: { count: -1 } }]);
  const byStatus = await M.Idea.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]);
  const since = new Date();
  since.setMonth(since.getMonth() - 5);
  since.setDate(1);
  since.setHours(0, 0, 0, 0);
  const monthly = await M.Idea.aggregate([
    { $match: { createdAt: { $gte: since } } },
    { $group: { _id: { y: { $year: '$createdAt' }, m: { $month: '$createdAt' } }, count: { $sum: 1 } } },
  ]);
  res.json({ projects, apps, ideas, pendingIdeas, feedback, pendingFeedback, awards, events, registrations: attendance[0]?.total || 0, byCategory, byStatus, monthly });
}));

module.exports = router;
