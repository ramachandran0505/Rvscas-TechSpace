const mongoose = require('mongoose');
const requireAdmin = require('../middleware/auth');
const M = require('../models');
const { Schema } = mongoose;
const links = { projects: M.Project, apps: M.App, achievements: M.Achievement };
const text = (maxlength, required = false) => ({ type: String, trim: true, maxlength, required });
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const schema = new Schema({
  name: text(100, true), batch: text(40, true), headline: text(90, true), bio: text(800, true),
  slug: { ...text(60, true), unique: true, match: slugPattern },
  photo: text(500), github: text(300), linkedin: text(300), portfolio: text(500),
  skills: [text(40, true)],
  ...Object.fromEntries(Object.entries(links).map(([key, model]) =>
    [key, [{ type: Schema.Types.ObjectId, ref: model.modelName }]])),
  published: { type: Boolean, default: false },
  consentAt: Date, approvedBy: String,
}, { timestamps: true, optimisticConcurrency: true });
schema.index({ published: 1, name: 1 });
const Student = mongoose.model('Student', schema);
const visible = { published:true, consentAt: { $type: 'date' } };
const isId = v => typeof v === 'string' && /^[0-9a-f]{24}$/i.test(v);

function validURL(value, host) {
  try {
    const u = new URL(value);
    return u.protocol === 'https:' && !u.username && !u.password &&
      (!host || [host, 'www.' + host].includes(u.hostname));
  } catch { return false; }
}

async function readProfile(doc, body) {
  for (const key of ['name','batch','headline','bio','slug','photo','github','linkedin','portfolio']) {
    doc[key] = typeof body[key] === 'string' ? body[key].trim() : '';
  }
  doc.slug = doc.slug.toLowerCase();
  for (const key of ['github','linkedin','portfolio','photo']) {
    const host = { github:'github.com', linkedin:'linkedin.com' }[key];
    if (doc[key] && !validURL(doc[key], host)) return 'Invalid HTTPS link for ' + key;
  }
  if (!Array.isArray(body.skills) || body.skills.length > 20 ||
      body.skills.some(s => typeof s !== 'string')) return 'Enter up to 20 skills.';
  doc.skills = [...new Set(body.skills.map(s => s.trim()).filter(Boolean))];
  for (const [key, model] of Object.entries(links)) {
    const ids = body[key] ?? [];
    if (!Array.isArray(ids) || ids.length > 50 || !ids.every(isId) ||
        (ids.length && await model.countDocuments({ _id: { $in: ids } }) !== ids.length))
      return 'Check selected ' + key + '.';
    doc[key] = ids;
  }
  if (body.publish === true && body.consent !== true) return 'Student consent is required.';
}

module.exports = (router, wrap) => {
  const privateCache = (req,res,next) => { res.set('Cache-Control','private, no-store'); next(); };
  router.use('/students', privateCache);
  router.get('/students', wrap(async (req,res) => {
    const filter = { ...visible };
    if (req.query.project !== undefined) {
      if (!isId(req.query.project)) return res.status(400).json({message:'Invalid project.'});
      filter.projects = req.query.project;
    }
    res.json(await Student.find(filter).select('name batch slug headline photo skills').sort({name:1}).lean());
  }));
  router.get('/students/:slug', wrap(async (req,res) => {
    const doc = await Student.findOne({ ...visible, slug:req.params.slug })
      .select('name batch slug headline photo skills bio github linkedin portfolio projects apps achievements')
      .populate('projects','title category').populate('apps','name playStoreUrl demoUrl')
      .populate('achievements','title category').lean();
    if (!doc) return res.status(404).json({ message:'This profile is unavailable.' });
    res.json(doc);
  }));
  router.use('/admin/students', privateCache, requireAdmin);
  router.get('/admin/students', wrap(async (req,res) => {
    res.json(await Student.find().sort({name:1}).lean());
  }));
  const save = wrap(async (req,res) => {
    const body = req.body || {};
    const doc = req.params.id ? await Student.findById(req.params.id) : new Student();
    if (!doc) return res.sendStatus(404);
    if (!doc.isNew && body.version !== doc.__v)
      return res.status(409).json({message:'Profile changed. Refresh before editing.'});
    const error = await readProfile(doc, body);
    if (error) return res.status(400).json({message:error});
    if (await Student.exists({ slug: doc.slug, _id: { $ne: doc._id } }))
      return res.status(409).json({message:'That profile URL is taken.'});
    doc.published = body.publish === true && body.consent === true;
    doc.consentAt = doc.published ? new Date() : undefined;
    doc.approvedBy = doc.published ? req.admin.id : undefined;
    try { await doc.save(); }
    catch (err) {
      if (err.code === 11000) return res.status(409).json({message:'That profile URL is taken.'});
      if (err.name === 'VersionError') return res.status(409).json({message:'Refresh before editing.'});
      throw err;
    }
    res.json(doc);
  });
  router.post('/admin/students',save);
  router.put('/admin/students/:id',save);
  router.patch('/admin/students/:id/withdraw',wrap(async (req,res) => {
    const result = await Student.updateOne({_id:req.params.id}, {
      $set:{published:false}, $unset:{consentAt:1,approvedBy:1}, $inc:{__v:1},
    });
    if (!result.matchedCount) return res.sendStatus(404);
    res.json({ok:true});
  }));
  router.delete('/admin/students/:id',wrap(async (req,res) => {
    await Student.deleteOne({_id:req.params.id});
    res.json({ok:true});
  }));
};
