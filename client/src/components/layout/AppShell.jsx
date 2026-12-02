export function AppShell({ children }) {
  return (
    <div className="app-shell">
      <div className="grid-glow" aria-hidden="true" />
      <header className="topbar">
        <a className="wordmark" href="/" aria-label="Cyber Arena home">
          <span className="wordmark-mark">C</span>
          <span>CYBER ARENA</span>
        </a>
        <span className="topbar-label">SYSTEM STATUS: INITIALIZING</span>
      </header>
      <div className="main-content">{children}</div>
    </div>
  );
}
