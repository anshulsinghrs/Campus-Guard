import { STATUS_META, PRIORITY_META, LAYERS, layerForPost } from '../config/campus.js';

// Small pill used for status, priority and layer/category labels.
export function StatusBadge({ status }) {
  const meta = STATUS_META[status] || { label: status, color: '#64748b' };
  return (
    <span className="badge" style={{ '--badge': meta.color }}>
      {meta.label}
    </span>
  );
}

export function PriorityBadge({ priority }) {
  const meta = PRIORITY_META[priority];
  if (!meta) return null;
  return (
    <span className="badge badge-outline" style={{ '--badge': meta.color }}>
      {meta.label}
    </span>
  );
}

export function LayerBadge({ post }) {
  const layer = layerForPost(post);
  const meta = LAYERS[layer];
  return (
    <span className="badge" style={{ '--badge': meta.color }}>
      {meta.icon} {meta.label}
    </span>
  );
}
