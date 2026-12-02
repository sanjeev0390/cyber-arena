export function StatusBadge({ label, muted = false }) {
  return (
    <span className={`status-badge${muted ? " status-badge-muted" : ""}`}>
      <span className="status-dot" />
      {label}
    </span>
  );
}
