import { ArrowDown, ArrowRight, Crosshair, Shield, Sparkles, Target, Zap } from "lucide-react";
import { Link } from "react-router-dom";
import { useState } from "react";
import { useToast } from "../components/common/Toast.jsx";

const features = [
  { Icon: Crosshair, title: "PRECISION COMBAT", copy: "Every shot matters. Master responsive, skill-first firefights built for the clutch." },
  { Icon: Shield, title: "SQUAD UP", copy: "Build your crew, call your plays, and turn impossible odds into your highlight reel." },
  { Icon: Zap, title: "OWN THE META", copy: "Unlock operators, tune your loadout, and discover a playstyle that is unmistakably yours." },
];

export function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const notify = useToast();
  return (
    <div className="landing-page">
      <header className="landing-header">
        <Link to="/" className="brand-lockup"><span className="brand-symbol"><Sparkles size={21} /><i /></span><span className="brand-copy">CYBER<span>ARENA</span></span></Link>
        <button className="icon-button landing-menu-button" aria-label="Toggle menu" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? "×" : "☰"}</button>
        <nav className={`landing-nav ${menuOpen ? "landing-nav-open" : ""}`}>
          <a href="#features" onClick={() => setMenuOpen(false)}>THE ARENA</a>
          <a href="#how-to-play" onClick={() => setMenuOpen(false)}>HOW TO PLAY</a>
          <Link to="/leaderboard">RANKINGS</Link>
          <Link to="/login" className="landing-login">LOG IN</Link>
          <Link to="/register" className="button button-primary landing-signup">CREATE ACCOUNT <ArrowRight size={15} /></Link>
        </nav>
      </header>

      <main>
        <section className="landing-hero">
          <div className="hero-noise" />
          <div className="hero-copy">
            <div className="hero-kicker"><span className="live-pulse" /> SEASON 04 <i /> THE CITY IS YOURS</div>
            <h1>ENTER THE<br /><span>AFTERLIGHT</span></h1>
            <p className="hero-tagline">BATTLE. <b>SURVIVE.</b> DOMINATE.</p>
            <p className="hero-description">The grid is yours to break. Gear up, find your squad, and become the last signal standing in the arena.</p>
            <div className="hero-actions"><Link to="/register" className="button button-primary button-large">PLAY NOW <ArrowRight size={17} /></Link><a className="hero-secondary" href="#how-to-play"><span><ArrowDown size={16} /></span> DISCOVER THE GAME</a></div>
            <div className="hero-player-count"><span className="player-pips"><i /><i /><i /><i /></span><b>2,481</b> PLAYERS ONLINE <span className="count-divider" /> <b>186</b> MATCHES LIVE</div>
          </div>
          <div className="hero-visual" aria-label="Cyberpunk city at night">
            <div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" />
            <div className="hero-emblem"><div className="emblem-crosshair"><Crosshair size={150} strokeWidth={0.65} /></div><div className="emblem-center"><span>CA</span><i /></div><span className="emblem-caption">TACTICAL UNIT <b>07</b></span></div>
            <div className="hero-coordinate">37°33'24.1"N<br />126°58'41.8"E</div>
            <div className="hero-frame">SECTOR // 09.04 <b>LIVE</b></div>
            <div className="hero-vertical-label">NEON DISTRICT — NIGHT SHIFT</div>
          </div>
          <div className="hero-bottom-line"><span>SCROLL TO EXPLORE <ArrowDown size={13} /></span><span>NO GLORY WITHOUT RISK <i /></span></div>
        </section>

        <section className="landing-section features-section" id="features">
          <div className="section-topline"><span>01 / THE EXPERIENCE</span><span>BUILT DIFFERENT. PLAYED YOUR WAY.</span></div>
          <div className="section-heading-row"><div><p className="section-eyebrow">WELCOME TO THE GRID</p><h2>MORE THAN A<br /><span>FIRE FIGHT.</span></h2></div><p className="section-aside">An arena forged for the bold. Assemble your crew, adapt on the fly, and leave your mark on a city that never sleeps.</p></div>
          <div className="feature-grid">{features.map(({ Icon, title, copy }, index) => <article className="feature-card" key={title}><span className="feature-index">0{index + 1} — 03</span><div className="feature-icon"><Icon size={22} strokeWidth={1.5} /></div><h3>{title}</h3><p>{copy}</p><span className="feature-arrow"><ArrowRight size={16} /></span></article>)}</div>
        </section>

        <section className="how-section" id="how-to-play">
          <div className="how-art"><div className="how-ring ring-a" /><div className="how-ring ring-b" /><div className="how-cross"><Target size={88} strokeWidth={0.8} /></div><span className="how-tag tag-one">LIVE // PVP</span><span className="how-tag tag-two">READY WHEN YOU ARE</span></div>
          <div className="how-copy"><p className="section-eyebrow">02 / YOUR FIRST DROP</p><h2>THREE STEPS.<br /><span>ONE LEGEND.</span></h2><ol className="steps-list"><li><b>01</b><div><strong>BUILD YOUR LOADOUT</strong><span>Choose your operator. Find your edge.</span></div></li><li><b>02</b><div><strong>DROP INTO THE GRID</strong><span>Queue solo or bring the whole squad.</span></div></li><li><b>03</b><div><strong>MAKE IT COUNT</strong><span>Play smart. Adapt fast. Take the crown.</span></div></li></ol><Link to="/register" className="button button-outline">YOUR ARENA AWAITS <ArrowRight size={16} /></Link></div>
        </section>
      </main>
      <footer className="landing-footer"><Link to="/" className="brand-lockup"><span className="brand-symbol"><Sparkles size={21} /></span><span className="brand-copy">CYBER<span>ARENA</span></span></Link><span className="landing-footer-tagline">BATTLE. SURVIVE. DOMINATE.</span><div><Link to="/login">PLAYER LOGIN</Link><button className="footer-feedback" onClick={() => notify("Community links are coming soon.")}>COMMUNITY</button></div><span className="copyright">© 2025 CYBER ARENA. ALL SIGNALS RESERVED.</span></footer>
    </div>
  );
}
