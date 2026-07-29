// Lightweight dependency-free SVG charts, theme-aware via CSS variables.

const PALETTE = ['#2563eb', '#dc2626', '#16a34a', '#ea580c', '#7c3aed', '#eab308', '#0d9488', '#db2777', '#0891b2', '#ca8a04'];

export function BarChart({ data = [], height = 220, color }) {
  if (!data.length) return <Empty />;
  const max = Math.max(...data.map((d) => d.count), 1);
  return (
    <div className="chart bar-chart" style={{ height }}>
      {data.map((d, i) => (
        <div className="bar-col" key={d.label + i} title={`${d.label}: ${d.count}`}>
          <div className="bar-track">
            <div
              className="bar-fill"
              style={{ height: `${(d.count / max) * 100}%`, background: color || PALETTE[i % PALETTE.length] }}
            />
          </div>
          <span className="bar-value">{d.count}</span>
          <span className="bar-label">{d.label}</span>
        </div>
      ))}
    </div>
  );
}

export function HorizontalBars({ data = [], color }) {
  if (!data.length) return <Empty />;
  const max = Math.max(...data.map((d) => d.count), 1);
  return (
    <div className="hbars">
      {data.map((d, i) => (
        <div className="hbar-row" key={d.label + i}>
          <span className="hbar-label" title={d.label}>{d.label}</span>
          <div className="hbar-track">
            <div className="hbar-fill" style={{ width: `${(d.count / max) * 100}%`, background: color || PALETTE[i % PALETTE.length] }} />
          </div>
          <span className="hbar-count">{d.count}</span>
        </div>
      ))}
    </div>
  );
}

export function DonutChart({ data = [], size = 200, colors }) {
  const total = data.reduce((s, d) => s + d.count, 0);
  if (!total) return <Empty />;
  const r = size / 2 - 14;
  const cx = size / 2;
  const cy = size / 2;
  const circ = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="donut-wrap">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="donut">
        {data.map((d, i) => {
          const frac = d.count / total;
          const dash = frac * circ;
          const seg = (
            <circle
              key={d.label + i}
              cx={cx}
              cy={cy}
              r={r}
              fill="none"
              stroke={(colors && colors[i]) || PALETTE[i % PALETTE.length]}
              strokeWidth={22}
              strokeDasharray={`${dash} ${circ - dash}`}
              strokeDashoffset={-offset}
              transform={`rotate(-90 ${cx} ${cy})`}
            />
          );
          offset += dash;
          return seg;
        })}
        <text x={cx} y={cy - 4} textAnchor="middle" className="donut-total">{total}</text>
        <text x={cx} y={cy + 16} textAnchor="middle" className="donut-sub">total</text>
      </svg>
      <ul className="donut-legend">
        {data.map((d, i) => (
          <li key={d.label + i}>
            <span className="dot" style={{ background: (colors && colors[i]) || PALETTE[i % PALETTE.length] }} />
            {d.label} <strong>{d.count}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function LineChart({ data = [], height = 220 }) {
  if (data.length < 2) return <Empty />;
  const w = 520;
  const pad = 30;
  const max = Math.max(...data.map((d) => d.count), 1);
  const step = (w - pad * 2) / (data.length - 1);
  const pts = data.map((d, i) => [pad + i * step, height - pad - (d.count / max) * (height - pad * 2)]);
  const path = pts.map((p, i) => `${i ? 'L' : 'M'} ${p[0]} ${p[1]}`).join(' ');
  const area = `${path} L ${pts[pts.length - 1][0]} ${height - pad} L ${pts[0][0]} ${height - pad} Z`;
  return (
    <div className="chart line-chart">
      <svg viewBox={`0 0 ${w} ${height}`} width="100%" height={height} preserveAspectRatio="none">
        <path d={area} fill="url(#lg)" opacity="0.18" />
        <path d={path} fill="none" stroke="#2563eb" strokeWidth="2.5" />
        {pts.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r="3.5" fill="#2563eb" />)}
        <defs>
          <linearGradient id="lg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2563eb" />
            <stop offset="100%" stopColor="#2563eb" stopOpacity="0" />
          </linearGradient>
        </defs>
      </svg>
      <div className="line-labels">
        {data.map((d, i) => <span key={i}>{d.label.slice(5)}</span>)}
      </div>
    </div>
  );
}

function Empty() {
  return <p className="chart-empty muted">No data yet.</p>;
}
