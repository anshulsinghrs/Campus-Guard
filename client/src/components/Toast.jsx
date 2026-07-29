import { useUI } from '../context/UIContext.jsx';

// Transient notification, driven by UIContext.showToast().
export default function Toast() {
  const { toast } = useUI();
  if (!toast) return null;
  return (
    <div className={`toast toast-${toast.kind}`} role="status">
      <span className="toast-dot" />
      {toast.message}
    </div>
  );
}
