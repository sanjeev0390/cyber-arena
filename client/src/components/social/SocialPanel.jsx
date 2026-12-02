import { useEffect, useRef, useState } from "react";
import { ArrowRight, Check, MessageSquare, Radio, Search, Send, UserPlus, Users, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Avatar, Panel } from "../common/UI.jsx";
import { SOCKET_EVENTS as E, createSocket } from "../../services/socket.js";
import {
  fetchChatHistory,
  fetchFriends,
  removeFriendship,
  respondFriendRequest,
  searchPlayers,
  sendFriendRequest,
} from "../../services/social.js";

export function SocialPanel({ notify }) {
  const navigate = useNavigate();
  const token = localStorage.getItem("arena.token") ?? "";
  const userId = localStorage.getItem("arena.userId") ?? "";
  const [socket, setSocket] = useState(null);
  const [friends, setFriends] = useState([]);
  const [incoming, setIncoming] = useState([]);
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [selectedFriend, setSelectedFriend] = useState(null);
  const [chatScope, setChatScope] = useState("global");
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [invites, setInvites] = useState([]);
  const [error, setError] = useState("");
  const activeFriendRef = useRef(null);
  activeFriendRef.current = selectedFriend;

  const reloadFriends = async () => {
    const data = await fetchFriends();
    setFriends(data.friends);
    setIncoming(data.incomingRequests);
  };

  useEffect(() => {
    if (!token) return undefined;
    let active = true;
    const connection = createSocket(token);
    connection.on("connect", () => {
      if (active) setError("");
    });
    connection.on("connect_error", (connectError) => {
      if (active) setError(connectError.message || "Unable to connect to social services.");
    });
    connection.on(E.PRESENCE_CHANGED, ({ userId: changedId, online }) => {
      setFriends((current) => current.map((friend) =>
        friend.user._id === changedId ? { ...friend, user: { ...friend.user, online } } : friend,
      ));
    });
    connection.on(E.FRIEND_REQUEST, ({ username }) => {
      reloadFriends().catch((loadError) => setError(loadError.message || "Unable to refresh friend requests."));
      if (username) notify(`${username} sent you a friend request.`);
    });
    connection.on(E.FRIEND_UPDATE, () => {
      reloadFriends().catch((loadError) => setError(loadError.message || "Unable to refresh friends."));
    });
    connection.on(E.CHAT_MESSAGE, (message) => {
      if (message.scope === "global") {
        setMessages((current) => [...current, message].slice(-100));
        return;
      }
      const selected = activeFriendRef.current;
      if (message.scope === "direct" && selected &&
          (message.sender._id === selected.user._id || message.recipientId === selected.user._id)) {
        setMessages((current) => [...current, message].slice(-100));
      }
    });
    connection.on(E.ROOM_INVITE, (invite) => {
      setInvites((current) => [invite, ...current.filter((item) => item.roomId !== invite.roomId)].slice(0, 5));
    });
    connection.connect();
    setSocket(connection);
    reloadFriends().catch((loadError) => {
      if (active) setError(loadError.message || "Unable to load your friends.");
    });
    return () => {
      active = false;
      connection.disconnect();
    };
  }, [notify, token]);

  useEffect(() => {
    if (!token) return undefined;
    let active = true;
    const scope = chatScope === "global" ? "global" : "direct";
    setMessages([]);
    fetchChatHistory({ scope, targetUserId: scope === "direct" ? selectedFriend?.user._id : undefined })
      .then(({ messages: history }) => {
        if (active) {
          setMessages(history.map((message) => ({
            ...message,
            id: message._id,
            sender: { _id: message.sender._id, username: message.sender.username },
          })));
        }
      }).catch((loadError) => {
        if (active) setError(loadError.message || "Unable to load chat history.");
      });
    return () => { active = false; };
  }, [chatScope, selectedFriend, token]);

  const runAction = async (action) => {
    try {
      await action();
      await reloadFriends();
      setError("");
    } catch (actionError) {
      setError(actionError.message || "Social action failed.");
    }
  };

  const search = async (event) => {
    event.preventDefault();
    if (query.trim().length < 2) return;
    try {
      const { players } = await searchPlayers(query.trim());
      setSearchResults(players);
      setError("");
    } catch (searchError) {
      setError(searchError.message || "Unable to search players.");
    }
  };

  const selectFriend = (friend) => {
    setSelectedFriend(friend);
    setChatScope("direct");
  };

  const sendMessage = (event) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text || !socket?.connected) return;
    socket.emit(E.CHAT_SEND, {
      scope: chatScope,
      ...(chatScope === "direct" ? { targetUserId: selectedFriend?.user._id } : {}),
      text,
    }, (response) => {
      if (!response?.ok) {
        setError(response?.error ?? "Message could not be sent.");
        return;
      }
      setDraft("");
      setError("");
    });
  };

  return <Panel className="social-panel">
    <div className="panel-title-row"><div><span className="panel-kicker">SQUAD NETWORK</span><h2><Users size={15} /> FRIENDS <span className="friend-count">{friends.length}</span></h2></div><span className="online-count">{friends.filter((friend) => friend.user.online).length} ONLINE <i /></span></div>
    {!token ? <p className="social-empty">Sign in to chat, manage friends, and receive room invites.</p> : <>
      {invites.length > 0 && <div className="social-invites">{invites.map((invite) => <div key={invite.roomId}><span><Radio size={13} /> {invite.owner} invited you · {invite.roomId}</span><button onClick={() => navigate(`/game?mode=${invite.mode}&action=join&room=${invite.roomId}`)}>JOIN</button></div>)}</div>}
      {incoming.length > 0 && <div className="social-requests"><span>FRIEND REQUESTS</span>{incoming.map((request) => <div key={request.friendshipId}><b>{request.user.username}</b><button aria-label={`Accept ${request.user.username}`} onClick={() => runAction(() => respondFriendRequest(request.friendshipId, "accept"))}><Check size={14} /></button><button aria-label={`Reject ${request.user.username}`} onClick={() => runAction(() => respondFriendRequest(request.friendshipId, "decline"))}><X size={14} /></button></div>)}</div>}
      <form className="social-search" onSubmit={search}><Search size={14} /><input value={query} onChange={(event) => setQuery(event.target.value)} minLength={2} maxLength={24} placeholder="Find operators by username" /><button type="submit">SEARCH</button></form>
      {searchResults.length > 0 && <div className="social-search-results">{searchResults.map((result) => <div key={result._id}><span>{result.username} · {result.online ? "ONLINE" : "OFFLINE"}</span>{result.friendshipStatus === "none" ? <button onClick={() => runAction(async () => { await sendFriendRequest(result._id); setSearchResults((current) => current.map((item) => item._id === result._id ? { ...item, friendshipStatus: "pending" } : item)); })}><UserPlus size={13} /> ADD</button> : <small>{result.friendshipStatus.toUpperCase()}</small>}</div>)}</div>}
      <div className="social-friends-list">{friends.map((friend) => <div className="social-friend-row" key={friend.friendshipId}><button className="social-friend-main" onClick={() => selectFriend(friend)}><Avatar name={friend.user.username} size="sm" /><span><b>{friend.user.username}</b><small><i className={friend.user.online ? "presence-online" : ""} /> {friend.user.online ? "ONLINE" : "OFFLINE"}</small></span></button><button aria-label={`Message ${friend.user.username}`} onClick={() => selectFriend(friend)}><MessageSquare size={13} /></button><button aria-label={`Remove ${friend.user.username}`} onClick={() => runAction(async () => { await removeFriendship(friend.friendshipId); if (selectedFriend?.friendshipId === friend.friendshipId) { setSelectedFriend(null); setChatScope("global"); } })}><X size={13} /></button></div>)}</div>
      <div className="social-chat-heading"><div><span className="panel-kicker">LIVE COMMS</span><b>{chatScope === "global" ? "GLOBAL CHAT" : selectedFriend?.user.username ?? "SELECT A FRIEND"}</b></div><button className={chatScope === "global" ? "chat-tab-active" : ""} onClick={() => setChatScope("global")}>GLOBAL</button></div>
      <div className="social-chat-messages" aria-live="polite">{messages.slice(-40).map((message) => <p key={message.id}><b>{message.sender.username}</b><span>{message.text}</span><time>{new Date(message.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</time></p>)}{messages.length === 0 && <small>{chatScope === "global" ? "No global messages yet. Start the conversation." : "No messages yet. Send your friend a message."}</small>}</div>
      <form className="social-chat-compose" onSubmit={sendMessage}><input aria-label="Chat message" maxLength={500} value={draft} onChange={(event) => setDraft(event.target.value)} placeholder={chatScope === "direct" && !selectedFriend ? "Select a friend first" : "Type a message…"} disabled={chatScope === "direct" && !selectedFriend} /><button type="submit" disabled={!draft.trim() || (chatScope === "direct" && !selectedFriend)} aria-label="Send message"><Send size={14} /></button></form>
      {chatScope === "direct" && selectedFriend && <button className="chat-back-global" onClick={() => setChatScope("global")}><ArrowRight size={12} /> BACK TO GLOBAL</button>}
      {error && <p className="social-error" role="alert">{error}</p>}
    </>}
  </Panel>;
}
