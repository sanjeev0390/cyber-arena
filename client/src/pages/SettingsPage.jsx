import { useState } from "react";
import { Check, Headphones, Monitor, RotateCcw, Save, SlidersHorizontal, UserRound } from "lucide-react";
import { PageHeading, Panel, usePersistedState } from "../components/common/UI.jsx";
import { useToast } from "../components/common/Toast.jsx";
import { apiRequest } from "../services/api.js";

const defaults = { master: 80, music: 55, effects: 75, voice: 65, quality: "HIGH", resolution: "1920 × 1080", sensitivity: 52, invertY: false, subtitles: true };

function SettingRange({ label, value, onChange, suffix = "%" }) {
  return <label className="setting-range"><span>{label}</span><div><input type="range" min="0" max="100" value={value} onChange={(event) => onChange(Number(event.target.value))} /><b>{value}{suffix}</b></div></label>;
}

function SettingToggle({ label, description, checked, onChange }) {
  return <label className="setting-toggle"><span><b>{label}</b><small>{description}</small></span><input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} /><i /></label>;
}

export function SettingsPage() {
  const [settings, setSettings] = usePersistedState("arena.settings", defaults);
  const [email, setEmail] = useState(localStorage.getItem("arena.email") || "");
  const [displayName, setDisplayName] = useState(localStorage.getItem("arena.username") || "NOVA_ZERO");
  const notify = useToast();
  const update = (key, value) => setSettings({ ...settings, [key]: value });
  const [saving, setSaving] = useState(false);
  const saveAccount = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const token = localStorage.getItem("arena.token");
      if (token) {
        await apiRequest("/profile/me", {
          method: "PATCH",
          body: { username: displayName, ...(email ? { email } : {}) },
        });
      }
      localStorage.setItem("arena.email", email);
      localStorage.setItem("arena.username", displayName.trim().toUpperCase());
      notify("Account settings saved.");
    } catch (error) {
      notify(error.message);
    } finally {
      setSaving(false);
    }
  };
  const reset = () => {
    setSettings(defaults);
    notify("Settings restored to their default values.");
  };
  return <div className="settings-page"><PageHeading eyebrow="MAKE IT YOURS" title={<>SYSTEM</>} highlight="PREFERENCES." description="Tune your setup. Your settings are saved on this device." action={<button className="button button-outline" onClick={reset}><RotateCcw size={14} /> RESET DEFAULTS</button>} />
    <form onSubmit={saveAccount}><div className="settings-layout"><div className="settings-main">
      <Panel className="settings-panel"><div className="settings-panel-title"><span className="settings-panel-icon"><Headphones size={17} /></span><div><h2>AUDIO</h2><p>Find your frequency in the arena.</p></div></div><div className="settings-controls"><SettingRange label="MASTER VOLUME" value={settings.master} onChange={(value) => update("master", value)} /><SettingRange label="MUSIC VOLUME" value={settings.music} onChange={(value) => update("music", value)} /><SettingRange label="SOUND EFFECTS" value={settings.effects} onChange={(value) => update("effects", value)} /><SettingRange label="VOICE CHAT" value={settings.voice} onChange={(value) => update("voice", value)} /></div></Panel>
      <Panel className="settings-panel"><div className="settings-panel-title"><span className="settings-panel-icon"><Monitor size={17} /></span><div><h2>GRAPHICS</h2><p>Optimized for clarity and performance.</p></div></div><div className="settings-controls settings-selects"><label className="form-field"><span>GRAPHICS QUALITY</span><select value={settings.quality} onChange={(event) => update("quality", event.target.value)}>{["LOW", "MEDIUM", "HIGH", "ULTRA"].map((quality) => <option key={quality}>{quality}</option>)}</select></label><label className="form-field"><span>DISPLAY RESOLUTION</span><select value={settings.resolution} onChange={(event) => update("resolution", event.target.value)}>{["1280 × 720", "1600 × 900", "1920 × 1080", "2560 × 1440"].map((resolution) => <option key={resolution}>{resolution}</option>)}</select></label><SettingToggle label="SHOW DAMAGE NUMBERS" description="Display damage dealt above targets." checked={settings.damageNumbers ?? true} onChange={(value) => update("damageNumbers", value)} /><SettingToggle label="COLOR BLIND ASSIST" description="Increase color contrast for enemy markers." checked={settings.colorBlind ?? false} onChange={(value) => update("colorBlind", value)} /></div></Panel>
      <Panel className="settings-panel"><div className="settings-panel-title"><span className="settings-panel-icon"><SlidersHorizontal size={17} /></span><div><h2>CONTROLS</h2><p>Fine tune how your operator responds.</p></div></div><div className="settings-controls"><SettingRange label="MOUSE SENSITIVITY" value={settings.sensitivity} onChange={(value) => update("sensitivity", value)} /><SettingToggle label="INVERT Y-AXIS" description="Invert vertical aiming controls." checked={settings.invertY} onChange={(value) => update("invertY", value)} /><SettingToggle label="SHOW SUBTITLES" description="Show subtitles for dialogue and callouts." checked={settings.subtitles} onChange={(value) => update("subtitles", value)} /><div className="keybind-row"><span>MOVE FORWARD <small>W</small></span><span>MOVE LEFT <small>A</small></span><span>MOVE BACK <small>S</small></span><span>MOVE RIGHT <small>D</small></span><span>FIRE <small>MOUSE 1</small></span><span>RELOAD <small>R</small></span></div></div></Panel>
      <Panel className="settings-panel"><div className="settings-panel-title"><span className="settings-panel-icon"><UserRound size={17} /></span><div><h2>ACCOUNT</h2><p>Manage your operator identity.</p></div></div><div className="settings-controls settings-selects"><label className="form-field"><span>CALLSIGN</span><input value={displayName} required minLength={3} maxLength={20} onChange={(event) => setDisplayName(event.target.value)} /></label><label className="form-field"><span>EMAIL ADDRESS</span><input type="email" placeholder="you@domain.com" value={email} onChange={(event) => setEmail(event.target.value)} /></label><p className="account-note">Account changes are saved locally in this preview. Secure account services will be connected later.</p></div></Panel>
    </div><aside className="settings-aside"><Panel className="settings-save-panel"><span className="settings-save-icon"><Check size={19} /></span><h3>ALL SYSTEMS<br />PERSONALIZED.</h3><p>Your preferences save automatically on this device. Save account changes to apply your new callsign.</p><button className="button button-primary button-full" type="submit" disabled={saving}><Save size={15} /> {saving ? "SAVING…" : "SAVE ACCOUNT"}</button><button type="button" className="settings-restore" onClick={reset}>RESTORE DEFAULTS</button></Panel><Panel className="settings-device"><span className="panel-kicker">ACTIVE DEVICE</span><b>LOCAL PREVIEW</b><span>SETTINGS SAVED TO THIS BROWSER</span><i><Check size={12} /> SYNCED</i></Panel></aside></div></form>
  </div>;
}
