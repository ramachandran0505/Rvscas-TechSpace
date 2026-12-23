const path = require('node:path');
const dotenv = require('dotenv');
dotenv.config({ path: path.join(__dirname, '.env.local') });
dotenv.config({ path: path.join(__dirname, '.env') });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const M = require('./models');

const d = (s) => new Date(s);

const data = {
  projects: [
    { title: 'Smart Library Management', description: 'Digital catalogue, issue/return tracking and overdue reminders for the college library with QR-based book scanning.', category: 'Web', techStack: ['React', 'Node.js', 'MongoDB'], team: ['Student A', 'Student B'], guide: 'Dr. Guide One', batch: '2024-26', type: 'Major', githubUrl: 'https://github.com/', featured: true },
    { title: 'Face Recognition Attendance', description: 'Marks class attendance automatically from a classroom camera feed using face embeddings, with a faculty dashboard.', category: 'AI/ML', techStack: ['Python', 'OpenCV', 'Flask'], team: ['Student C', 'Student D'], guide: 'Dr. Guide Two', batch: '2024-26', type: 'Major', featured: true },
    { title: 'Campus Food Delivery App', description: 'Pre-order canteen food, skip the queue and pay with UPI. Includes a vendor panel for managing the menu.', category: 'Mobile', techStack: ['Flutter', 'Firebase'], team: ['Student E'], guide: 'Prof. Guide Three', batch: '2025-27', type: 'Mini', featured: true },
    { title: 'Smart Irrigation Monitor', description: 'Soil-moisture sensors with ESP32 trigger a pump automatically and push live readings to a web dashboard.', category: 'IoT', techStack: ['ESP32', 'MQTT', 'React'], team: ['Student F', 'Student G'], guide: 'Dr. Guide Two', batch: '2024-26', type: 'Mini' },
    { title: 'Phishing URL Detector', description: 'Browser extension that scores a URL using lexical and host-based features and warns users in real time.', category: 'Cybersecurity', techStack: ['JavaScript', 'Python', 'scikit-learn'], team: ['Student H'], guide: 'Prof. Guide Four', batch: '2025-27', type: 'Mini' },
    { title: 'Student Placement Analytics', description: 'Interactive dashboards on placement trends, packages and skill demand for the department.', category: 'Data Science', techStack: ['Python', 'Pandas', 'Power BI'], team: ['Student I', 'Student J'], guide: 'Dr. Guide One', batch: '2024-26', type: 'Major' },
    { title: 'Certificate Verification on Blockchain', description: 'Tamper-proof verification of department certificates using a simple Ethereum smart contract.', category: 'Blockchain', techStack: ['Solidity', 'React', 'Web3.js'], team: ['Student K'], guide: 'Prof. Guide Four', batch: '2025-27', type: 'Mini' },
    { title: 'Cloud Lab Resource Scheduler', description: 'Book computing-lab systems and cloud credits by slot, with automatic conflict detection.', category: 'Cloud', techStack: ['Node.js', 'AWS', 'PostgreSQL'], team: ['Student L', 'Student M'], guide: 'Dr. Guide Two', batch: '2024-26', type: 'Major' },
  ],
  apps: [
    { name: 'StudyMate', tagline: 'Your smart study partner', description: 'Notes, timetable and exam countdown in one place.', developers: ['Student A'], rating: 4.6, downloads: '1K+', playStoreUrl: 'https://play.google.com/' },
    { name: 'HealthTracker', tagline: 'Track your health better', description: 'Daily water, steps and sleep tracking with weekly insights.', developers: ['Student E'], rating: 4.7, downloads: '500+', playStoreUrl: 'https://play.google.com/' },
    { name: 'TaskNova', tagline: 'Organise. Plan. Achieve.', description: 'A clean to-do and project planner for students.', developers: ['Student C', 'Student D'], rating: 4.5, downloads: '5K+', playStoreUrl: 'https://play.google.com/' },
  ],
  events: [
    { title: 'MERN Stack Workshop', description: 'Two-day hands-on workshop building a full-stack app from scratch.', type: 'Workshop', date: d('2026-12-10'), venue: 'MCA Computing Lab' },
    { title: 'MCA 2026 Batch Orientation', description: 'Welcome session for the new batch: curriculum, labs and opportunities.', type: 'Orientation', date: d('2026-12-02'), venue: 'Seminar Hall' },
    { title: 'Tech Space Hackathon 24h', description: 'Build a working prototype in 24 hours. Teams of up to 4.', type: 'Hackathon', date: d('2027-01-20'), venue: 'Main Auditorium', registrationUrl: 'https://example.com/register' },
    { title: 'Guest Lecture: Cloud Careers', description: 'Industry speaker on cloud and DevOps career paths.', type: 'Guest Lecture', date: d('2026-09-15'), venue: 'Seminar Hall' },
  ],
  achievements: [
    { title: 'Winners, Inter-College Hackathon', description: 'First place for the Smart Irrigation Monitor prototype.', category: 'Hackathon', winners: ['Student F', 'Student G'], date: d('2026-03-12') },
    { title: 'Paper published in IJCA', description: 'Research paper on lightweight phishing detection.', category: 'Publication', winners: ['Student H', 'Prof. Guide Four'], date: d('2026-05-04') },
    { title: 'AWS Cloud Practitioner Certified', description: 'Ten students cleared the certification this semester.', category: 'Certification', winners: ['MCA 2024-26 batch'], date: d('2026-08-21') },
  ],
  faculty: [
    {
      name: 'Dr. P. Navaneetham',
      designation: 'Director',
      qualification: 'M.Sc., M.Phil., Ph.D.',
      specialization: 'Image Processing',
      email: 'director_scs@rvsgroup.com',
      phone: '9865370999',
      order: 1,
    },
    {
      name: 'Dr. G. Purusothaman',
      designation: 'Associate Professor and Head - MCA',
      qualification: 'M.Sc.(IT), PGDE-com., M.Phil.(CS), Ph.D.(CS)',
      specialization: 'Data mining',
      email: 'purusothaman@rvsgroup.com',
      phone: '9952646133',
      order: 2,
    },
    {
      name: 'Mrs. Swathy K',
      designation: 'Assistant Professor',
      qualification: 'B.Tech(IT), MCA.',
      specialization: 'Full stack (MERN)',
      email: 'swathy@rvsgroup.com',
      phone: '9842386383',
      order: 3,
    },
    {
      name: 'Mr. L. Velava',
      designation: 'Assistant Professor (MCA)',
      qualification: 'MCA.',
      specialization: 'Business Analytics, Cybersecurity, Google IT Support, Data Science',
      email: 'velava@rvsgroup.com',
      phone: '+91 82208 03380',
      order: 4,
    },
    {
      name: 'Mr. K. Jegan',
      designation: 'Assistant Professor (MCA)',
      qualification: 'MCA.',
      specialization: 'Full-stack Development (JavaScript, CSS, HTML5)',
      email: 'jegankarthi@rvsgroup.com',
      phone: '+91 95784 03906',
      order: 5,
    },
  ],
  alumni: [
    { name: 'Alumnus One', batch: '2021-23', company: 'Tech Company', role: 'Software Engineer', story: 'The department projects and hackathons gave me the confidence to crack my first interview.' },
    { name: 'Alumna Two', batch: '2020-22', company: 'Startup', role: 'Full-Stack Developer', story: 'I built my startup idea as my final-year project and kept going after college.' },
  ],
  feedback: [
    { name: 'Priya S.', batch: 'MCA 2024-26', rating: 5, message: 'Excellent department with great learning opportunities and supportive faculty.', approved: true },
    { name: 'Rahul K.', batch: 'MCA 2025-27', rating: 5, message: 'Projects and workshops are truly amazing. The labs are always available.', approved: true },
    { name: 'Sneha R.', batch: 'MCA 2024-26', rating: 4, message: 'Great mentoring for projects. Would love more industry talks.', approved: true },
  ],
  ideas: [
    { title: 'Bus Tracking for Students', problem: 'Students do not know where the college bus is during the morning commute.', solution: 'Driver app sends GPS location; students see the live bus on a map.', domain: 'Mobile', techStack: ['Flutter', 'Firebase'], submittedBy: 'Student N', email: 'student.n@example.com', batch: '2025-27', status: 'Under Review' },
    { title: 'AI Resume Reviewer', problem: 'Freshers submit weak resumes and miss interview calls.', solution: 'Upload a resume and get structured improvement suggestions.', domain: 'AI/ML', techStack: ['Python', 'React'], submittedBy: 'Student O', email: 'student.o@example.com', batch: '2025-27', status: 'Submitted' },
  ],
};

async function seed({ reset = true } = {}) {
  if (reset) {
    await Promise.all(Object.values(M).filter((m) => m !== M.Admin).map((m) => m.deleteMany({})));
  }
  await M.Project.insertMany(data.projects);
  await M.App.insertMany(data.apps);
  await M.Event.insertMany(data.events);
  await M.Achievement.insertMany(data.achievements);
  await M.Faculty.insertMany(data.faculty);
  await M.Alumni.insertMany(data.alumni);
  await M.Feedback.insertMany(data.feedback);
  await M.Idea.insertMany(data.ideas);

  const email = (process.env.ADMIN_EMAIL || 'admin@rvscas.edu').toLowerCase();
  const password = process.env.ADMIN_PASSWORD || 'Admin@123';
  await M.Admin.findOneAndUpdate({ email }, { email, passwordHash: await bcrypt.hash(password, 10) }, { upsert: true });
  return { email, password };
}

module.exports = { seed };

if (require.main === module) {
  mongoose.connect(process.env.MONGO_URI)
    .then(() => seed())
    .then(({ email }) => { console.log(`Seeded sample data. Admin login: ${email}`); return mongoose.disconnect(); })
    .catch((e) => { console.error(e.message); process.exit(1); });
}
