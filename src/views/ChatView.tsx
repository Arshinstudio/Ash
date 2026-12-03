import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  CalendarClock,
  Check,
  Image as ImageIcon,
  Palette,
  Send,
  ShieldAlert,
  SmilePlus,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { apiRequest } from '../services/api';
import { CHAT_THEMES, REACTION_EMOJIS } from '../theme/tokens';
import type { ChatMessage, MatchConversation, UserProfile } from '../types/dating';

interface ChatViewProps {
  match: MatchConversation;
  onBack: () => void;
  onViewProfile: (profile: UserProfile) => void;
  onReportUser: (profile: UserProfile) => void;
  onConversationUpdated: () => void;
}

const ICEBREAKERS = [
  'Best chai or coffee spot in Punjab?',
  'Any Himachal road trips planned soon?',
  "What's your ideal Sunday morning?",
];

export const ChatView: React.FC<ChatViewProps> = ({
  match,
  onBack,
  onViewProfile,
  onReportUser,
  onConversationUpdated,
}) => {
  const { user } = useAuth();
  const { isDark } = useTheme();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [themeId, setThemeId] = useState<string>(match.chatThemeId || 'default');
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [otherTyping, setOtherTyping] = useState(false);
  const [showThemes, setShowThemes] = useState(false);
  const [showImagePrompt, setShowImagePrompt] = useState(false);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [showScheduler, setShowScheduler] = useState(false);
  const [scheduledTime, setScheduledTime] = useState('Tonight at 8:00 PM');
  const [reactingMessageId, setReactingMessageId] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  const activeTheme = CHAT_THEMES[themeId] || CHAT_THEMES.default;

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const res = await apiRequest<{ messages: ChatMessage[]; themeId: string }>(
          `/api/chat/${match.matchId}/messages`
        );
        if (!active) return;
        setMessages(res.messages);
        setThemeId(res.themeId || 'default');
        onConversationUpdated();
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [match.matchId, onConversationUpdated]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, otherTyping]);

  const sendTextMessage = async (content: string, scheduledFor?: string) => {
    if (!content.trim()) return;
    setText('');
    try {
      const res = await apiRequest<{ message: ChatMessage }>(
        `/api/chat/${match.matchId}/messages`,
        {
          method: 'POST',
          body: JSON.stringify({ content: content.trim(), type: 'text', scheduledFor }),
        }
      );
      setMessages((prev) => [...prev, res.message]);
      onConversationUpdated();

      if (!scheduledFor) {
        setOtherTyping(true);
        setTimeout(async () => {
          try {
            const replyRes = await apiRequest<{ message: ChatMessage }>(
              `/api/chat/${match.matchId}/reply-sim`,
              { method: 'POST' }
            );
            setMessages((prev) => [...prev, replyRes.message]);
            onConversationUpdated();
          } finally {
            setOtherTyping(false);
          }
        }, 1200);
      }
    } catch {
      // ignore error
    }
  };

  const handleSendImage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imageUrlInput.trim()) return;
    try {
      const res = await apiRequest<{ message: ChatMessage }>(
        `/api/chat/${match.matchId}/messages`,
        {
          method: 'POST',
          body: JSON.stringify({
            content: 'Sent a photo',
            type: 'image',
            imageUrl: imageUrlInput.trim(),
          }),
        }
      );
      setMessages((prev) => [...prev, res.message]);
      setImageUrlInput('');
      setShowImagePrompt(false);
      onConversationUpdated();
    } catch {
      // ignore
    }
  };

  const handleToggleReaction = async (messageId: string, emoji: string) => {
    setReactingMessageId(null);
    try {
      const res = await apiRequest<{ message: ChatMessage }>(
        `/api/chat/${match.matchId}/react`,
        {
          method: 'POST',
          body: JSON.stringify({ messageId, emoji }),
        }
      );
      setMessages((prev) => prev.map((m) => (m.id === messageId ? res.message : m)));
    } catch {
      // ignore
    }
  };

  const handleSelectTheme = async (id: string) => {
    setThemeId(id);
    setShowThemes(false);
    await apiRequest(`/api/chat/${match.matchId}/theme`, {
      method: 'PUT',
      body: JSON.stringify({ themeId: id }),
    });
  };

  return (
    <div
      className={`flex flex-col h-full w-full max-w-2xl mx-auto ${
        isDark
          ? 'bg-[#0D0D1A] text-[#F0F0FF]'
          : `bg-gradient-to-b ${activeTheme.bgClass} text-[#1A1A2E]`
      }`}
    >
      {/* Header */}
      <div
        className={`flex items-center justify-between px-4 py-3 border-b backdrop-blur-md ${
          isDark ? 'bg-[#1A1A2E]/95 border-[#3A3A5C]' : 'bg-white/90 border-[#E8EAF6]'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="w-9 h-9 rounded-xl flex items-center justify-center hover:bg-black/5 cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => onViewProfile(match.otherUser)}
            className="flex items-center gap-2.5 text-left min-w-0 cursor-pointer"
          >
            <div className="relative shrink-0">
              <img
                src={match.otherUser.photoURL}
                alt={match.otherUser.name}
                className="w-10 h-10 rounded-full object-cover"
              />
              {match.otherUser.isOnline && (
                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-[#10B981] border-2 border-white" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-sm truncate">{match.otherUser.name}</span>
                {match.otherUser.isVerified && (
                  <span className="w-4 h-4 rounded-full bg-[#4ECDC4] text-white flex items-center justify-center">
                    <Check className="w-2.5 h-2.5 stroke-[3]" />
                  </span>
                )}
              </div>
              <p className={`text-xs ${otherTyping ? 'text-[#4ECDC4] font-semibold' : 'text-[#6B7194]'}`}>
                {otherTyping ? 'Typing...' : match.otherUser.isOnline ? 'Online now' : 'Recently active'}
              </p>
            </div>
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowThemes((p) => !p)}
            title="Chat Themes"
            className={`w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer transition ${
              isDark ? 'hover:bg-[#232342]' : 'hover:bg-[#F5F6FF]'
            }`}
          >
            <Palette className="w-4 h-4" style={{ color: activeTheme.accentHex }} />
          </button>
          <button
            type="button"
            onClick={() => onReportUser(match.otherUser)}
            title="Report or Block"
            className={`w-9 h-9 rounded-xl flex items-center justify-center text-[#FF6B6B] cursor-pointer transition ${
              isDark ? 'hover:bg-[#232342]' : 'hover:bg-[#FFF1F2]'
            }`}
          >
            <ShieldAlert className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Theme Picker Drawer */}
      {showThemes && (
        <div
          className={`px-4 py-3 border-b flex items-center gap-2 overflow-x-auto no-scrollbar ${
            isDark ? 'bg-[#1A1A2E] border-[#3A3A5C]' : 'bg-white border-[#E8EAF6]'
          }`}
        >
          {Object.values(CHAT_THEMES).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => handleSelectTheme(t.id)}
              className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer flex items-center gap-1.5 ${
                themeId === t.id
                  ? 'border-[#6C63FF] bg-[#6C63FF]/10 text-[#6C63FF]'
                  : isDark
                    ? 'border-[#3A3A5C] text-[#9B9BC0]'
                    : 'border-[#E8EAF6] text-[#6B7194]'
              }`}
            >
              <span
                className="w-3 h-3 rounded-full"
                style={{ background: t.accentHex }}
              />
              <span>{t.name}</span>
            </button>
          ))}
        </div>
      )}

      {/* Messages List */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
        {loading ? (
          <div className="text-center py-10 text-sm text-[#6B7194]">Loading conversation...</div>
        ) : (
          messages.map((msg) => {
            const isOwn = msg.senderId === user?.id || msg.senderId === 'demo_auth_user';
            const reactions = msg.reactions ? Object.entries(msg.reactions) : [];

            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'}`}
              >
                <div className="group relative max-w-[78%]">
                  <div
                    className={`rounded-2xl px-4 py-2.5 shadow-sm text-sm leading-relaxed ${
                      isOwn
                        ? 'text-white rounded-br-sm'
                        : isDark
                          ? 'bg-[#232342] text-[#F0F0FF] rounded-bl-sm border border-[#3A3A5C]'
                          : 'bg-white text-[#1A1A2E] rounded-bl-sm border border-[#E8EAF6]'
                    }`}
                    style={isOwn ? { background: activeTheme.myBubbleStyle } : undefined}
                  >
                    {msg.type === 'image' && msg.imageUrl && (
                      <img
                        src={msg.imageUrl}
                        alt="Shared"
                        className="rounded-xl mb-2 max-h-56 w-full object-cover"
                      />
                    )}
                    <p>{msg.content}</p>
                    <div
                      className={`flex items-center justify-end gap-1.5 mt-1 text-[10px] ${
                        isOwn ? 'text-white/75' : 'text-[#9CA3C0]'
                      }`}
                    >
                      {msg.scheduledFor && <span>Scheduled ({msg.scheduledFor}) •</span>}
                      <span>
                        {new Date(msg.timestamp).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                  </div>

                  {/* Reaction trigger */}
                  <button
                    type="button"
                    onClick={() =>
                      setReactingMessageId((curr) => (curr === msg.id ? null : msg.id))
                    }
                    className={`absolute top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition w-7 h-7 rounded-full flex items-center justify-center shadow cursor-pointer ${
                      isOwn ? '-left-9' : '-right-9'
                    } ${isDark ? 'bg-[#232342] text-white' : 'bg-white text-[#6B7194]'}`}
                  >
                    <SmilePlus className="w-3.5 h-3.5" />
                  </button>

                  {reactingMessageId === msg.id && (
                    <div
                      className={`absolute z-20 -top-11 ${
                        isOwn ? 'right-0' : 'left-0'
                      } flex items-center gap-1 px-2 py-1 rounded-full shadow-lg border ${
                        isDark ? 'bg-[#1A1A2E] border-[#3A3A5C]' : 'bg-white border-[#E8EAF6]'
                      }`}
                    >
                      {REACTION_EMOJIS.map((emoji) => (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => handleToggleReaction(msg.id, emoji)}
                          className="w-7 h-7 rounded-full hover:scale-125 transition text-base cursor-pointer"
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {reactions.length > 0 && (
                  <div className="flex gap-1 mt-1 px-1">
                    {reactions.map(([emoji, users]) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => handleToggleReaction(msg.id, emoji)}
                        className={`px-2 py-0.5 rounded-full text-xs border shadow-sm cursor-pointer ${
                          isDark
                            ? 'bg-[#232342] border-[#3A3A5C] text-white'
                            : 'bg-white border-[#E8EAF6] text-[#1A1A2E]'
                        }`}
                      >
                        {emoji} {users.length > 1 ? users.length : ''}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })
        )}

        {otherTyping && (
          <div className="flex items-start">
            <div
              className={`px-4 py-2.5 rounded-2xl rounded-bl-sm text-xs font-medium ${
                isDark ? 'bg-[#232342] text-[#9B9BC0]' : 'bg-white text-[#6B7194] border border-[#E8EAF6]'
              }`}
            >
              {match.otherUser.name} is typing...
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Quick Icebreakers */}
      <div className="px-4 py-1.5 flex items-center gap-2 overflow-x-auto no-scrollbar">
        <Sparkles className="w-3.5 h-3.5 text-[#6C63FF] shrink-0" />
        {ICEBREAKERS.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => sendTextMessage(q)}
            className={`shrink-0 px-3 py-1 rounded-full text-xs font-medium border transition cursor-pointer ${
              isDark
                ? 'bg-[#1A1A2E] border-[#3A3A5C] text-[#F0F0FF] hover:border-[#6C63FF]'
                : 'bg-white/90 border-[#E8EAF6] text-[#6B7194] hover:text-[#6C63FF]'
            }`}
          >
            {q}
          </button>
        ))}
      </div>

      {/* Image / Scheduler Popovers */}
      {showImagePrompt && (
        <form
          onSubmit={handleSendImage}
          className={`mx-4 mb-2 p-3 rounded-2xl border flex gap-2 ${
            isDark ? 'bg-[#1A1A2E] border-[#3A3A5C]' : 'bg-white border-[#E8EAF6]'
          }`}
        >
          <input
            type="url"
            required
            placeholder="Paste image URL to send..."
            value={imageUrlInput}
            onChange={(e) => setImageUrlInput(e.target.value)}
            className={`flex-1 px-3 py-2 rounded-xl text-xs border outline-none ${
              isDark ? 'bg-[#232342] border-[#3A3A5C] text-white' : 'bg-[#F5F6FF] border-[#E8EAF6]'
            }`}
          />
          <button
            type="submit"
            className="px-3 py-2 rounded-xl bg-[#6C63FF] text-white text-xs font-bold cursor-pointer"
          >
            Send
          </button>
        </form>
      )}

      {showScheduler && (
        <div
          className={`mx-4 mb-2 p-3 rounded-2xl border flex items-center justify-between gap-2 ${
            isDark ? 'bg-[#1A1A2E] border-[#3A3A5C]' : 'bg-white border-[#E8EAF6]'
          }`}
        >
          <select
            value={scheduledTime}
            onChange={(e) => setScheduledTime(e.target.value)}
            className={`px-3 py-2 rounded-xl text-xs border outline-none ${
              isDark ? 'bg-[#232342] border-[#3A3A5C] text-white' : 'bg-[#F5F6FF] border-[#E8EAF6]'
            }`}
          >
            <option>Tonight at 8:00 PM</option>
            <option>Tomorrow at 9:00 AM</option>
            <option>This Friday at 6:00 PM</option>
          </select>
          <button
            type="button"
            onClick={() => {
              if (text.trim()) {
                sendTextMessage(text, scheduledTime);
                setShowScheduler(false);
              }
            }}
            className="px-3 py-2 rounded-xl bg-[#4ECDC4] text-white text-xs font-bold cursor-pointer"
          >
            Schedule Message
          </button>
        </div>
      )}

      {/* Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendTextMessage(text);
        }}
        className={`px-4 py-3 border-t flex items-center gap-2 ${
          isDark ? 'bg-[#1A1A2E] border-[#3A3A5C]' : 'bg-white/95 border-[#E8EAF6]'
        }`}
      >
        <button
          type="button"
          onClick={() => setShowImagePrompt((p) => !p)}
          title="Send Image URL"
          className="w-9 h-9 rounded-xl flex items-center justify-center text-[#6C63FF] hover:bg-[#6C63FF]/10 cursor-pointer"
        >
          <ImageIcon className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={() => setShowScheduler((p) => !p)}
          title="Schedule Message"
          className="w-9 h-9 rounded-xl flex items-center justify-center text-[#4ECDC4] hover:bg-[#4ECDC4]/10 cursor-pointer"
        >
          <CalendarClock className="w-5 h-5" />
        </button>

        <input
          type="text"
          placeholder={`Message ${match.otherUser.name}...`}
          value={text}
          onChange={(e) => setText(e.target.value)}
          className={`flex-1 px-4 py-2.5 rounded-2xl text-sm border outline-none focus:ring-2 focus:ring-[#6C63FF] ${
            isDark
              ? 'bg-[#232342] border-[#3A3A5C] text-white placeholder-[#9B9BC0]'
              : 'bg-[#F5F6FF] border-[#E8EAF6] text-[#1A1A2E]'
          }`}
        />

        <button
          type="submit"
          disabled={!text.trim()}
          className="w-10 h-10 rounded-2xl text-white flex items-center justify-center shadow cursor-pointer disabled:opacity-40 transition"
          style={{ background: activeTheme.myBubbleStyle }}
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};
