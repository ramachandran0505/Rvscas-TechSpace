import { Link } from 'react-router-dom';
import { Icons } from './Icons';
import { Tags } from './Common';
import './Spotlight.css';

export function MonthlySpotlight({ choice }) {
  if (!choice?.project) return null;
  const { project, reason } = choice;
  const label = new Date(choice._id + '-01T00:00Z').toLocaleDateString('en-IN', {month:'long', year:'numeric', timeZone:'UTC'});
  return <section className="container monthly-pick" aria-label="Project of the Month">
    <div>
      <div className="monthly-kicker"><Icons.Trophy size={20} /> Project of the Month · {label}</div>
      <h2>{project.title}</h2>
      {!!project.team?.length && <p>{project.team.join(', ')}</p>}
      {project.guide && <p>Mentor · {project.guide}</p>}
    </div>
    <div>
      <p>{reason}</p>
      <Tags items={(project.techStack || []).slice(0,4)} />
      <Link className="btn amber" to={'/projects/' + project._id}>Explore this project <Icons.ArrowRight size={16}/></Link>
    </div>
  </section>;
}
