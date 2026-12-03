import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  CalendarClock,
  Check,
  CheckCheck,
  Image as ImageIcon,
  Loader2,
  Palette,
  Send,
  ShieldAlert,
  SmilePlus,
  Sparkles,
  Upload,
  UserMinus,
} from 'lucide-react';
import { SmartImage } from '../components/SmartImage';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import {
  markMatchRead,
  saveUploadedPhotoAsset,
  sendChatMessage,
  setTypingStatus,
  subscribeMatchMessages,
  subscribeTypingStatus,
  toggleMessageReaction,
  updateChatTheme,
} from '../services/firestoreDating';
import { CHAT_THEMES, REACTION_EMOJIS } from '../theme/tokens';
import { processAndValidatePhotoFile } from '../utils/imageProcessor';
import { getTierEntitlements } from '../utils/validation';
import type { ChatMessage, MatchConversation, UserProfile } from '../types/dating';

interface ChatViewProps {
  match: MatchConversation;
  onBack: () => void;
  onViewProfile: (profile: UserProfile) => void;
  onReportUser: (profile: UserProfile) => void;
  onUnmatch?: (matchId: string) => Promise<void>;
  onConversationUpdated: () => void;
}

const ICEBREAKERS = [
  'Best chai or coffee spot in your city?',
  'Any weekend road trips planned soon?',
  "What's your ideal Sunday morning?",
];

export const ChatView: React.FC<ChatViewProps> = ({
  match,
  onBack,
  onViewProfile,
  onReportUser,
  onUnmatch,
  onConversationUpdated,
}) => {
  const { user } = useAuth();
  const { isDark } = useTheme();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [themeId, setThemeId] = useState<string>(match.chatThemeId || 'default');
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [partnerTyping, setPartnerTyping] = useState(false);
  const [connectionEnded, setConnectionEnded] = useState(false);
  const [showThemes, setShowThemes] = useState(false);
  const [showImagePrompt, setShowImagePrompt] = useState(false);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [showScheduler, setShowScheduler] = useState(false);
  const [scheduledTime, setScheduledTime] = useState('Tonight at 8:00 PM');
  const [reactingMessageId, setReactingMessageId] = useState<string | null>(null);
  const [confirmUnmatch, setConfirmUnmatch] = useState(false);

  const endRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onConversationUpdatedRef = useRef(onConversationUpdated);
  onConversationUpdatedRef.current = onConversationUpdated;

  const activeTheme = CHAT_THEMES[themeId] || CHAT_THEMES.default;
  const entitlements = getTierEntitlements(user?.membershipTier);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    setConnectionEnded(false);
    setThemeId(match.chatThemeId || 'default');

    const unsubMsgs = subscribeMatchMessages(
      match.matchId,
      (msgs) => {
        setMessages(msgs);
        setLoading(false);
        const unreadPartnerIds = msgs
          .filter((m) => m.senderId !== user.id && !m.read)
          .map((m) => m.id);
        const sendReceipts = user.preferences.privacy?.showReadReceipts !== false;
        void markMatchRead(match.matchId, user.id, unreadPartnerIds, sendReceipts).then(() => {
          onConversationUpdatedRef.current();
        });
      },
      () => {
        setLoading(false);
        setConnectionEnded(true);
      }
    );

    const unsubTyping = subscribeTypingStatus(match.matchId, match.otherUser.id, setPartnerTyping);

    return () => {
      unsubMsgs();
      unsubTyping();
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
      void setTypingStatus(match.matchId, user.id, false);
    };
  }, [match.matchId, match.chatThemeId, match.otherUser.id, user]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, partnerTyping]);

  const handleTextChange = (nextVal: string) => {
    setText(nextVal);
    if (!user || connectionEnded) return;
    void setTypingStatus(match.matchId, user.id, nextVal.trim().length > 0);
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      void setTypingStatus(match.matchId, user.id, false);
    }, 3500);
  };

  const sendTextMessage = async (content: string, scheduledFor?: string) => {
    if (!content.trim() || !user || connectionEnded) return;
    const trimmed = content.trim();
    setText('');
    setChatError(null);
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    try {
      await sendChatMessage(match.matchId, user.id, match.otherUser.id, user.name, {
        content: trimmed,
        type: 'text',
        scheduledFor,
      });
      onConversationUpdated();
    } catch (err) {
      setText(trimmed);
      setChatError(err instanceof Error ? err.message : 'Unable to send message.');
    }
  };

  const handleSendImageUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imageUrlInput.trim() || !user || connectionEnded) return;
    setChatError(null);
    try {
      await sendChatMessage(match.matchId, user.id, match.otherUser.id, user.name, {
        content: 'Sent a photo',
        type: 'image',
        imageUrl: imageUrlInput.trim(),
      });
      setImageUrlInput('');
      setShowImagePrompt(false);
      onConversationUpdated();
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Invalid image URL.');
    }
  };

  const handleUploadChatImage = async (file: File) => {
    if (!user || connectionEnded) return;
    setChatError(null);
    setUploadingImage(true);
    try {
      const processed = await processAndValidatePhotoFile(file);
      const assetRef = await saveUploadedPhotoAsset(user.id, processed);
      await sendChatMessage(match.matchId, user.id, match.otherUser.id, user.name, {
        content: 'Sent a photo',
        type: 'image',
        imageUrl: assetRef,
      });
      setShowImagePrompt(false);
      onConversationUpdated();
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleToggleReaction = async (messageId: string, emoji: string) => {
    setReactingMessageId(null);
    if (!user) return;
    try {
      await toggleMessageReaction(match.matchId, messageId, user.id, emoji);
    } catch {
      // ignore
    }
  };

  const handleSelectTheme = async (id: string) => {
    if (id !== 'default' && !entitlements.hasAllChatThemes) {
      setChatError('Custom chat themes require ASH Premium.');
      return;
    }
    setThemeId(id);
    setShowThemes(false);
    await updateChatTheme(match.matchId, id);
    onConversationUpdated();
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
              <SmartImage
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
              <p className="text-xs text-[#6B7194]">
                {partnerTyping ? (
                  <span className="text-[#4ECDC4] font-semibold">Typing...</span>
                ) : match.otherUser.isOnline ? (
                  'Online now'
                ) : (
                  'Recently active'
                )}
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
          {onUnmatch && (
            <button
              type="button"
              onClick={() => setConfirmUnmatch(true)}
              title="Unmatch"
              className={`w-9 h-9 rounded-xl flex items-center justify-center text-[#F59E0B] cursor-pointer transition ${
                isDark ? 'hover:bg-[#232342]' : 'hover:bg-[#FEF3C7]'
              }`}
            >
              <UserMinus className="w-4 h-4" />
            </button>
          )}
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
              onClick={() => void handleSelectTheme(t.id)}
              className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer flex items-center gap-1.5 ${
                themeId === t.id
                  ? 'border-[#6C63FF] bg-[#6C63FF]/10 text-[#6C63FF]'
                  : isDark
                    ? 'border-[#3A3A5C] text-[#9B9BC0]'
                    : 'border-[#E8EAF6] text-[#6B7194]'
              }`}
            >
              <span className="w-3 h-3 rounded-full" style={{ background: t.accentHex }} />
              <span>{t.name}</span>
            </button>
          ))}
        </div>
      )}

      {chatError && (
        <div className="mx-4 mt-2 p-2.5 rounded-xl bg-[#FF6B6B]/15 border border-[#FF6B6B]/40 text-[#FF6B6B] text-xs font-medium">
          {chatError}
        </div>
      )}

      {/* Messages List */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
        {connectionEnded ? (
          <div className="text-center py-10 text-sm text-[#FF6B6B]">
            This match is no longer active. Messaging has been disabled.
          </div>
        ) : loading ? (
          <div className="text-center py-10 text-sm text-[#6B7194]">Loading conversation...</div>
        ) : messages.length === 0 ? (
          <div className="text-center py-10 text-sm text-[#6B7194]">
            Say hello to {match.otherUser.name} to start your conversation!
          </div>
        ) : (
          messages.map((msg) => {
            const isOwn = msg.senderId === user?.id;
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
                      <SmartImage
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
                      {isOwn &&
                        (msg.read ? (
                          <span className="inline-flex items-center gap-0.5 text-[#4ECDC4]">
                            <CheckCheck className="w-3 h-3" />
                            <span>Read</span>
                          </span>
                        ) : (
                          <Check className="w-3 h-3 opacity-80" />
                        ))}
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
                          onClick={() => void handleToggleReaction(msg.id, emoji)}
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
                        onClick={() => void handleToggleReaction(msg.id, emoji)}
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

        {partnerTyping && (
          <div className="flex items-start">
            <div
              className={`px-4 py-2 rounded-2xl text-xs font-medium border ${
                isDark
                  ? 'bg-[#232342] border-[#3A3A5C] text-[#9B9BC0]'
                  : 'bg-white border-[#E8EAF6] text-[#6B7194]'
              }`}
            >
              {match.otherUser.name} is typing...
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Quick Icebreakers */}
      {!connectionEnded && (
        <div className="px-4 py-1.5 flex items-center gap-2 overflow-x-auto no-scrollbar">
          <Sparkles className="w-3.5 h-3.5 text-[#6C63FF] shrink-0" />
          {ICEBREAKERS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => void sendTextMessage(q)}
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
      )}

      {/* Image Upload / URL Popover */}
      {showImagePrompt && (
        <div
          className={`mx-4 mb-2 p-3 rounded-2xl border space-y-2 ${
            isDark ? 'bg-[#1A1A2E] border-[#3A3A5C]' : 'bg-white border-[#E8EAF6]'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (f) void handleUploadChatImage(f);
            }}
          />
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              disabled={uploadingImage}
              onClick={() => fileInputRef.current?.click()}
              className="px-3 py-2 rounded-xl bg-[#4ECDC4]/15 text-[#2DB5AA] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              {uploadingImage ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Upload className="w-3.5 h-3.5" />
              )}
              <span>{uploadingImage ? 'Uploading...' : 'Upload Photo from Device'}</span>
            </button>
          </div>
          <form onSubmit={handleSendImageUrl} className="flex gap-2">
            <input
              type="url"
              required
              maxLength={500}
              placeholder="Or paste safe HTTPS image URL..."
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
        </div>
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
                void sendTextMessage(text, scheduledTime);
                setShowScheduler(false);
              }
            }}
            className="px-3 py-2 rounded-xl bg-[#4ECDC4] text-white text-xs font-bold cursor-pointer"
          >
            Add Date Note
          </button>
        </div>
      )}

      {/* Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendTextMessage(text);
        }}
        className={`px-4 py-3 border-t flex items-center gap-2 ${
          isDark ? 'bg-[#1A1A2E] border-[#3A3A5C]' : 'bg-white/95 border-[#E8EAF6]'
        }`}
      >
        <button
          type="button"
          disabled={connectionEnded}
          onClick={() => setShowImagePrompt((p) => !p)}
          title="Share Photo"
          className="w-9 h-9 rounded-xl flex items-center justify-center text-[#6C63FF] hover:bg-[#6C63FF]/10 cursor-pointer disabled:opacity-40"
        >
          <ImageIcon className="w-5 h-5" />
        </button>
        <button
          type="button"
          disabled={connectionEnded}
          onClick={() => setShowScheduler((p) => !p)}
          title="Add Date Reminder Note"
          className="w-9 h-9 rounded-xl flex items-center justify-center text-[#4ECDC4] hover:bg-[#4ECDC4]/10 cursor-pointer disabled:opacity-40"
        >
          <CalendarClock className="w-5 h-5" />
        </button>

        <input
          type="text"
          disabled={connectionEnded}
          maxLength={2000}
          placeholder={`Message ${match.otherUser.name}...`}
          value={text}
          onChange={(e) => handleTextChange(e.target.value)}
          className={`flex-1 px-4 py-2.5 rounded-2xl text-sm border outline-none focus:ring-2 focus:ring-[#6C63FF] ${
            isDark
              ? 'bg-[#232342] border-[#3A3A5C] text-white placeholder-[#9B9BC0]'
              : 'bg-[#F5F6FF] border-[#E8EAF6] text-[#1A1A2E]'
          }`}
        />

        <button
          type="submit"
          disabled={!text.trim() || connectionEnded}
          className="w-10 h-10 rounded-2xl text-white flex items-center justify-center shadow cursor-pointer disabled:opacity-40 transition"
          style={{ background: activeTheme.myBubbleStyle }}
        >
          <Send className="w-4 h-4" />
        </button>
      </form>

      {/* Unmatch Confirmation */}
      {confirmUnmatch && onUnmatch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div
            className={`w-full max-w-sm rounded-3xl p-6 shadow-2xl ${
              isDark ? 'bg-[#1A1A2E] text-white border border-[#3A3A5C]' : 'bg-white text-[#1A1A2E]'
            }`}
          >
            <h3 className="text-lg font-extrabold mb-2">Unmatch {match.otherUser.name}?</h3>
            <p className={`text-sm mb-5 ${isDark ? 'text-[#9B9BC0]' : 'text-[#6B7194]'}`}>
              This permanently removes the match and closes your conversation.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setConfirmUnmatch(false)}
                className={`flex-1 py-2.5 rounded-xl font-semibold text-sm border cursor-pointer ${
                  isDark ? 'border-[#3A3A5C]' : 'border-[#E8EAF6]'
                }`}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  await onUnmatch(match.matchId);
                  setConfirmUnmatch(false);
                }}
                className="flex-1 py-2.5 rounded-xl font-bold text-sm text-white bg-[#FF6B6B] cursor-pointer"
              >
                Unmatch
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
