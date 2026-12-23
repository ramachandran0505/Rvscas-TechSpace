const { Schema, model } = require('mongoose');

const url = required => ({
  type: String, trim: true, maxlength: 900, required,
  validate: {
    validator(value) {
      if (!value) return !required;
      try {
        const parsed = new URL(value);
        return parsed.protocol === 'https:' && !parsed.username && !parsed.password;
      } catch { return false; }
    },
    message: 'Enter a valid HTTPS link without embedded credentials.',
  },
});
const base = {
  title: { type: String, trim: true, required: true, maxlength: 150 },
  description: { type: String, trim: true, required: true, maxlength: 800 },
  published: { type: Boolean, default: false },
};
const learning = new Schema({
  ...base,
  category: { type: String, required: true, enum: ['Frontend','Backend','Databases','Mobile','Cloud','Placement','Certifications','Other'] },
  level: { type: String, required: true, enum: ['Beginner','Intermediate','Advanced','All levels'] },
  format: { type: String, required: true, enum: ['Guide','Video','Course','Practice','Documentation','Other'] },
  link: url(true),
}, { timestamps:true });
learning.index({ published:1, createdAt:-1 });
const journey = new Schema({
  ...base,
  date: { type:Date, required:true },
  category: { type:String, required:true, enum:['Department','Workshop','App launch','Research','Competition','Other'] },
  link: url(false),
}, { timestamps:true });
journey.index({ published:1, date:-1 });

module.exports = {
  learning: { model:model('LearningResource',learning), sort:{createdAt:-1}, moderated:true,
    fields:['title','description','category','level','format','link','published'] },
  journey: { model:model('Milestone',journey), sort:{date:-1,createdAt:-1}, moderated:true,
    fields:['title','description','category','date','link','published'] },
};
