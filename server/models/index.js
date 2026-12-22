const mongoose = require('mongoose');
const { Schema, model } = mongoose;

const opts = { timestamps: true };
const EMAIL_RX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SAFE_URL_RX = /^(https?:\/\/[^\s]+|\/[^\s]*)$/i;

const safeUrlField = (maxlength = 500) => ({
  type: String,
  trim: true,
  maxlength,
  validate: {
    validator: (v) => !v || SAFE_URL_RX.test(v),
    message: 'URL must start with https://, http://, or /',
  },
});

const emailField = (required = false, extra = {}) => ({
  type: String,
  required,
  trim: true,
  lowercase: true,
  maxlength: 150,
  validate: {
    validator: (v) => !v || EMAIL_RX.test(v),
    message: 'Please provide a valid email address',
  },
  ...extra,
});

const projectSchema = new Schema({
  title: { type: String, required: true, trim: true, maxlength: 160 },
  description: { type: String, required: true, trim: true, maxlength: 5000 },
  category: { type: String, enum: ['Web', 'Mobile', 'AI/ML', 'IoT', 'Cloud', 'Cybersecurity', 'Data Science', 'Blockchain', 'Other'], default: 'Web' },
  techStack: [{ type: String, trim: true, maxlength: 60 }],
  team: [{ type: String, trim: true, maxlength: 100 }],
  guide: { type: String, trim: true, maxlength: 120 },
  batch: { type: String, trim: true, maxlength: 40 },
  type: { type: String, enum: ['Mini', 'Major'], default: 'Mini' },
  githubUrl: safeUrlField(),
  demoUrl: safeUrlField(),
  image: safeUrlField(),
  featured: { type: Boolean, default: false },
}, opts);
projectSchema.index({ featured: -1, createdAt: -1 });
projectSchema.index({ category: 1, batch: 1, type: 1 });
const Project = model('Project', projectSchema);

const appSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  tagline: { type: String, trim: true, maxlength: 200 },
  description: { type: String, trim: true, maxlength: 3000 },
  icon: safeUrlField(),
  developers: [{ type: String, trim: true, maxlength: 100 }],
  rating: { type: Number, min: 0, max: 5, default: 0 },
  downloads: { type: String, trim: true, maxlength: 40 },
  playStoreUrl: safeUrlField(),
  demoUrl: safeUrlField(),
}, opts);
appSchema.index({ createdAt: -1 });
const App = model('App', appSchema);

const MonthlyProject = model('MonthlyProject', new Schema({
  _id: String, // YYYY-MM in India
  project: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
  reason: { type: String, required: true, maxlength: 240, trim: true },
}, opts));

const eventSchema = new Schema({
  capacity: { type: Number, min: 1, max: 2000, validate: v => v == null || Number.isInteger(v) },
  deadline: { type: String, default: '' },
  closesAt: Date,
  registered: { type: Number, default: 0 },
  participants: {
    type: [new Schema({ name: String, email: String, joinedAt: Date }, { _id: false })],
    select: false,
    default: undefined,
  },
  startTime: { type: String, match: /^(?:[01]\d|2[0-3]):[0-5]\d$/ },
  endTime: { type: String, match: /^(?:[01]\d|2[0-3]):[0-5]\d$/ },
  title: { type: String, required: true, trim: true, maxlength: 160 },
  description: { type: String, trim: true, maxlength: 3000 },
  type: { type: String, enum: ['Hackathon', 'Workshop', 'Guest Lecture', 'Orientation', 'Other'], default: 'Workshop' },
  date: { type: Date, required: true },
  venue: { type: String, trim: true, maxlength: 200 },
  registrationUrl: safeUrlField(),
  image: safeUrlField(),
}, opts);
eventSchema.set('optimisticConcurrency', true);
eventSchema.pre('validate', function () {
  if (this.capacity == null) {
    if (this.registered) this.invalidate('capacity', 'Keep at least one seat per existing registration.');
    if (this.deadline) this.invalidate('deadline', 'Enter capacity or clear the deadline.');
    this.closesAt = undefined;
    return;
  }
  if (this.registrationUrl) this.invalidate('registrationUrl', 'Clear the external link before using internal seats.');
  if (this.capacity < this.registered) this.invalidate('capacity', 'Capacity is below the registered count.');
  const value = this.deadline || '';
  const cutoff = Date.parse(value + ':00+05:30');
  const day = this.date?.toISOString().slice(0,10);
  const latest = this.startTime ? Date.parse(day + 'T' + this.startTime + ':00+05:30')
    : Date.parse(day + 'T00:00:00+05:30') + 86400000;
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value) || !Number.isFinite(cutoff) ||
      new Date(cutoff + 330 * 60000).toISOString().slice(0,16) !== value || cutoff > latest) {
    this.invalidate('deadline', 'Choose an IST deadline no later than the event start or the end of its date.');
  } else this.closesAt = new Date(cutoff);
});
eventSchema.index({ date: -1 });
const Event = model('Event', eventSchema);

const achievementSchema = new Schema({
  title: { type: String, required: true, trim: true, maxlength: 160 },
  description: { type: String, trim: true, maxlength: 3000 },
  category: { type: String, enum: ['Hackathon', 'Publication', 'Certification', 'Award', 'Other'], default: 'Award' },
  winners: [{ type: String, trim: true, maxlength: 100 }],
  date: Date,
  image: safeUrlField(),
}, opts);
achievementSchema.index({ date: -1 });
const Achievement = model('Achievement', achievementSchema);

const facultySchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  designation: { type: String, trim: true, maxlength: 120 },
  qualification: { type: String, trim: true, maxlength: 120 },
  specialization: { type: String, trim: true, maxlength: 200 },
  email: emailField(false),
  phone: { type: String, trim: true, maxlength: 30 },
  order: { type: Number, default: 0 },
}, opts);
facultySchema.index({ order: 1, name: 1 });
const Faculty = model('Faculty', facultySchema);

const alumniSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  batch: { type: String, trim: true, maxlength: 40 },
  company: { type: String, trim: true, maxlength: 120 },
  role: { type: String, trim: true, maxlength: 120 },
  story: { type: String, trim: true, maxlength: 3000 },
  photo: safeUrlField(),
  linkedin: safeUrlField(),
}, opts);
alumniSchema.index({ createdAt: -1 });
const Alumni = model('Alumni', alumniSchema);

const ideaSchema = new Schema({
  title: { type: String, required: true, trim: true, maxlength: 150 },
  problem: { type: String, required: true, trim: true, maxlength: 3000 },
  solution: { type: String, trim: true, maxlength: 3000 },
  domain: { type: String, trim: true, maxlength: 60, default: 'Web' },
  techStack: [{ type: String, trim: true, maxlength: 60 }],
  submittedBy: { type: String, required: true, trim: true, maxlength: 100 },
  email: emailField(true),
  batch: { type: String, trim: true, maxlength: 40 },
  status: { type: String, enum: ['Submitted', 'Under Review', 'Approved', 'In Progress', 'Completed', 'Rejected'], default: 'Submitted' },
  adminNote: { type: String, trim: true, maxlength: 1000 },
}, opts);
ideaSchema.index({ status: 1, createdAt: -1 });
ideaSchema.index({ createdAt: -1 });
const Idea = model('Idea', ideaSchema);

const feedbackSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  batch: { type: String, trim: true, maxlength: 50 },
  rating: {
    type: Number,
    min: 1,
    max: 5,
    required: true,
    validate: { validator: Number.isInteger, message: 'Rating must be an integer between 1 and 5' },
  },
  message: { type: String, required: true, trim: true, maxlength: 1000 },
  approved: { type: Boolean, default: false },
}, opts);
feedbackSchema.index({ approved: 1, createdAt: -1 });
const Feedback = model('Feedback', feedbackSchema);

const Admin = model('Admin', new Schema({
  email: emailField(true, { unique: true }),
  passwordHash: { type: String, required: true },
}, opts));

const suggestionSchema = new Schema({
  category: { type: String, required: true, enum: ['Design', 'Mobile experience', 'Bug report', 'Feature request', 'Other'] },
  message: { type: String, trim: true, required: true, minlength: 10, maxlength: 1000 },
}, opts);
suggestionSchema.index({ createdAt: -1 });
const WebsiteSuggestion = model('WebsiteSuggestion', suggestionSchema);

module.exports = { MonthlyProject, WebsiteSuggestion, Project, App, Event, Achievement, Faculty, Alumni, Idea, Feedback, Admin };
