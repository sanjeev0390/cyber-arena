import { AppShell } from "../components/layout/AppShell.jsx";
import { StatusBadge } from "../components/common/StatusBadge.jsx";

export default function App() {
  return (
    <AppShell>
      <main className="arena-card">
        <div className="eyebrow">
          <span className="eyebrow-line" />
          MULTIPLAYER COMBAT PLATFORM
        </div>
        <h1>
          CYBER
          <span>ARENA</span>
        </h1>
        <p className="tagline">BATTLE. SURVIVE. DOMINATE.</p>
        <div className="status-row">
          <StatusBadge label="CLIENT READY" />
          <StatusBadge label="GAME SYSTEMS IN DEVELOPMENT" muted />
        </div>
        <p className="intro">
          The project foundation is online. Multiplayer systems, the game
          engine, and player features will be built on this architecture.
        </p>
      </main>
      <footer>CYBER ARENA <span>·</span> FOUNDATION BUILD 0.1.0</footer>
    </AppShell>
  );
}
