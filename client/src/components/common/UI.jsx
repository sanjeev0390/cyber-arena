import { useState } from "react";
import { X } from "lucide-react";

export function PageHeading({ eyebrow, title, highlight, description, action }) {
  return (
    <div className="page-heading">
      <div>
        {eyebrow && <div className="eyebrow"><span className="eyebrow-line" />{eyebrow}</div>}
        <h1 className="page-title">{title} {highlight && <span>{highlight}</span>}</h1>
        {description && <p className="page-description">{description}</p>}
      </div>
      {action && <div className="page-heading-action">{action}</div>}
    </div>
  );
}

export function Panel({ className = "", children }) {
  return <section className={`panel ${className}`}>{children}</section>;
}

export function PrimaryButton({ children, variant = "primary", className = "", ...props }) {
  return <button className={`button button-${variant} ${className}`} {...props}>{children}</button>;
}

export function ProgressBar({ value, color = "cyan" }) {
  return <div className={`progress-track progress-${color}`}><span style={{ width: `${Math.min(value, 100)}%` }} /></div>;
}

export function Modal({ title, onClose, children }) {
  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="modal panel" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div className="modal-header"><h2 id="modal-title">{title}</h2><button className="icon-button" aria-label="Close dialog" onClick={onClose}><X size={18} /></button></div>
        {children}
      </section>
    </div>
  );
}

export function usePersistedState(key, initialValue) {
  const [value, setValue] = useState(() => {
    try {
      const saved = localStorage.getItem(key);
      return saved === null ? initialValue : JSON.parse(saved);
    } catch {
      return initialValue;
    }
  });

  const update = (nextValue) => {
    setValue(nextValue);
    localStorage.setItem(key, JSON.stringify(nextValue));
  };
  return [value, update];
}

export function Avatar({ name = "N", size = "md", className = "" }) {
  return <span className={`avatar avatar-${size} ${className}`}>{name.slice(0, 1)}</span>;
}

export function StatBar({ label, value, color = "cyan" }) {
  return <div className="stat-bar-row"><div className="stat-bar-label"><span>{label}</span><b>{value}</b></div><ProgressBar value={value} color={color} /></div>;
}
