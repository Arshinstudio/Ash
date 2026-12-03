import React, { useState } from 'react';
import {
  Check,
  Crown,
  Heart,
  MessageCircle,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { SmartImage } from '../components/SmartImage';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { getTierEntitlements } from '../utils/validation';
import type { MatchConversation, ReceivedLike, UserProfile } from '../types/dating';

interface MatchesViewProps {
  matches: MatchConversation[];
  receivedLikes: ReceivedLike[];
  loading: boolean;
  onOpenChat: (match: MatchConversation) => void;
  onViewProfile: (profile: UserProfile) => void;
  onUnmatch: (matchId: string) => Promise<void>;
  onRespondLike: (likeId: string, action: 'like' | 'pass') => Promise<void>;
  onOpenPremium: () => void;
}

function formatRelative(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export const MatchesView: React.FC<MatchesViewProps> = ({
  matches,
  receivedLikes,
  loading,
  onOpenChat,
  onViewProfile,
  onUnmatch,
  onRespondLike,
  onOpenPremium,
}) => {
  const { user } = useAuth();
  const { isDark } = useTheme();
  const { t } = useLanguage();
  const [tab, setTab] = useState<'conversations' | 'likes'>('conversations');
  const [query, setQuery] = useState('');
  const [confirmUnmatch, setConfirmUnmatch] = useState<MatchConversation | null>(null);

  const canSeeLikes = getTierEntitlements(user?.membershipTier).canSeeLikes;

  const filteredMatches = matches.filter((m) =>
    m.otherUser.name.toLowerCase().includes(query.trim().toLowerCase())
  );

  return (
    <div className="flex flex-col h-full w-full max-w-2xl mx-auto px-4 pt-4 pb-4">
      {/* Header Banner */}
      <div
        className="rounded-3xl p-5 text-white shadow-lg mb-4"
        style={{ background: 'linear-gradient(135deg, #F43F5E 0%, #EC4899 100%)' }}
      >
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">
              {tab === 'likes' ? t('matches.likesTitle') : t('matches.title')}
            </h1>
            <p className="text-sm text-white/85 mt-0.5">
              {tab === 'likes'
                ? `${receivedLikes.length} admirer${receivedLikes.length === 1 ? '' : 's'} waiting`
                : `${matches.length} active match${matches.length === 1 ? '' : 'es'}`}
            </p>
          </div>

          <div className="flex rounded-2xl bg-black/20 p-1">
            <button
              type="button"
              onClick={() => setTab('conversations')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                tab === 'conversations' ? 'bg-white text-[#F43F5E] shadow' : 'text-white/85'
              }`}
            >
              <Heart className="w-3.5 h-3.5 fill-current" />
              <span>{t('matches.tabMatches')}</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('likes')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                tab === 'likes' ? 'bg-white text-[#F59E0B] shadow' : 'text-white/85'
              }`}
            >
              <Star className="w-3.5 h-3.5 fill-current" />
              <span>
                {t('matches.tabLikes')} ({receivedLikes.length})
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Search */}
      {tab === 'conversations' && (
        <div className="relative mb-3">
          <Search className="w-4 h-4 text-[#9CA3C0] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder={t('matches.searchPlaceholder')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className={`w-full pl-10 pr-4 py-2.5 rounded-2xl border text-sm outline-none focus:ring-2 focus:ring-[#EC4899] ${
              isDark
                ? 'bg-[#1A1A2E] border-[#3A3A5C] text-white placeholder-[#9B9BC0]'
                : 'bg-white border-[#E8EAF6] text-[#1A1A2E]'
            }`}
          />
        </div>
      )}

      {/* Content */}
      <div className="flex-1 overflow-y-auto space-y-3 pr-0.5 no-scrollbar">
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className={`h-24 rounded-2xl animate-pulse ${
                  isDark ? 'bg-[#1A1A2E]' : 'bg-[#E8EAF6]'
                }`}
              />
            ))}
          </div>
        ) : tab === 'conversations' ? (
          filteredMatches.length === 0 ? (
            <div
              className={`rounded-3xl p-10 text-center border ${
                isDark
                  ? 'bg-[#1A1A2E] border-[#3A3A5C] text-[#F0F0FF]'
                  : 'bg-white border-[#E8EAF6] text-[#1A1A2E]'
              }`}
            >
              <Heart className="w-12 h-12 mx-auto mb-3 text-[#EC4899]/60" />
              <h3 className="text-lg font-bold mb-1">{t('matches.none')}</h3>
              <p className={`text-sm ${isDark ? 'text-[#9B9BC0]' : 'text-[#6B7194]'}`}>
                {t('matches.keepSwiping')}
              </p>
            </div>
          ) : (
            filteredMatches.map((match) => (
              <div
                key={match.matchId}
                className={`rounded-2xl p-3.5 border shadow-sm flex items-center gap-3.5 transition hover:shadow-md ${
                  isDark
                    ? 'bg-[#1A1A2E] border-[#3A3A5C] text-[#F0F0FF]'
                    : 'bg-white border-[#E8EAF6] text-[#1A1A2E]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onViewProfile(match.otherUser)}
                  className="relative shrink-0 cursor-pointer group"
                >
                  <SmartImage
                    src={match.otherUser.photoURL}
                    alt={match.otherUser.name}
                    className="w-16 h-16 rounded-2xl object-cover group-hover:opacity-90 transition"
                  />
                  {match.otherUser.isOnline && (
                    <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-[#10B981] border-2 border-white" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => onOpenChat(match)}
                  className="flex-1 min-w-0 text-left cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-base truncate">{match.otherUser.name}</span>
                    <span className={`text-sm ${isDark ? 'text-[#9B9BC0]' : 'text-[#6B7194]'}`}>
                      {match.otherUser.age}
                    </span>
                    {match.otherUser.isVerified && (
                      <span className="w-4 h-4 rounded-full bg-[#4ECDC4] text-white flex items-center justify-center">
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      </span>
                    )}
                    {match.unreadCount > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-[#F43F5E] text-white text-[11px] font-bold">
                        {match.unreadCount}
                      </span>
                    )}
                  </div>
                  <p
                    className={`text-sm truncate mt-0.5 ${
                      match.unreadCount > 0
                        ? isDark
                          ? 'text-white font-semibold'
                          : 'text-[#1A1A2E] font-semibold'
                        : isDark
                          ? 'text-[#9B9BC0]'
                          : 'text-[#6B7194]'
                    }`}
                  >
                    {match.latestMessage?.content || 'Say hello and break the ice!'}
                  </p>
                  {match.latestMessage && (
                    <span className={`text-[11px] ${isDark ? 'text-[#6B7194]' : 'text-[#9CA3C0]'}`}>
                      {formatRelative(match.latestMessage.timestamp)}
                    </span>
                  )}
                </button>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setConfirmUnmatch(match)}
                    title="Unmatch"
                    className={`w-9 h-9 rounded-xl flex items-center justify-center transition cursor-pointer ${
                      isDark
                        ? 'bg-[#232342] text-[#FF6B6B] hover:bg-[#FF6B6B]/20'
                        : 'bg-[#FFF1F2] text-[#FF6B6B] hover:bg-[#FFE4E6]'
                    }`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenChat(match)}
                    title="Open Chat"
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-white shadow cursor-pointer hover:opacity-90 transition"
                    style={{ background: 'linear-gradient(135deg, #F43F5E 0%, #EC4899 100%)' }}
                  >
                    <MessageCircle className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )
        ) : (
          <div className="space-y-3">
            {!canSeeLikes && receivedLikes.length > 0 && (
              <div
                className="rounded-2xl p-4 text-white flex items-center justify-between gap-3 shadow-md"
                style={{ background: 'linear-gradient(135deg, #F59E0B 0%, #F97316 100%)' }}
              >
                <div className="flex items-center gap-3">
                  <Crown className="w-6 h-6 shrink-0" />
                  <div>
                    <p className="text-sm font-extrabold">See Everyone Who Liked You</p>
                    <p className="text-xs text-white/90">
                      ASH Premium reveals full profiles &amp; lets you match instantly.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onOpenPremium}
                  className="px-3.5 py-2 rounded-xl bg-white text-[#F97316] text-xs font-extrabold shrink-0 cursor-pointer shadow"
                >
                  View Plans
                </button>
              </div>
            )}

            {receivedLikes.length === 0 ? (
              <div
                className={`rounded-3xl p-10 text-center border ${
                  isDark
                    ? 'bg-[#1A1A2E] border-[#3A3A5C] text-[#F0F0FF]'
                    : 'bg-white border-[#E8EAF6] text-[#1A1A2E]'
                }`}
              >
                <Star className="w-12 h-12 mx-auto mb-3 text-[#FFD700]" />
                <h3 className="text-lg font-bold mb-1">All caught up!</h3>
                <p className={`text-sm ${isDark ? 'text-[#9B9BC0]' : 'text-[#6B7194]'}`}>
                  When genuine members like or super-like your profile, they appear here.
                </p>
              </div>
            ) : (
              receivedLikes.map((like) => {
                const isBlurred = !canSeeLikes;
                return (
                  <div
                    key={like.id}
                    className={`rounded-2xl p-4 border flex items-center gap-4 ${
                      isDark
                        ? 'bg-[#1A1A2E] border-[#3A3A5C] text-[#F0F0FF]'
                        : 'bg-white border-[#E8EAF6] text-[#1A1A2E]'
                    }`}
                  >
                    <div className="relative shrink-0">
                      <SmartImage
                        src={like.user.photoURL}
                        alt={isBlurred ? 'Admirer' : like.user.name}
                        className={`w-16 h-16 rounded-2xl object-cover ${
                          isBlurred ? 'blur-sm scale-105' : ''
                        }`}
                      />
                      {like.type === 'superlike' && (
                        <span className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-[#4ECDC4] text-white flex items-center justify-center shadow">
                          <Star className="w-3.5 h-3.5 fill-current" />
                        </span>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-base">
                          {isBlurred ? 'Someone interested' : `${like.user.name}, ${like.user.age}`}
                        </span>
                        {like.type === 'superlike' && (
                          <span className="px-2 py-0.5 rounded-full bg-[#4ECDC4]/15 text-[#2DB5AA] text-[11px] font-bold">
                            Super Liked You
                          </span>
                        )}
                      </div>
                      <p className={`text-xs mt-0.5 ${isDark ? 'text-[#9B9BC0]' : 'text-[#6B7194]'}`}>
                        {isBlurred ? 'ASH Premium required to reveal profile & bio' : like.user.bio}
                      </p>
                    </div>

                    {isBlurred ? (
                      <button
                        type="button"
                        onClick={onOpenPremium}
                        className="px-3.5 py-2 rounded-xl text-xs font-bold text-white shadow cursor-pointer"
                        style={{ background: 'linear-gradient(135deg, #6C63FF 0%, #9F7AEA 100%)' }}
                      >
                        Plans
                      </button>
                    ) : (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onRespondLike(like.id, 'pass')}
                          aria-label="Pass"
                          className="w-9 h-9 rounded-xl bg-[#FF6B6B]/15 text-[#FF6B6B] flex items-center justify-center cursor-pointer hover:bg-[#FF6B6B]/25"
                        >
                          <X className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRespondLike(like.id, 'like')}
                          aria-label="Match back"
                          className="w-9 h-9 rounded-xl text-white flex items-center justify-center cursor-pointer shadow"
                          style={{ background: 'linear-gradient(135deg, #4ECDC4 0%, #2DB5AA 100%)' }}
                        >
                          <Heart className="w-4 h-4 fill-current" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* Unmatch Confirmation */}
      {confirmUnmatch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div
            className={`w-full max-w-sm rounded-3xl p-6 shadow-2xl ${
              isDark ? 'bg-[#1A1A2E] text-white border border-[#3A3A5C]' : 'bg-white text-[#1A1A2E]'
            }`}
          >
            <h3 className="text-lg font-extrabold mb-2">
              Unmatch {confirmUnmatch.otherUser.name}?
            </h3>
            <p className={`text-sm mb-5 ${isDark ? 'text-[#9B9BC0]' : 'text-[#6B7194]'}`}>
              This removes the match and your conversation history permanently.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setConfirmUnmatch(null)}
                className={`flex-1 py-2.5 rounded-xl font-semibold text-sm border cursor-pointer ${
                  isDark ? 'border-[#3A3A5C]' : 'border-[#E8EAF6]'
                }`}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  await onUnmatch(confirmUnmatch.matchId);
                  setConfirmUnmatch(null);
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
