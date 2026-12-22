import { useFetch } from '../api';
import { Loader } from '../components/Common';

export default function Suggestions() {
  const { data, loading, error, reload } = useFetch('/admin/website-feedback', true);
  return <section className="stack">
    <h2>Website suggestions</h2>
    <p>Private · Latest 250 messages · Excluded from student ratings</p>
    <Loader loading={loading} error={error} onRetry={reload}>
      {!data?.length && <p>No suggestions yet.</p>}
      {data?.map(item => <article key={item._id} className="panel">
        <h3>{item.category}</h3>
        <time dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleString('en-IN')}</time>
        <p style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{item.message}</p>
      </article>)}
    </Loader>
  </section>;
}
