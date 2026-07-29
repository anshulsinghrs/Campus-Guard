import { useEffect, useState } from 'react';
import { BarChart, HorizontalBars, DonutChart, LineChart } from '../components/Charts.jsx';
import { fetchAnalytics } from '../services/api.js';
import { categoryLabel, STATUS_META, LAYERS, prettify } from '../config/campus.js';

export default function AnalyticsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnalytics().then(setData).catch(() => setData(null)).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="page"><div className="page-loading">Loading analytics…</div></div>;
  if (!data) return <div className="page"><div className="page-loading">No analytics available.</div></div>;

  const byCategory = (data.byCategory || []).map((d) => ({ label: categoryLabel(d.label), count: d.count }));
  const byStatus = (data.byStatus || []).map((d) => ({ label: STATUS_META[d.label]?.label || prettify(d.label), count: d.count }));
  const statusColors = (data.byStatus || []).map((d) => STATUS_META[d.label]?.color || '#64748b');
  const byLayer = (data.byLayer || []).map((d) => ({ label: LAYERS[d.label]?.label || prettify(d.label), count: d.count }));
  const layerColors = (data.byLayer || []).map((d) => LAYERS[d.label]?.color || '#64748b');

  return (
    <div className="page">
      <header className="page-header">
        <h1>📊 Campus Analytics</h1>
        <p className="muted">Trends across reports, resolutions and hotspots.</p>
      </header>

      <div className="analytics-grid">
        <section className="card glass card-pad">
          <h3 className="card-title">Reports by category</h3>
          <HorizontalBars data={byCategory} color="#2563eb" />
        </section>

        <section className="card glass card-pad">
          <h3 className="card-title">Open vs Resolved</h3>
          <DonutChart data={byStatus} colors={statusColors} />
        </section>

        <section className="card glass card-pad">
          <h3 className="card-title">Posts by layer</h3>
          <DonutChart data={byLayer} colors={layerColors} />
        </section>

        <section className="card glass card-pad wide">
          <h3 className="card-title">Monthly activity</h3>
          <LineChart data={data.monthly || []} />
        </section>

        <section className="card glass card-pad">
          <h3 className="card-title">Popular locations</h3>
          <HorizontalBars data={data.topLocations || []} color="#16a34a" />
        </section>

        <section className="card glass card-pad">
          <h3 className="card-title">Most active reporters</h3>
          <HorizontalBars data={data.topUsers || []} color="#7c3aed" />
        </section>
      </div>
    </div>
  );
}
