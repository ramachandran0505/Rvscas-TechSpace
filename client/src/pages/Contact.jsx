import { Link } from 'react-router-dom';
import { COLLEGE, DEPT, LOCATION, PageHero } from '../components/Common';
import { Icons } from '../components/Icons';
import { Seo } from '../components/Seo';

export default function Contact() {
  return (
    <>
      <Seo
        title="Contact & Campus"
        path="/contact"
        description={`Contact the ${DEPT}, ${COLLEGE}, ${LOCATION}.`}
      />
      <PageHero
        title="Contact & Campus"
        subtitle={`Reach the ${DEPT} team at ${COLLEGE}, ${LOCATION}.`}
      />
      <div className="container section">
        <div className="grid-two">
          <div className="panel stack">
            <h2>Department Office</h2>
            <div className="stack">
              <strong>College enquiries</strong>
              <a href="tel:+914222687421">0422 268 7421</a>
              <a href="mailto:info@rvsgroup.com">info@rvsgroup.com</a>
              <a href="https://rvscas.ac.in/contact">Official college contact page ↗</a>
            </div>
            <p className="row nowrap" style={{ alignItems: 'flex-start', margin: 0 }}>
              <Icons.MapPin size={20} />
              <span>
                <b>{DEPT}</b><br />
                {COLLEGE}<br />
                Trichy Road, Sulur, Coimbatore – 641402<br />
                Tamil Nadu, India
              </span>
            </p>
            <p className="row" style={{ margin: 0 }}>
              <Icons.ExternalLink size={18} />
              <a href="https://mcatechspace.in/" target="_blank" rel="noopener noreferrer">
                https://mcatechspace.in/
              </a>
            </p>
            <p className="row" style={{ margin: 0 }}>
              <Icons.Clock size={18} />
              <span>Monday – Saturday, 9:00 AM – 4:30 PM IST</span>
            </p>
            <div className="row" style={{ marginTop: 8 }}>
              <a href="https://mcatechspace.in/" target="_blank" rel="noopener noreferrer" className="btn amber">
                Visit MCA Portal <Icons.ExternalLink size={15} />
              </a>
              <Link to="/submit-idea" className="btn">
                <Icons.Lightbulb size={16} /> Submit an Idea
              </Link>
              <Link to="/faculty" className="btn secondary">
                Meet Faculty
              </Link>
            </div>
          </div>

          <div className="panel">
            <h2>Campus Map</h2>
            <p className="muted">Sulur Campus, Coimbatore.</p>
            <iframe
              className="map-frame"
              title="RVS College of Arts and Science, Sulur Map"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              src="https://www.google.com/maps?q=RVS+College+of+Arts+and+Science+Sulur+Coimbatore&output=embed"
            />
          </div>
        </div>
      </div>
    </>
  );
}
