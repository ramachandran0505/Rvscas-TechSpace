import { Link } from 'react-router-dom';
import { COLLEGE, DEPT, PageHero } from '../components/Common';
import { Seo } from '../components/Seo';

export default function Privacy() {
  return (
    <>
      <Seo
        title="Privacy & Terms"
        path="/privacy"
        description="Cookie-free privacy commitment and terms of use for RVSCAS Tech Space."
      />
      <PageHero
        title="Privacy & Terms"
        subtitle="Cookie-free by design. Simple, transparent guidelines for students and visitors."
      />
      <div className="container section">
        <div className="panel stack" style={{ maxWidth: 820 }}>
          <section>
            <h2>Cookie-Free Portal</h2>
            <p className="muted">
              RVSCAS Tech Space does not use advertising trackers, third-party analytics cookies, or behavioral profiling. Your browser stores your theme preference and any Learning Hub bookmarks you save on this device. Staff sign-in also uses a session token. Clearing browser storage removes these preferences and bookmarks.
            </p>
          </section>
          <section>
            <h2>Student portfolios</h2>
            <p>With your permission, administrators may publish your name, batch, photo, skills, biography, selected work and links. Anyone with the link can view and share a published profile. Contact the department to correct, unpublish or delete it.</p>
            <h2>Idea & Feedback Submissions</h2>
            <p className="muted">
              Idea submissions are stored for faculty review, mentoring and tracking. Approved department reviews display your name, batch, rating and comments publicly. When you reserve a seat, the event roster stores your name and email for administrators. Deleting the event removes its roster. Website suggestions are stored separately for site administrators and never appear in public reviews.
            </p>
          </section>
          <section>
            <h2>Terms of Use</h2>
            <p className="muted">
              Project descriptions, apps, and achievements showcased on this portal belong to the respective student teams and the {DEPT}, {COLLEGE}. Please avoid submitting sensitive personal credentials or confidential data in public forms.
            </p>
          </section>
          <div>
            <Link to="/" className="btn secondary">Back to Home</Link>
          </div>
        </div>
      </div>
    </>
  );
}
