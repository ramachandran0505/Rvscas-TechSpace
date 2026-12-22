# RVSCAS Tech Space

Innovation portal of the **Department of MCA, RVS College of Arts and Science**.
MERN stack: React (Vite) + Node/Express + MongoDB. Admin-only login, public idea and feedback forms.

## Pages

Home · Projects · Apps (Play Store) · Events · Achievements · Faculty · Alumni · Feedback · Submit Idea (with status tracker) · Admin (dashboard, ideas review, feedback approval, add/edit/delete for every section).

Theme: maroon `#6B0000`, charcoal `#262626`, amber `#FFC107`, with a dark/light toggle.

## Run on your computer

You need Node.js 18+ and MongoDB (local, or a free MongoDB Atlas cluster).

```bash
# 1. Backend
cd server
cp .env.example .env        # then edit .env (set JWT_SECRET, MONGO_URI, admin password)
npm install
npm run seed                # loads sample data + creates the admin account
npm run dev                 # API on http://localhost:5001

# 2. Frontend (new terminal)
cd client
cp .env.example .env        # VITE_API_URL=http://localhost:5001/api
npm install
npm run dev                 # site on http://localhost:5173
```

> `npm run seed` deletes all projects, apps, events, ideas, feedback etc. and re-inserts the sample data.
> Run it once at the start, not after you have added real data. (It only resets the admin password, it never deletes admins.)

## Replace the sample data

Log in at `/admin` and edit or delete the sample items in each section. Names like "Student A" and "Dr. Guide One" are placeholders.

## Free hosting (Atlas + Render + Netlify)

1. **MongoDB Atlas** (database)
   - Create a free M0 cluster, add a database user, and under *Network Access* allow `0.0.0.0/0`.
   - Copy the connection string, add a database name: `mongodb+srv://USER:PASS@cluster.mongodb.net/rvscas_techspace`.
2. **Seed once from your computer**
   - `cd server && MONGO_URI="<atlas string>" ADMIN_PASSWORD="<strong password>" npm run seed`
3. **Render** (backend): New → Web Service → connect your GitHub repo.
   - Root directory `server`, build `npm install`, start `npm start`.
   - Environment: `MONGO_URI`, `JWT_SECRET` (long random text), `CLIENT_ORIGIN` (your Netlify URL, no trailing slash).
4. **Netlify** (frontend): New site from Git.
   - Base directory `client`, build `npm run build`, publish `client/dist`.
   - Environment: `VITE_API_URL=https://<your-render-app>.onrender.com/api`.
5. Redeploy Netlify after setting the variable. Open the site and log in at `/admin`.

Notes:
- Render's free plan sleeps when idle, so the first visit can take ~30 seconds. The site shows a message while it waits.
- Push to GitHub without `.env` files (they are in `.gitignore`).

## Folder structure

```
server/   Express API (models, routes, JWT auth, seed script)
client/   React app (public pages in src/pages, admin in src/admin)
```

## How the main features work

- **Ideas:** public form → status `Submitted`. Admin reviews, changes status, adds a note. The student tracks it with Idea ID + email on the Submit Idea page.
- **Feedback:** hidden until an admin approves it.
- **Admin CRUD:** field lists in `client/src/admin/resources.js`. To add a field, add it there and in `server/models/index.js`.
- **Security basics:** passwords hashed (bcrypt), JWT sessions (8h), rate limits on login and public forms, Helmet headers, CORS limited to `CLIENT_ORIGIN`.
