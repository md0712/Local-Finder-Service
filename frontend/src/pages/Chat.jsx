import React, { useEffect, useState, useContext, useRef } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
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
  Check,
  CheckCheck,
  Calendar,
  ShieldCheck,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../hooks/useAuth';
import { SocketContext } from '../context/SocketContext';
import { getInitials, getErrorMessage } from '../utils/helpers';
import { formatDate } from '../utils/formatDate';
import BackButton from '../components/common/BackButton';
import BookingStatus from '../components/booking/BookingStatus';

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
  const initialBookingId = searchParams.get('bookingId');
  const initialPeer = searchParams.get('peer');

  const [bookingConversations, setBookingConversations] = useState([]);
  const [supportConversations, setSupportConversations] = useState([]);
  const [supportContacts, setSupportContacts] = useState([]);
  const [activeBooking, setActiveBooking] = useState(null);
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

  const loadBookingConversations = async () => {
    try {
      const res = await api.get('/messages/bookings');
      setBookingConversations(res.data.conversations || []);
    } catch {
      // ignore
    }
  };

  const loadSupportData = async () => {
    try {
      const [convRes, contactRes] = await Promise.all([
        api.get('/messages/conversations'),
        api.get('/messages/contacts'),
      ]);
      setSupportConversations(convRes.data.conversations || []);
      setSupportContacts(contactRes.data.contacts || []);
    } catch {
      // ignore
    }
  };

  const loadBookingMessages = async (bookingId) => {
    try {
      const res = await api.get(`/messages/booking/${bookingId}`);
      setActiveBooking(res.data.booking);
      setActivePeer(res.data.peer);
      setMessages(res.data.messages || []);
      if (socket) socket.emit('chat:join', { bookingId });
      loadBookingConversations();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Unable to open booking conversation'));
    }
  };

  const loadSupportMessages = async (peerId) => {
    try {
      const res = await api.get(`/messages/${peerId}`);
      setActiveBooking(null);
      setActivePeer(res.data.peer);
      setMessages(res.data.messages || []);
      if (socket) socket.emit('chat:join', { peerId });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Unable to open support chat'));
    }
  };

  useEffect(() => {
    loadBookingConversations();
    loadSupportData();
    if (initialBookingId) {
      loadBookingMessages(initialBookingId);
    } else if (initialPeer) {
      loadSupportMessages(initialPeer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialBookingId, initialPeer]);

  useEffect(() => {
    if (!socket) return;
    const handleIncoming = (msg) => {
      const matchesActiveBooking =
        activeBooking && msg.booking && String(msg.booking) === String(activeBooking._id);
      const matchesSupport =
        !activeBooking &&
        activePeer &&
        !msg.booking &&
        (String(msg.sender?._id || msg.sender) === String(activePeer._id) ||
          String(msg.recipient?._id || msg.recipient) === String(activePeer._id));

      if (matchesActiveBooking || matchesSupport) {
        setMessages((prev) => {
          if (prev.some((m) => m._id === msg._id)) return prev;
          return [...prev, msg];
        });
      }
      loadBookingConversations();
      loadSupportData();
    };
    socket.on('chat:message', handleIncoming);
    return () => socket.off('chat:message', handleIncoming);
  }, [socket, activeBooking, activePeer]);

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
    loadBookingConversations();
    loadSupportData();
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim() || (!activeBooking?._id && !activePeer?._id) || sending) return;

    const content = text.trim();
    setText('');
    setSending(true);

    try {
      const payload = activeBooking?._id
        ? { bookingId: activeBooking._id, content }
        : { recipientId: activePeer._id, content };
      const res = await api.post('/messages', payload);
      appendSentMessage(res.data.message);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to send message'));
    } finally {
      setSending(false);
    }
  };

  const handleImageSelect = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || (!activeBooking?._id && !activePeer?._id)) return;

    const formData = new FormData();
    if (activeBooking?._id) {
      formData.append('bookingId', activeBooking._id);
    } else {
      formData.append('recipientId', activePeer._id);
    }
    formData.append('messageType', 'image');
    formData.append('media', file);

    setSending(true);
    try {
      const res = await api.post('/messages', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      appendSentMessage(res.data.message);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to send image'));
    } finally {
      setSending(false);
    }
  };

  const startVoiceRecording = async () => {
    if (!activeBooking?._id && !activePeer?._id) return;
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
        if (activeBooking?._id) {
          formData.append('bookingId', activeBooking._id);
        } else if (activePeer?._id) {
          formData.append('recipientId', activePeer._id);
        }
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

  const availableSupportContacts = supportContacts.filter(
    (contact) => !supportConversations.some((c) => c.peer?._id === contact._id)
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
          } min-w-0 space-y-4 overflow-y-auto border-r border-stone-100 p-3`}
        >
          <div className="flex items-center gap-2 px-2">
            {isFullscreen && (
              <BackButton fallback={user?.role ? `/${user.role}/dashboard` : '/'} />
            )}
            <h1 className="text-lg font-extrabold text-stone-900">Messages</h1>
          </div>

          {user?.role !== 'admin' && (
            <div>
              <p className="mb-2 px-2 text-xs font-bold uppercase tracking-wider text-stone-400">
                Booking Conversations
              </p>
              {bookingConversations.length === 0 ? (
                <p className="px-2 py-2 text-xs text-stone-400">
                  No booking conversations yet. Book a service to message your assigned provider.
                </p>
              ) : (
                <div className="space-y-1">
                  {bookingConversations.map((c) => {
                    const isSelected = activeBooking?._id === c.booking._id;
                    const displayName = c.peer?.displayName || c.peer?.name || 'User';
                    return (
                      <button
                        key={c.conversationId}
                        onClick={() => loadBookingMessages(c.booking._id)}
                        className={`flex w-full items-start gap-3 rounded-xl p-3 text-left transition ${
                          isSelected ? 'bg-teal-50 ring-1 ring-teal-200' : 'hover:bg-stone-50'
                        }`}
                      >
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal-700 text-xs font-bold text-white">
                          {getInitials(displayName)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="truncate text-sm font-bold text-stone-900">
                              {displayName}
                            </p>
                            {c.unreadCount > 0 && (
                              <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-teal-700 px-1.5 text-[10px] font-bold text-white">
                                {c.unreadCount}
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                            <span className="text-[11px] font-semibold text-teal-700">
                              {c.booking.bookingCode}
                            </span>
                            <span className="text-stone-300">•</span>
                            <span className="text-[11px] text-stone-500">{c.booking.status}</span>
                          </div>
                          <p className="mt-0.5 truncate text-xs text-stone-500">
                            {getLastMessagePreview(c.lastMessage) || c.booking.service?.title}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {(supportConversations.length > 0 || availableSupportContacts.length > 0) && (
            <div className="border-t border-stone-100 pt-3">
              <p className="mb-2 flex items-center gap-1.5 px-2 text-xs font-bold uppercase tracking-wider text-stone-400">
                <ShieldCheck className="h-3.5 w-3.5 text-stone-400" />
                {user?.role === 'admin' ? 'Support Requests' : 'Customer Support'}
              </p>
              <div className="space-y-1">
                {supportConversations.map((c) => (
                  <button
                    key={c.conversationId}
                    onClick={() => loadSupportMessages(c.peer._id)}
                    className={`flex w-full items-center gap-3 rounded-xl p-2.5 text-left transition ${
                      !activeBooking && activePeer?._id === c.peer._id
                        ? 'bg-teal-50'
                        : 'hover:bg-stone-50'
                    }`}
                  >
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-stone-200 text-xs font-bold text-stone-700">
                      {getInitials(c.peer.name)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-stone-900">{c.peer.name}</p>
                      <p className="truncate text-[11px] text-stone-400">
                        {getLastMessagePreview(c.lastMessage) || 'Support'}
                      </p>
                    </div>
                  </button>
                ))}
                {availableSupportContacts.map((contact) => (
                  <button
                    key={contact._id}
                    onClick={() => loadSupportMessages(contact._id)}
                    className={`flex w-full items-center gap-3 rounded-xl p-2.5 text-left transition ${
                      !activeBooking && activePeer?._id === contact._id
                        ? 'bg-teal-50'
                        : 'hover:bg-stone-50'
                    }`}
                  >
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-stone-200 text-xs font-bold text-stone-700">
                      {getInitials(contact.name)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-stone-900">{contact.name}</p>
                      <p className="truncate text-[11px] text-stone-400">Support Team</p>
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
          } min-h-0 min-w-0 flex-col md:col-span-2`}
        >
          {activePeer ? (
            <>
              <div className="flex items-center justify-between gap-2 border-b border-stone-100 bg-white px-3 py-3 sm:px-5">
                <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
                  <button
                    type="button"
                    onClick={() => setActivePeer(null)}
                    className="shrink-0 rounded-lg p-1.5 text-stone-600 hover:bg-stone-100 md:hidden"
                    aria-label="Back to conversations"
                  >
                    <ArrowLeft className="h-5 w-5" />
                  </button>
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-700 text-xs font-bold text-white">
                    {getInitials(activePeer.name)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-stone-900">
                      {activeBooking?.provider?.businessName && user?.role === 'customer'
                        ? activeBooking.provider.businessName
                        : activePeer.name}
                    </p>
                    {activeBooking ? (
                      <p className="truncate text-xs text-stone-500">
                        {activeBooking.bookingCode} • {activeBooking.service?.title}
                      </p>
                    ) : (
                      <p className="text-xs capitalize text-stone-400">{activePeer.role}</p>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                  {activeBooking && <BookingStatus status={activeBooking.status} />}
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
              </div>

              {activeBooking && (
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 bg-teal-50/50 px-4 py-2 text-xs text-stone-600 sm:px-5">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-teal-700" />
                    {formatDate(activeBooking.scheduledDate)} • {activeBooking.timeSlot}
                  </span>
                  <Link
                    to={`/bookings/${activeBooking._id}`}
                    className="font-semibold text-teal-700 hover:underline"
                  >
                    View Booking Details →
                  </Link>
                </div>
              )}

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
                        <div
                          className={`mt-1 flex items-center justify-end gap-1 text-[10px] ${
                            isMine ? 'text-teal-100' : 'text-stone-400'
                          }`}
                        >
                          <span>{formatDate(m.createdAt, true)}</span>
                          {isMine &&
                            (m.isRead ? (
                              <CheckCheck className="h-3 w-3" aria-label="Read" />
                            ) : (
                              <Check className="h-3 w-3" aria-label="Sent" />
                            ))}
                        </div>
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
                  <form onSubmit={handleSend} className="flex min-w-0 items-center gap-2">
                    <button
                      type="button"
                      disabled={sending}
                      onClick={() => imageInputRef.current?.click()}
                      className="shrink-0 rounded-xl border border-stone-200 p-2.5 text-stone-600 transition hover:bg-stone-100 hover:text-teal-700 disabled:opacity-50"
                      title="Send Image"
                      aria-label="Send Image"
                    >
                      <ImagePlus className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      disabled={sending}
                      onClick={startVoiceRecording}
                      className="shrink-0 rounded-xl border border-stone-200 p-2.5 text-stone-600 transition hover:bg-stone-100 hover:text-teal-700 disabled:opacity-50"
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
                      className="input-field min-w-0 flex-1"
                    />

                    <button
                      type="submit"
                      disabled={sending || !text.trim()}
                      className="btn-primary shrink-0 px-3.5 py-2.5 sm:px-4"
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
