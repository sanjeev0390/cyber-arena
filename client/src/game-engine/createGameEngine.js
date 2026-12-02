import { getPublicGameState, createGameState } from "./state.js";
import { renderGame } from "./renderGame.js";
import { stepGame, triggerAbility, triggerReload } from "./updateGame.js";
import { createSocket, SOCKET_EVENTS as E } from "../services/socket.js";

const KEY_MAP = Object.freeze({
  w: "up",
  a: "left",
  s: "down",
  d: "right",
  arrowup: "up",
  arrowleft: "left",
  arrowdown: "down",
  arrowright: "right",
});
const INTERPOLATION_DELAY_MS = 100;

export function createGameEngine(canvas, {
  mode = "practice",
  nickname = "NOVA_ZERO",
  character,
  weapon,
  roomAction = "",
  roomId = "",
  privateRoom = false,
  maxPlayers = 4,
  token = "",
  onState = () => {},
  onConnection = () => {},
} = {}) {
  const context = canvas.getContext("2d", { alpha: false });
  if (!context) throw new Error("Unable to initialize the game canvas.");

  let state = createGameState({ mode, nickname, character, weapon });
  let frameId = 0;
  let lastFrameTime = 0;
  let viewport = { width: canvas.clientWidth, height: canvas.clientHeight };
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let escapeHeld = false;
  let abilityHeld = false;
  let destroyed = false;
  let finishNotified = false;
  const online = roomAction === "create" || roomAction === "join";
  if (online) {
    state.bots = [];
    state.phase = "connecting";
    state.players = [];
    state.connectionStatus = "connecting";
    state.roomId = roomId;
  }
  let socket = null;
  let lastInputSent = 0;
  let lastStateNotified = 0;
  const remoteSnapshots = new Map();

  const notifyState = () => onState({
    ...getPublicGameState(state),
    online,
    phase: state.phase ?? (state.paused ? "paused" : "active"),
    roomId: state.roomId ?? roomId,
    players: state.players ?? [],
    winnerId: state.winnerId ?? null,
    playerId: state.player.id,
    winningTeam: state.winningTeam ?? null,
    connectionStatus: state.connectionStatus ?? (online ? "connecting" : "local"),
    connectionError: state.connectionError ?? "",
    startsIn: state.startsIn ?? 0,
    isPrivate: state.isPrivate ?? false,
    ownerId: state.ownerId ?? "",
    maxPlayers: state.maxPlayers ?? 4,
    roomMessages: state.roomMessages ?? [],
    scores: state.scores ?? state.teamScores,
  });

  const applySnapshot = (snapshot) => {
    if (!snapshot || !Array.isArray(snapshot.players)) return;
    state.mode = snapshot.mode;
    state.phase = snapshot.phase;
    state.roomId = snapshot.roomId;
    state.isPrivate = snapshot.isPrivate === true;
    state.ownerId = snapshot.ownerId ?? "";
    state.maxPlayers = snapshot.maxPlayers ?? 4;
    state.elapsed = snapshot.elapsed;
    state.timeRemaining = snapshot.timeRemaining;
    state.scoreLimit = snapshot.scoreLimit;
    state.scores = snapshot.scores;
    state.teamScores = snapshot.scores;
    state.players = snapshot.players;
    state.startsIn = snapshot.startsIn ?? 0;
    const self = snapshot.players.find((player) => player.id === state.player.id);
    if (self) {
      state.player = {
        ...state.player,
        ...self,
        id: self.id,
        maxHealth: self.maxHealth,
        ammo: self.ammo,
        kills: self.kills,
        deaths: self.deaths,
        reloadTimer: self.reloading ? 1 : 0,
        character: self.character ?? state.player.character,
        weapon: self.weapon ?? state.player.weapon,
        shieldTimer: self.shieldSeconds ?? 0,
        invisibilityTimer: self.invisibilitySeconds ?? 0,
        abilityCooldown: self.abilityCooldown ?? 0,
        visible: self.visible,
      };
      state.nickname = self.username;
    }
    const snapshotTime = performance.now();
    const remotePlayers = snapshot.players.filter((player) => player.id !== state.player.id);
    const remoteIds = new Set(remotePlayers.map((player) => player.id));
    for (const playerId of remoteSnapshots.keys()) {
      if (!remoteIds.has(playerId)) remoteSnapshots.delete(playerId);
    }
    state.bots = remotePlayers.map((player) => {
        const history = remoteSnapshots.get(player.id) ?? [];
        history.push({ time: snapshotTime, x: player.x, y: player.y, angle: player.angle });
        if (history.length > 4) history.shift();
        remoteSnapshots.set(player.id, history);
        return { ...player, name: player.username, speed: 0 };
    });
    state.bullets = snapshot.bullets;
    if (performance.now() - lastStateNotified > 250) {
      lastStateNotified = performance.now();
      notifyState();
    }
  };

  const interpolateRemotePlayers = (now) => {
    const renderTime = now - INTERPOLATION_DELAY_MS;
    for (const player of state.bots) {
      const history = remoteSnapshots.get(player.id);
      if (!history?.length) continue;
      let before = history[0];
      let after = history[history.length - 1];
      for (let index = 1; index < history.length; index += 1) {
        if (history[index].time >= renderTime) {
          before = history[index - 1];
          after = history[index];
          break;
        }
      }
      const duration = after.time - before.time;
      const ratio = duration > 0
        ? Math.max(0, Math.min(1, (renderTime - before.time) / duration))
        : 1;
      player.x = before.x + (after.x - before.x) * ratio;
      player.y = before.y + (after.y - before.y) * ratio;
      let angleDelta = after.angle - before.angle;
      while (angleDelta > Math.PI) angleDelta -= Math.PI * 2;
      while (angleDelta < -Math.PI) angleDelta += Math.PI * 2;
      player.angle = before.angle + angleDelta * ratio;
    }
  };

  const connectOnline = () => {
    if (!token) {
      state.connectionStatus = "error";
      state.connectionError = "Sign in to create or join an online room.";
      onConnection({ status: "error", error: state.connectionError });
      notifyState();
      return;
    }
    socket = createSocket(token);
    socket.on("connect", () => {
      onConnection({ status: "connected" });
      const event = roomAction === "create" ? E.ROOM_CREATE : E.ROOM_JOIN;
      const payload = roomAction === "create"
        ? { mode, isPrivate: privateRoom, maxPlayers }
        : { roomId };
      socket.emit(event, payload, (response) => {
        if (!response?.ok) {
          state.connectionStatus = "error";
          state.connectionError = response?.error ?? "Unable to enter the game room.";
          onConnection({ status: "error", error: state.connectionError });
          notifyState();
          return;
        }
        state.player.id = response.playerId;
        state.roomId = response.roomId;
        state.mode = response.mode;
        state.phase = response.phase;
        state.isPrivate = response.isPrivate === true;
        state.ownerId = response.ownerId ?? "";
        state.maxPlayers = response.maxPlayers ?? 4;
        state.connectionStatus = "joined";
        onConnection({ status: "joined", roomId: response.roomId, mode: response.mode });
        notifyState();
      });
    });
    socket.on("connect_error", (error) => {
      state.connectionStatus = "error";
      state.connectionError = error.message || "Unable to connect to the game server.";
      onConnection({ status: "error", error: state.connectionError });
      notifyState();
    });
    socket.on("disconnect", (reason) => {
      if (destroyed) return;
      state.connectionStatus = "disconnected";
      onConnection({ status: "disconnected", error: reason });
      notifyState();
    });
    socket.on(E.ROOM_STATE, applySnapshot);
    socket.on(E.CHAT_MESSAGE, (message) => {
      if (message.scope !== "room" || message.roomId !== state.roomId) return;
      state.roomMessages = [...(state.roomMessages ?? []), message].slice(-60);
      notifyState();
    });
    socket.on(E.MATCH_COUNTDOWN, ({ startsIn }) => {
      state.phase = "countdown";
      state.startsIn = startsIn;
      notifyState();
    });
    socket.on(E.MATCH_STARTED, applySnapshot);
    socket.on(E.MATCH_ENDED, (result) => {
      state.phase = "finished";
      state.finished = true;
      state.paused = true;
      state.winnerId = result.winner;
      state.winningTeam = result.winningTeam;
      state.endReason = result.reason;
      state.players = state.players.map((player) => {
        const finalPlayer = result.players.find((resultPlayer) => resultPlayer.userId === player.id);
        return finalPlayer ? { ...player, kills: finalPlayer.kills, deaths: finalPlayer.deaths } : player;
      });
      const finalSelf = result.players.find((player) => player.userId === state.player.id);
      state.player.kills = finalSelf?.kills ?? state.player.kills;
      state.player.deaths = finalSelf?.deaths ?? state.player.deaths;
      notifyState();
    });
    socket.on(E.ERROR, ({ message }) => {
      state.connectionStatus = "error";
      state.connectionError = message || "The game server reported an error.";
      onConnection({ status: "error", error: state.connectionError });
      notifyState();
    });
    socket.connect();
  };

  const resizeCanvas = (width = canvas.getBoundingClientRect().width, height = canvas.getBoundingClientRect().height) => {
    if (width <= 0 || height <= 0) return;
    viewport = { width, height };
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(viewport.width * dpr));
    canvas.height = Math.max(1, Math.round(viewport.height * dpr));
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    renderGame(context, state, viewport.width, viewport.height);
  };
  const resizeObserver = new ResizeObserver(([entry]) => {
    resizeCanvas(entry.contentRect.width, entry.contentRect.height);
  });

  const updatePointer = (event) => {
    const rect = canvas.getBoundingClientRect();
    state.input.mouseX = event.clientX - rect.left;
    state.input.mouseY = event.clientY - rect.top;
    state.player.angle = Math.atan2(
      state.input.mouseY + state.camera.y - state.player.y,
      state.input.mouseX + state.camera.x - state.player.x,
    );
  };

  const onPointerMove = (event) => updatePointer(event);
  const onPointerDown = (event) => {
    if (event.button !== 0 || state.paused || state.finished) return;
    canvas.focus({ preventScroll: true });
    updatePointer(event);
    state.input.firing = true;
    state.input.fireRequested = true;
    if (canvas.setPointerCapture) canvas.setPointerCapture(event.pointerId);
  };
  const onPointerUp = () => {
    state.input.firing = false;
    state.input.fireRequested = false;
  };
  const onContextMenu = (event) => event.preventDefault();
  const onKeyDown = (event) => {
    const key = event.key.toLowerCase();
    if (KEY_MAP[key]) {
      state.input[KEY_MAP[key]] = true;
      if (event.target === canvas) event.preventDefault();
      return;
    }
    if (key === "escape" && !escapeHeld) {
      escapeHeld = true;
      event.preventDefault();
      if (!online && !state.finished) state.paused = !state.paused;
      notifyState();
    } else if (key === " " && !abilityHeld) {
      abilityHeld = true;
      event.preventDefault();
      if (!state.paused && !state.finished) {
        if (online) socket?.emit(E.PLAYER_ABILITY);
        else triggerAbility(state);
      }
    } else if (key === "r" && !state.paused && !state.finished) {
      if (online) socket?.emit(E.PLAYER_RELOAD);
      else triggerReload(state);
    }
  };
  const onKeyUp = (event) => {
    const key = event.key.toLowerCase();
    if (KEY_MAP[key]) state.input[KEY_MAP[key]] = false;
    if (key === "escape") escapeHeld = false;
    if (key === " ") abilityHeld = false;
  };
  const onWindowBlur = () => {
    state.input.up = false;
    state.input.down = false;
    state.input.left = false;
    state.input.right = false;
    state.input.firing = false;
    state.input.fireRequested = false;
  };
  const onVisibilityChange = () => {
    if (document.hidden && !state.finished) {
      if (online) {
        state.input.up = false;
        state.input.down = false;
        state.input.left = false;
        state.input.right = false;
        state.input.firing = false;
        state.input.fireRequested = false;
      } else {
        state.paused = true;
      }
      notifyState();
    }
  };

  const loop = (now) => {
    if (destroyed) return;
    const delta = lastFrameTime === 0 ? 0 : (now - lastFrameTime) / 1000;
    lastFrameTime = now;
    if (!online && !state.paused) {
      stepGame(state, delta, viewport);
      renderGame(context, state, viewport.width, viewport.height);
      if (state.finished && !finishNotified) {
        finishNotified = true;
        notifyState();
      }
    } else if (online) {
      interpolateRemotePlayers(now);
      const cameraTargetX = Math.max(0, Math.min(state.world.width - viewport.width, state.player.x - viewport.width / 2));
      const cameraTargetY = Math.max(0, Math.min(state.world.height - viewport.height, state.player.y - viewport.height / 2));
      const easing = Math.min(1, delta * 9);
      state.camera.x += (cameraTargetX - state.camera.x) * easing;
      state.camera.y += (cameraTargetY - state.camera.y) * easing;
      if (socket?.connected && state.phase === "active" && now - lastInputSent >= 50) {
        lastInputSent = now;
        socket.emit(E.PLAYER_INPUT, {
          up: state.input.up,
          down: state.input.down,
          left: state.input.left,
          right: state.input.right,
          firing: state.input.firing,
          angle: state.player.angle,
        });
      }
      renderGame(context, state, viewport.width, viewport.height);
    }
    frameId = requestAnimationFrame(loop);
  };

  resizeObserver.observe(canvas);
  resizeCanvas();
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("contextmenu", onContextMenu);
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", onWindowBlur);
  document.addEventListener("visibilitychange", onVisibilityChange);
  if (online) connectOnline();
  notifyState();
  frameId = requestAnimationFrame(loop);

  return {
    setPaused(paused) {
      if (online) return;
      if (state.finished) return;
      state.paused = paused;
      if (paused) onWindowBlur();
      notifyState();
    },
    restart() {
      if (online) return;
      state = createGameState({ mode, nickname, character, weapon });
      lastFrameTime = 0;
      finishNotified = false;
      notifyState();
    },
    setControl(control, active) {
      if (control in state.input && !state.paused && !state.finished) {
        state.input[control] = active;
      }
    },
    useAbility() {
      if (state.paused || state.finished) return;
      if (online) socket?.emit(E.PLAYER_ABILITY);
      else triggerAbility(state);
    },
    reload() {
      if (online) {
        if (socket?.connected) socket.emit(E.PLAYER_RELOAD);
      } else if (!state.paused && !state.finished) {
        triggerReload(state);
      }
    },
    startMatch(callback = () => {}) {
      if (!socket?.connected) {
        callback({ ok: false, error: "Not connected to the room server." });
        return;
      }
      socket.emit(E.ROOM_START, callback);
    },
    inviteFriend(targetUserId, callback = () => {}) {
      if (!socket?.connected) {
        callback({ ok: false, error: "Not connected to the room server." });
        return;
      }
      socket.emit(E.FRIEND_INVITE, { targetUserId, roomId: state.roomId }, callback);
    },
    sendRoomMessage(text, callback = () => {}) {
      if (!socket?.connected) {
        callback({ ok: false, error: "Not connected to the room server." });
        return;
      }
      socket.emit(E.CHAT_SEND, { scope: "room", roomId: state.roomId, text }, callback);
    },
    getSnapshot() {
      return getPublicGameState(state);
    },
    destroy() {
      destroyed = true;
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("contextmenu", onContextMenu);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onWindowBlur);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      socket?.disconnect();
    },
  };
}
