import { io } from "socket.io-client";

const configuredSocketUrl = import.meta.env.VITE_SOCKET_URL?.trim().replace(/\/+$/, "");

export const SOCKET_EVENTS = Object.freeze({
  ROOM_CREATE: "room:create",
  ROOM_JOIN: "room:join",
  ROOM_LEAVE: "room:leave",
  PLAYER_JOINED: "player:joined",
  PLAYER_LEFT: "player:left",
  ROOM_STATE: "room:state",
  PLAYER_INPUT: "player:input",
  PLAYER_RELOAD: "player:reload",
  PLAYER_ABILITY: "player:ability",
  PLAYER_SHOT: "player:shot",
  PLAYER_DAMAGED: "player:damaged",
  PLAYER_DIED: "player:died",
  PLAYER_RESPAWNED: "player:respawned",
  MATCH_COUNTDOWN: "match:countdown",
  MATCH_STARTED: "match:started",
  MATCH_ENDED: "match:ended",
  ERROR: "arena:error",
  PRESENCE_CHANGED: "social:presence",
  FRIEND_REQUEST: "social:friend:request",
  FRIEND_UPDATE: "social:friend:update",
  CHAT_SEND: "social:chat:send",
  CHAT_MESSAGE: "social:chat:message",
  FRIEND_INVITE: "social:friend:invite",
  ROOM_INVITE: "social:room:invite",
  ROOM_START: "room:start",
});

export function createSocket(token) {
  return io(configuredSocketUrl || undefined, {
    autoConnect: false,
    auth: { token },
    reconnection: false,
    transports: ["websocket"],
  });
}
