import React, { useEffect, useState, useContext, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Send,
  MessageSquare,
  ArrowLeft,
  ImagePlus,
  Mic,
  Square,
  Trash2,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../hooks/useAuth';
import { SocketContext } from '../context/SocketContext';
import { getInitials } from '../utils/helpers';
import { formatDate } from '../utils/formatDate';
import BackButton from '../components/common/BackButton';

const rawSocketUrl = import.meta.env.VITE_SOCKET_URL;
const isLocalSocket =
  rawSocketUrl && /^https?:\/\/(localhost|127\.0\.0\.1)/i.test(rawSocketUrl);
const BACKEND_ORIGIN =
  (import.meta.env.PROD && isLocalSocket ? '' : rawSocketUrl) ||
  (typeof window !== 'undefined' ? window.location.origin : '');

const resolveMediaUrl = (url) => {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  return `${BACKEND_ORIGIN}${url}`;
};

const formatSeconds = (sec) => {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
};

const Chat = () => {
  const { user } = useAuth();
  const { socket } = useContext(SocketContext);
  const [searchParams] = useSearchParams();
  const initialPeer = searchParams.get('peer');

  const [conversations, setConversations] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [activePeer, setActivePeer] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Voice recording state
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const timerRef = useRef(null);
  const cancelRecordingRef = useRef(false);

  const imageInputRef = useRef(null);
  const bottomRef = useRef(null);

  const loadConversations = async () => {
    try {
      const res = await api.get('/messages/conversations');
      setConversations(res.data.conversations || []);
    } catch {
      // ignore
    }
  };

  const loadContacts = async () => {
    try {
      const res = await api.get('/messages/contacts');
      setContacts(res.data.contacts || []);
    } catch {
      // ignore
    }
  };

  const loadMessages = async (peerId) => {
    try {
      const res = await api.get(`/messages/${peerId}`);
      setActivePeer(res.data.peer);
      setMessages(res.data.messages || []);
      if (socket) socket.emit('chat:join', { peerId });
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadConversations();
    loadContacts();
    if (initialPeer) {
      loadMessages(initialPeer);
    }
  }, [initialPeer]);

  useEffect(() => {
    if (!socket) return;
    const handleIncoming = (msg) => {
      setMessages((prev) => {
        if (prev.some((m) => m._id === msg._id)) return prev;
        return [...prev, msg];
      });
      loadConversations();
    };
    socket.on('chat:message', handleIncoming);
    return () => socket.off('chat:message', handleIncoming);
  }, [socket]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        cancelRecordingRef.current = true;
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  const appendSentMessage = (msg) => {
    setMessages((prev) => {
      if (prev.some((m) => m._id === msg._id)) return prev;
      return [...prev, msg];
    });
    loadConversations();
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim() || !activePeer?._id || sending) return;

    const content = text.trim();
    setText('');
    setSending(true);

    try {
      const res = await api.post('/messages', {
        recipientId: activePeer._id,
        content,
      });
      appendSentMessage(res.data.message);
    } catch {
      toast.error('Failed to send message');
    } finally {
      setSending(false);
    }
  };

  const handleImageSelect = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !activePeer?._id) return;

    const formData = new FormData();
    formData.append('recipientId', activePeer._id);
    formData.append('messageType', 'image');
    formData.append('media', file);

    setSending(true);
    try {
      const res = await api.post('/messages', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      appendSentMessage(res.data.message);
    } catch {
      toast.error('Failed to send image');
    } finally {
      setSending(false);
    }
  };

  const startVoiceRecording = async () => {
    if (!activePeer?._id) return;
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      toast.error('Voice recording is not supported in this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      cancelRecordingRef.current = false;

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        if (timerRef.current) clearInterval(timerRef.current);
        setRecording(false);
        setRecordSeconds(0);

        if (cancelRecordingRef.current || audioChunksRef.current.length === 0) {
          return;
        }

        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const formData = new FormData();
        formData.append('recipientId', activePeer._id);
        formData.append('messageType', 'voice');
        formData.append('media', audioBlob, `voice-${Date.now()}.webm`);

        setSending(true);
        try {
          const res = await api.post('/messages', formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
          });
          appendSentMessage(res.data.message);
        } catch {
          toast.error('Failed to send voice message');
        } finally {
          setSending(false);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      setRecordSeconds(0);
      timerRef.current = setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
    } catch {
      toast.error('Microphone permission denied or unavailable.');
    }
  };

  const stopAndSendVoice = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      cancelRecordingRef.current = false;
      mediaRecorderRef.current.stop();
    }
  };

  const cancelVoiceRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      cancelRecordingRef.current = true;
      mediaRecorderRef.current.stop();
    }
  };

  const availableContacts = contacts.filter(
    (contact) => !conversations.some((c) => c.peer?._id === contact._id)
  );

  const getLastMessagePreview = (msg) => {
    if (!msg) return '';
    if (msg.content) return msg.content;
    if (msg.messageType === 'image') return '📷 Image';
    if (msg.messageType === 'voice') return '🎤 Voice message';
    return '';
  };

  return (
    <div
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 flex flex-col bg-white'
          : 'flex h-[calc(100dvh-6.5rem)] flex-col'
      }
    >
      <div
        className={`${
          isFullscreen ? 'rounded-none border-0' : 'card-surface'
        } grid min-h-0 flex-1 overflow-hidden md:grid-cols-3`}
      >
        {/* Left Sidebar */}
        <div
          className={`${
            activePeer ? 'hidden md:block' : 'block'
          } space-y-4 overflow-y-auto border-r border-stone-100 p-3`}
        >
          <div className="flex items-center gap-2 px-2">
            {isFullscreen && (
              <BackButton fallback={user?.role ? `/${user.role}/dashboard` : '/'} />
            )}
            <h1 className="text-lg font-extrabold text-stone-900">Messages</h1>
          </div>

          <div>
            <p className="mb-2 px-2 text-xs font-bold uppercase tracking-wider text-stone-400">
              Conversations
            </p>
            {conversations.length === 0 ? (
              <p className="px-2 py-2 text-xs text-stone-400">No conversations yet.</p>
            ) : (
              <div className="space-y-1">
                {conversations.map((c) => (
                  <button
                    key={c.conversationId}
                    onClick={() => loadMessages(c.peer._id)}
                    className={`flex w-full items-center gap-3 rounded-xl p-3 text-left transition ${
                      activePeer?._id === c.peer._id ? 'bg-teal-50' : 'hover:bg-stone-50'
                    }`}
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal-700 text-xs font-bold text-white">
                      {getInitials(c.peer.name)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-stone-900">{c.peer.name}</p>
                      <p className="truncate text-xs text-stone-500">
                        {getLastMessagePreview(c.lastMessage)}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {availableContacts.length > 0 && (
            <div className="border-t border-stone-100 pt-3">
              <p className="mb-2 px-2 text-xs font-bold uppercase tracking-wider text-stone-400">
                {user?.role === 'admin' ? 'Customers & Providers' : 'Admin Support'}
              </p>
              <div className="space-y-1">
                {availableContacts.map((contact) => (
                  <button
                    key={contact._id}
                    onClick={() => loadMessages(contact._id)}
                    className={`flex w-full items-center gap-3 rounded-xl p-2.5 text-left transition ${
                      activePeer?._id === contact._id ? 'bg-teal-50' : 'hover:bg-stone-50'
                    }`}
                  >
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-stone-200 text-xs font-bold text-stone-700">
                      {getInitials(contact.name)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-stone-900">{contact.name}</p>
                      <p className="truncate text-[11px] capitalize text-stone-400">{contact.role}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Chat Area */}
        <div
          className={`${
            activePeer ? 'flex' : 'hidden md:flex'
          } min-h-0 flex-col md:col-span-2`}
        >
          {activePeer ? (
            <>
              <div className="flex items-center justify-between border-b border-stone-100 bg-white px-4 py-3 sm:px-5">
                <div className="flex min-w-0 items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setActivePeer(null)}
                    className="rounded-lg p-1.5 text-stone-600 hover:bg-stone-100 md:hidden"
                    aria-label="Back to conversations"
                  >
                    <ArrowLeft className="h-5 w-5" />
                  </button>
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-700 text-xs font-bold text-white">
                    {getInitials(activePeer.name)}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-stone-900">{activePeer.name}</p>
                    <p className="text-xs capitalize text-stone-400">{activePeer.role}</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsFullscreen((v) => !v)}
                  className="rounded-lg p-2 text-stone-500 transition hover:bg-stone-100 hover:text-stone-800"
                  title={isFullscreen ? 'Exit Full Screen' : 'Full Screen'}
                  aria-label={isFullscreen ? 'Exit Full Screen' : 'Full Screen'}
                >
                  {isFullscreen ? (
                    <Minimize2 className="h-4 w-4" />
                  ) : (
                    <Maximize2 className="h-4 w-4" />
                  )}
                </button>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto bg-[#FAF9F6] p-4 sm:p-5">
                {messages.map((m) => {
                  const isMine = m.sender?._id === user?._id || m.sender === user?._id;
                  const mediaSrc = resolveMediaUrl(m.mediaUrl);
                  return (
                    <div key={m._id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-sm shadow-sm sm:max-w-[75%] ${
                          isMine
                            ? 'bg-teal-700 text-white'
                            : 'border border-stone-200 bg-white text-stone-800'
                        }`}
                      >
                        {m.messageType === 'image' && mediaSrc && (
                          <a href={mediaSrc} target="_blank" rel="noopener noreferrer" className="block">
                            <img
                              src={mediaSrc}
                              alt="Chat attachment"
                              className="mb-1.5 max-h-60 w-auto rounded-xl object-cover"
                            />
                          </a>
                        )}

                        {m.messageType === 'voice' && mediaSrc && (
                          <audio
                            controls
                            src={mediaSrc}
                            className="mb-1 h-9 w-56 max-w-full sm:w-64"
                          />
                        )}

                        {m.content && <p>{m.content}</p>}
                        <p
                          className={`mt-1 text-[10px] ${
                            isMine ? 'text-teal-100' : 'text-stone-400'
                          }`}
                        >
                          {formatDate(m.createdAt, true)}
                        </p>
                      </div>
                    </div>
                  );
                })}
                <div ref={bottomRef} />
              </div>

              <div className="border-t border-stone-100 bg-white p-3">
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageSelect}
                  className="hidden"
                />

                {recording ? (
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2">
                    <div className="flex items-center gap-2.5">
                      <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-rose-600" />
                      <span className="text-xs font-bold text-rose-700">
                        Recording voice... {formatSeconds(recordSeconds)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={cancelVoiceRecording}
                        className="rounded-lg p-1.5 text-stone-500 hover:bg-white hover:text-rose-600"
                        title="Cancel"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={stopAndSendVoice}
                        className="btn-primary px-3 py-1.5 text-xs"
                      >
                        <Square className="h-3.5 w-3.5 fill-current" /> Send Voice
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSend} className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={sending}
                      onClick={() => imageInputRef.current?.click()}
                      className="rounded-xl border border-stone-200 p-2.5 text-stone-600 transition hover:bg-stone-100 hover:text-teal-700 disabled:opacity-50"
                      title="Send Image"
                      aria-label="Send Image"
                    >
                      <ImagePlus className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      disabled={sending}
                      onClick={startVoiceRecording}
                      className="rounded-xl border border-stone-200 p-2.5 text-stone-600 transition hover:bg-stone-100 hover:text-teal-700 disabled:opacity-50"
                      title="Record Voice Message"
                      aria-label="Record Voice Message"
                    >
                      <Mic className="h-4 w-4" />
                    </button>

                    <input
                      type="text"
                      placeholder="Type a message..."
                      value={text}
                      onChange={(e) => setText(e.target.value)}
                      className="input-field flex-1"
                    />

                    <button
                      type="submit"
                      disabled={sending || !text.trim()}
                      className="btn-primary px-4 py-2.5"
                      aria-label="Send message"
                    >
                      <Send className="h-4 w-4" />
                    </button>
                  </form>
                )}
              </div>
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
              <MessageSquare className="mb-3 h-10 w-10 text-stone-300" />
              <p className="text-sm font-semibold text-stone-600">
                Select a conversation to start chatting
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Chat;
