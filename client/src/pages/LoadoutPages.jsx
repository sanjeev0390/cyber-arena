import { useCallback, useEffect, useState } from "react";
import {
  ArrowRight, Check, Clock3, Crosshair, Eye, Flame, Gauge,
  LockKeyhole, RotateCw, Shield, Sparkles, Swords, Target, Zap,
} from "lucide-react";
import { Link } from "react-router-dom";
import { PageHeading, Panel, StatBar } from "../components/common/UI.jsx";
import { useToast } from "../components/common/Toast.jsx";
import {
  equipLoadoutItem,
  fetchInventory,
  fetchLoadoutCatalog,
  purchaseLoadoutItem,
} from "../services/loadout.js";

const characterIcons = {
  armored: Shield,
  ninja: Swords,
  shadow: Eye,
  specter: Sparkles,
  heavy: Target,
};

const weaponIcons = {
  "assault-rifle": Crosshair,
  "sniper-rifle": Target,
  shotgun: Flame,
  smg: Zap,
  "laser-gun": Gauge,
};

function useLoadoutCatalog(type) {
  const [items, setItems] = useState([]);
  const [inventory, setInventory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const authenticated = Boolean(localStorage.getItem("arena.token"));

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [catalog, owned] = await Promise.all([
        fetchLoadoutCatalog(type),
        authenticated ? fetchInventory() : Promise.resolve(null),
      ]);
      setItems(catalog);
      setInventory(owned);
    } catch (requestError) {
      setError(requestError.message || "Unable to load the item catalog.");
    } finally {
      setLoading(false);
    }
  }, [authenticated, type]);

  useEffect(() => { void refresh(); }, [refresh]);

  const updateInventory = (payload) => {
    setInventory((current) => ({ ...current, ...payload }));
  };
  return { items, inventory, loading, error, refresh, authenticated, updateInventory };
}

function CatalogError({ error, onRetry }) {
  if (!error) return null;
  return <div className="loadout-error" role="alert">
    <span>{error}</span><button className="button button-outline" onClick={onRetry}><RotateCw size={14} /> RETRY</button>
  </div>;
}

function ItemAction({ item, type, owned, equipped, busy, onPurchase, onEquip }) {
  if (!localStorage.getItem("arena.token")) {
    return <Link className="button button-outline button-full" to="/login">SIGN IN TO UNLOCK <ArrowRight size={14} /></Link>;
  }
  if (!owned) {
    return <button className="button button-outline button-full" disabled={busy} onClick={() => onPurchase(type, item)}>
      <LockKeyhole size={14} /> UNLOCK · {item.price.toLocaleString()} COINS
    </button>;
  }
  if (equipped) {
    return <button className="button button-primary button-full" disabled><Check size={14} /> EQUIPPED</button>;
  }
  return <button className="button button-outline button-full" disabled={busy} onClick={() => onEquip(type, item)}>
    EQUIP <ArrowRight size={14} />
  </button>;
}

function useItemActions(type) {
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const notify = useToast();

  const run = async (item, verb, action) => {
    setBusyId(item._id);
    setError("");
    try {
      const result = await action();
      notify(`${item.name} ${verb}.`);
      return result;
    } catch (requestError) {
      setError(requestError.message || "Unable to update your loadout.");
      return null;
    } finally {
      setBusyId("");
    }
  };

  return {
    busyId,
    error,
    clearError: () => setError(""),
    purchase: (item) => run(item, "unlocked", async () =>
      purchaseLoadoutItem(type, item._id)),
    equip: (item) => run(item, "equipped", async () =>
      equipLoadoutItem(type, item._id)),
  };
}

export function CharactersPage() {
  const catalog = useLoadoutCatalog("character");
  const actions = useItemActions("character");
  const [previewId, setPreviewId] = useState("");
  const equippedId = catalog.inventory?.inventory?.equippedItems?.character?._id;
  const coins = catalog.inventory?.coins ?? 0;
  const preview = catalog.items.find((item) => item._id === previewId);

  useEffect(() => {
    if (catalog.items.length && !previewId) setPreviewId(equippedId ?? catalog.items[0]._id);
  }, [catalog.items, equippedId, previewId]);

  const purchase = async (type, item) => {
    const result = await actions.purchase(item);
    if (result) {
      catalog.updateInventory(result);
      actions.clearError();
    }
  };
  const equip = async (type, item) => {
    const result = await actions.equip(item);
    if (result) {
      catalog.updateInventory(result);
      actions.clearError();
    }
  };

  return <div className="loadout-page">
    <PageHeading eyebrow="PERSONALIZE YOUR PLAY" title={<>CHOOSE YOUR</>} highlight="OPERATOR."
      description="Five operators. Five distinct abilities. Build a loadout around your playstyle."
      action={<span className="loadout-step">LOADOUT <b>01</b> <i>/</i> 02</span>} />
    <div className="loadout-intro">
      <span><span className="live-pulse" /> OPERATOR DATABASE // ONLINE</span>
      <span>{catalog.items.length} OPERATORS · {catalog.authenticated ? `${coins.toLocaleString()} COINS` : "SIGN IN TO SAVE LOADOUT"}</span>
    </div>
    <CatalogError error={catalog.error || actions.error} onRetry={() => {
      actions.clearError();
      void catalog.refresh();
    }} />
    {catalog.loading
      ? <div className="loadout-empty">LOADING OPERATOR DATABASE…</div>
      : <div className="operator-grid">{catalog.items.map((character, index) => {
        const hue = character.appearance?.hue ?? "cyan";
        const Icon = characterIcons[character.appearance?.style] ?? Shield;
        const owned = catalog.inventory?.inventory?.unlockedCharacters?.some((item) => item._id === character._id) ?? character.price === 0;
        const equipped = equippedId === character._id;
        return <article className={`operator-card operator-${hue} ${previewId === character._id ? "operator-focused" : ""}`} key={character._id}>
          <button className="loadout-card-select" onClick={() => setPreviewId(character._id)} aria-label={`Preview ${character.name}`}>
            <div className="operator-art" style={{ "--operator-color": character.appearance?.primary }}>
              <div className="operator-art-grid" /><div className="operator-number">0{index + 1}</div>
              <div className="operator-sigil"><Icon size={70} strokeWidth={0.75} /><span>{character.name.slice(0, 1)}</span></div>
              <span className="operator-art-label">CYBER ARENA <i>·</i> FIELD UNIT</span>
              {equipped && <span className="operator-equipped"><Check size={12} /> EQUIPPED</span>}
            </div>
          </button>
          <div className="operator-info">
            <div className="operator-role">{character.appearance?.style?.replace("-", " ").toUpperCase() ?? "OPERATOR"}</div>
            <h2>{character.name}</h2><p>{character.description}</p>
            <div className="operator-ability"><Sparkles size={14} /> ABILITY <b>{character.specialAbility?.name}</b></div>
            <div className="loadout-ability-description">{character.specialAbility?.description} · {character.specialAbility?.cooldownSeconds}s cooldown</div>
            <div className="operator-stats">
              <StatBar label="HEALTH" value={character.health} color={hue} />
              <StatBar label="MOVE SPEED" value={character.speed} color={hue} />
            </div>
            <div className="loadout-item-price">{character.price === 0 ? "STARTER OPERATOR" : `${character.price.toLocaleString()} COINS`}</div>
            <ItemAction item={character} type="character" owned={owned} equipped={equipped}
              busy={actions.busyId === character._id} onPurchase={purchase} onEquip={equip} />
          </div>
        </article>;
      })}</div>}
    <div className="loadout-bottom">
      <span>ACTIVE OPERATOR: <b>{preview?.name ?? "—"}</b></span>
      <div>
        <Link to="/weapons" className="button button-outline">WEAPON SELECT <ArrowRight size={14} /></Link>
        {preview && catalog.authenticated && catalog.inventory?.inventory?.unlockedCharacters?.some((item) => item._id === preview._id) &&
          equippedId !== preview._id && <button className="button button-primary" disabled={actions.busyId === preview._id}
            onClick={() => equip("character", preview)}>CONFIRM OPERATOR <ArrowRight size={15} /></button>}
      </div>
    </div>
  </div>;
}

export function WeaponsPage() {
  const catalog = useLoadoutCatalog("weapon");
  const actions = useItemActions("weapon");
  const [previewId, setPreviewId] = useState("");
  const equippedId = catalog.inventory?.inventory?.equippedItems?.weapon?._id;
  const coins = catalog.inventory?.coins ?? 0;
  const preview = catalog.items.find((item) => item._id === previewId);

  useEffect(() => {
    if (catalog.items.length && !previewId) setPreviewId(equippedId ?? catalog.items[0]._id);
  }, [catalog.items, equippedId, previewId]);

  const purchase = async (type, item) => {
    const result = await actions.purchase(item);
    if (result) {
      catalog.updateInventory(result);
      actions.clearError();
    }
  };
  const equip = async (type, item) => {
    const result = await actions.equip(item);
    if (result) {
      catalog.updateInventory(result);
      actions.clearError();
    }
  };

  return <div className="loadout-page">
    <PageHeading eyebrow="PERSONALIZE YOUR PLAY" title={<>PICK YOUR</>} highlight="EDGE."
      description="Weapon handling, damage, and ammunition are tuned by the server catalog."
      action={<span className="loadout-step">LOADOUT <b>02</b> <i>/</i> 02</span>} />
    <div className="loadout-intro">
      <span><span className="live-pulse" /> ARMORY // SECURE</span>
      <span>{catalog.items.length} WEAPONS · {catalog.authenticated ? `${coins.toLocaleString()} COINS` : "SIGN IN TO SAVE LOADOUT"}</span>
    </div>
    <CatalogError error={catalog.error || actions.error} onRetry={() => {
      actions.clearError();
      void catalog.refresh();
    }} />
    {catalog.loading
      ? <div className="loadout-empty">LOADING ARMORY…</div>
      : <div className="weapon-grid">{catalog.items.map((weapon, index) => {
        const hue = weapon.hue ?? "cyan";
        const Icon = weaponIcons[weapon.key] ?? Crosshair;
        const owned = catalog.inventory?.inventory?.unlockedWeapons?.some((item) => item._id === weapon._id) ?? weapon.price === 0;
        const equipped = equippedId === weapon._id;
        return <Panel key={weapon._id} className={`weapon-card weapon-${hue} ${previewId === weapon._id ? "weapon-focused" : ""}`}>
          <button className="loadout-card-select" onClick={() => setPreviewId(weapon._id)} aria-label={`Preview ${weapon.name}`}>
            <div className="weapon-art"><div className="weapon-art-grid" /><span className="weapon-index">ARMORY // 0{index + 1}</span>
              <div className="weapon-silhouette"><Icon size={61} strokeWidth={0.8} /><span>{weapon.key?.toUpperCase()}</span></div>
              <span className="weapon-ammo">{weapon.magazineCapacity} <i>ROUNDS</i></span>
              {equipped && <span className="operator-equipped"><Check size={12} /> EQUIPPED</span>}
            </div>
          </button>
          <div className="weapon-card-info">
            <div className="operator-role">{weapon.type}</div><h2>{weapon.name}</h2>
            <div className="weapon-stats">
              <StatBar label="DAMAGE / PROJECTILE" value={weapon.damage} color={hue} />
              <StatBar label="FIRE RATE / SEC" value={Number(weapon.fireRate).toFixed(1)} color={hue} />
              <StatBar label="RELOAD / SEC" value={Number(weapon.reloadSpeed).toFixed(1)} color={hue} />
              <StatBar label="BULLET SPEED" value={weapon.bulletSpeed} color={hue} />
            </div>
            <div className="loadout-weapon-meta"><span><Crosshair size={12} /> {weapon.projectilesPerShot} projectile{weapon.projectilesPerShot === 1 ? "" : "s"}</span>
              <span><Clock3 size={12} /> {weapon.magazineCapacity} rounds</span></div>
            <div className="loadout-item-price">{weapon.price === 0 ? "STARTER WEAPON" : `${weapon.price.toLocaleString()} COINS`}</div>
            <ItemAction item={weapon} type="weapon" owned={owned} equipped={equipped}
              busy={actions.busyId === weapon._id} onPurchase={purchase} onEquip={equip} />
          </div>
        </Panel>;
      })}</div>}
    <div className="loadout-bottom">
      <span>PRIMARY: <b>{preview?.name ?? "—"}</b></span>
      <div>
        <Link to="/characters" className="button button-outline">BACK TO OPERATORS</Link>
        {preview && catalog.authenticated && catalog.inventory?.inventory?.unlockedWeapons?.some((item) => item._id === preview._id) &&
          equippedId !== preview._id && <button className="button button-primary" disabled={actions.busyId === preview._id}
            onClick={() => equip("weapon", preview)}>EQUIP PRIMARY <Target size={15} /></button>}
      </div>
    </div>
  </div>;
}
