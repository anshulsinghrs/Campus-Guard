// Dashboard KPI card.
export default function StatCard({ icon, label, value, accent = '#2563eb', hint }) {
  return (
    <div className="stat-card glass" style={{ '--accent': accent }}>
      <div className="stat-icon" style={{ background: accent }}>
        {icon}
      </div>
      <div className="stat-body">
        <div className="stat-value">{value}</div>
        <div className="stat-label">{label}</div>
        {hint && <div className="stat-hint">{hint}</div>}
      </div>
    </div>
  );
}
