const M = require('../models');
const requireAdmin = require('../middleware/auth');
const idOK = id => typeof id === 'string' && /^[a-f\d]{24}$/i.test(id);
const monthOK = m => /^20\d\d-(0[1-9]|1[012])$/.test(m);
const currentMonth = () => new Date(Date.now() + 330 * 60000).toISOString().slice(0, 7);

async function spotlight(month = currentMonth()) {
  const choice = await M.MonthlyProject.findById(month).populate('project', 'title team guide techStack image').lean();
  return choice?.project ? choice : null;
}

function install(router, wrap, limiter) {
  router.get('/admin/monthly/:month', requireAdmin, wrap(async (req, res) => {
    if (!monthOK(req.params.month)) return res.sendStatus(400);
    res.set('Cache-Control', 'private, no-store').json({ choice: await spotlight(req.params.month) });
  }));
  router.put('/admin/monthly/:month', requireAdmin, wrap(async (req, res) => {
    const { month } = req.params;
    const { project, reason } = req.body || {};
    if (!monthOK(month) || !idOK(project) || typeof reason !== 'string' || !reason.trim() || reason.length > 240)
      return res.status(400).json({ message: 'Select a project and give a reason (1–240 characters).' });
    if (!await M.Project.exists({ _id: project })) return res.status(404).json({ message: 'Project not found.' });
    await M.MonthlyProject.updateOne({ _id: month }, { $set: { project, reason: reason.trim() } }, { upsert: true, runValidators: true });
    res.json({ ok: true });
  }));
  router.delete('/admin/monthly/:month', requireAdmin, wrap(async (req, res) => {
    if (!monthOK(req.params.month)) return res.sendStatus(400);
    await M.MonthlyProject.deleteOne({ _id: req.params.month });
    res.json({ ok: true });
  }));
  router.get('/admin/roster/:id', requireAdmin, wrap(async (req, res) => {
    if (!idOK(req.params.id)) return res.sendStatus(400);
    const event = await M.Event.findById(req.params.id).select('+participants').lean();
    if (!event) return res.sendStatus(404);
    res.set('Cache-Control', 'private, no-store').json(event.participants || []);
  }));
  router.post('/events/:id/register', limiter, wrap(async (req, res) => {
    const { id } = req.params;
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!idOK(id) || !name || name.length > 100 || email.length > 150 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      return res.status(400).json({ message: 'Enter your name and a valid email.' });
    // Check the deadline, duplicate and seat limit in the same document write.
    const updated = await M.Event.findOneAndUpdate({
      _id: id, 'participants.email': { $ne: email }, capacity: { $gt: 0 },
      $expr: { $and: [
        { $lt: [{ $ifNull: ['$registered', 0] }, '$capacity'] },
        { $gt: ['$closesAt', '$$NOW'] },
      ] },
    }, {
      $push: { participants: { name, email, joinedAt: new Date() } },
      $inc: { registered: 1, __v: 1 },
    }, { new: true, runValidators: true }).select('registered capacity');
    if (!updated) return res.status(409).json({ message: 'Registration is closed, full or already recorded for this email.' });
    res.status(201).json({ remaining: updated.capacity - updated.registered });
  }));
}
module.exports = { install, spotlight };
