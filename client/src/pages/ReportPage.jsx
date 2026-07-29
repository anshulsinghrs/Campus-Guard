import { useLocation } from 'react-router-dom';
import ReportForm from '../components/ReportForm.jsx';

export default function ReportPage() {
  const routerLocation = useLocation();
  const initialLocation = routerLocation.state?.location || null;

  return (
    <div className="page narrow">
      <header className="page-header">
        <h1>Report a campus issue</h1>
        <p className="muted">
          Safety concerns, infrastructure faults, construction, garbage and more.
          Your report appears instantly on the campus map.
        </p>
      </header>
      <div className="card glass card-pad">
        <ReportForm initialLocation={initialLocation} />
      </div>
    </div>
  );
}
