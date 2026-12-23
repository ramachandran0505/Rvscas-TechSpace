const mongoose = require('mongoose');
const M = require('../models');
const resources = require('../models/learning');
const requireAdmin = require('../middleware/auth');

const day = 86400000;
const offset = 330 * 60000;
function midnight(value) {
  if (typeof value !== 'string' || !/^20\d\d-\d\d-\d\d$/.test(value)) return NaN;
  const utc = Date.parse(value + 'T00:00:00Z');
  return Number.isFinite(utc) && new Date(utc).toISOString().slice(0,10) === value ? utc - offset : NaN;
}

module.exports = (router, wrap) => {
  router.get('/admin/analytics', requireAdmin, wrap(async (req,res) => {
    res.set('Cache-Control','private, no-store');
    const {from,to} = req.query;
    const start = midnight(from);
    const end = midnight(to) + day;
    const days = (end - start) / day;
    const now = Date.now();
    if (!Number.isInteger(days) || days < 1 || days > 366 || end-day > now)
      return res.status(400).json({message:'Select 1–366 calendar days ending today or earlier (IST).'});
    const lower = new Date(start - days * day);
    const upper = new Date(end);
    // Aggregate both time windows together. Only dates and counts leave MongoDB.
    async function activity(model, field='createdAt') {
      const match = { $match:{ [field]:{ $gte: lower, $lt: upper } } };
      const pipeline = field === 'createdAt' ? [match] : [
        match, { $project:{ 'participants.joinedAt':1 } },
        { $unwind:'$participants' }, match,
      ];
      pipeline.push({ $group:{
        _id:{ $dateToString:{ date:'$'+field, format:'%Y-%m-%d', timezone:'Asia/Kolkata' } },
        count:{ $sum:1 },
      } });
      const counts = await model.aggregate(pipeline);
      const totals = {current:0,previous:0};
      for (const row of counts) {
        if (row._id < from) totals.previous += row.count;
        else {
          totals.current += row.count;
          totals[row._id] = row.count;
        }
      }
      return totals;
    }
    const series = await Promise.all([
      activity(M.Project), activity(M.Idea), activity(M.Event,'participants.joinedAt'),
      activity(M.Feedback), activity(M.WebsiteSuggestion), activity(M.App),
      activity(M.Event), activity(M.Achievement),
    ]);
    const names = ['projects','ideas','registrations','reviews','suggestions','apps','events','achievements'];
    const totals = Object.fromEntries(names.map((name,i) => [name, {
      current:series[i].current,previous:series[i].previous,
    }]));
    const daily = Array.from({length:days},(_,i)=>{
      const date = new Date(start+offset+i*day).toISOString().slice(0,10);
      return {date,...Object.fromEntries(names.map((name,j)=>[name,series[j][date] || 0]))};
    });
    const [ideas,reviews,students,learning,journey] = await Promise.all([
      M.Idea.countDocuments({ status:'Submitted' }),
      M.Feedback.countDocuments({ approved:false }),
      mongoose.model('Student').countDocuments({ published:false }),
      resources.learning.model.countDocuments({ published:false }),
      resources.journey.model.countDocuments({ published:false }),
    ]);
    res.json({from,to,generatedAt:new Date(now),totals,daily,queue:{ideas,reviews,students,learning,journey}});
  }));
};
