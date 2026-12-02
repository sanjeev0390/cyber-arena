import { Eye, EyeOff, ArrowLeft, ArrowRight, Hexagon, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useToast } from "../components/common/Toast.jsx";
import { loginAccount, registerAccount, saveSession } from "../services/api.js";

function AuthLayout({ title, children, footer }) {
  return (
    <div className="auth-page">
      <div className="auth-visual"><Link to="/" className="brand-lockup"><span className="brand-symbol"><Hexagon size={22} /><i /></span><span className="brand-copy">CYBER<span>ARENA</span></span></Link><div className="auth-visual-center"><div className="auth-orbit"><ShieldCheck size={86} strokeWidth={0.8} /></div><p>THE GRID DOESN'T<br /><span>WAIT FOR ANYONE.</span></p><span>YOUR NEXT LEGENDARY RUN STARTS HERE.</span></div><div className="auth-visual-bottom">SECTOR 09 <i /> ENCRYPTED CONNECTION</div></div>
      <main className="auth-main"><Link to="/" className="auth-back"><ArrowLeft size={15} /> BACK TO HOME</Link><div className="auth-card"><div className="auth-mobile-brand"><Hexagon size={19} /> CYBER ARENA</div><div className="auth-eyebrow"><span className="eyebrow-line" /> PLAYER ACCESS</div><h1>{title}</h1>{children}{footer}</div><span className="auth-copyright">© 2025 CYBER ARENA <i>·</i> ALL RIGHTS RESERVED</span></main>
    </div>
  );
}

function PasswordField({ label, value, onChange, autoComplete = "current-password" }) {
  const [visible, setVisible] = useState(false);
  return <label className="form-field"><span>{label}</span><div className="password-input"><input type={visible ? "text" : "password"} value={value} onChange={onChange} required minLength={autoComplete === "current-password" ? 1 : 10} autoComplete={autoComplete} placeholder={autoComplete === "current-password" ? "Enter your password" : "At least 10 characters"} /><button type="button" className="icon-button" aria-label={visible ? "Hide password" : "Show password"} onClick={() => setVisible(!visible)}>{visible ? <EyeOff size={17} /> : <Eye size={17} />}</button></div></label>;
}

export function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const navigate = useNavigate();
  const notify = useToast();
  const [submitting, setSubmitting] = useState(false);
  const submit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      const session = await loginAccount({ email, password });
      saveSession(session);
      notify(session.dailyReward?.claimed
        ? `Welcome back! Daily login reward: ${session.dailyReward.coinsAwarded} coins.`
        : "Welcome back, operator. Today's reward has already been claimed.");
      navigate("/dashboard");
    } catch (error) {
      notify(error.message);
    } finally {
      setSubmitting(false);
    }
  };
  return <AuthLayout title={<>WELCOME<br /><span>BACK, OPERATOR.</span></>} footer={<div className="auth-footer">NEW TO THE GRID? <Link to="/register">CREATE AN ACCOUNT <ArrowRight size={14} /></Link></div>}>
    <p className="auth-description">Your squad has been waiting. Sign in to pick up where you left off.</p>
    <form className="auth-form" onSubmit={submit}><label className="form-field"><span>EMAIL ADDRESS</span><input type="email" required autoComplete="email" placeholder="you@domain.com" value={email} onChange={(event) => setEmail(event.target.value)} /></label><PasswordField label="PASSWORD" value={password} onChange={(event) => setPassword(event.target.value)} />    <div className="auth-inline"><label className="check-label"><input type="checkbox" defaultChecked /> <span>Remember me</span></label><button type="button" className="text-button" onClick={() => notify("Password recovery is not available yet.")}>Forgot password?</button></div><button className="button button-primary button-full" type="submit" disabled={submitting}>{submitting ? "AUTHENTICATING…" : "ENTER THE ARENA"} <ArrowRight size={16} /></button></form>
    <div className="auth-security"><ShieldCheck size={15} /> YOUR CONNECTION IS ENCRYPTED</div>
  </AuthLayout>;
}

export function RegisterPage() {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const notify = useToast();
  const submit = async (event) => {
    event.preventDefault();
    if (password !== confirm) {
      notify("Your passwords don't match. Check and try again.");
      return;
    }
    setSubmitting(true);
    try {
      const session = await registerAccount({ username, email, password });
      saveSession(session);
      notify("Operator registered. Welcome to the arena.");
      navigate("/dashboard");
    } catch (error) {
      notify(error.message);
    } finally {
      setSubmitting(false);
    }
  };
  return <AuthLayout title={<>CLAIM YOUR<br /><span>CALLSIGN.</span></>} footer={<div className="auth-footer">ALREADY CLEARED FOR ACTION? <Link to="/login">LOG IN <ArrowRight size={14} /></Link></div>}>
    <p className="auth-description">One account. Every arena. Your legend starts with a name.</p>
    <form className="auth-form register-form" onSubmit={submit}><label className="form-field"><span>CALLSIGN</span><input type="text" required minLength={3} maxLength={24} pattern="[A-Za-z0-9_]+" autoComplete="username" placeholder="e.g. NOVA_ZERO" value={username} onChange={(event) => setUsername(event.target.value)} /></label><label className="form-field"><span>EMAIL ADDRESS</span><input type="email" required autoComplete="email" placeholder="you@domain.com" value={email} onChange={(event) => setEmail(event.target.value)} /></label><PasswordField label="PASSWORD" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" /><PasswordField label="CONFIRM PASSWORD" value={confirm} onChange={(event) => setConfirm(event.target.value)} autoComplete="new-password" /><label className="check-label terms-check"><input type="checkbox" required /> <span>I agree to the <button type="button" className="text-button" onClick={() => notify("Terms of service will be available at launch.")}>Terms of Service</button> and <button type="button" className="text-button" onClick={() => notify("Privacy policy will be available at launch.")}>Privacy Policy</button>.</span></label><button className="button button-primary button-full" type="submit" disabled={submitting}>{submitting ? "CREATING ACCOUNT…" : "CREATE YOUR ACCOUNT"} <ArrowRight size={16} /></button></form>
  </AuthLayout>;
}
