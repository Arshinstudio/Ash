import React, { useCallback, useEffect, useState } from 'react';
import {
  Compass,
  Crown,
  Eye,
  Flame,
  Heart,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Star,
  Trophy,
  X,
} from 'lucide-react';
import { SwipeCard } from '../components/SwipeCard';
import { MatchModal } from '../components/MatchModal';
import type { LoginPromptReason } from '../components/LoginModal';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import {
  getDiscoverableProfiles,
  recordSwipe,
  undoLastSwipe,
} from '../services/firestoreDating';
import type { MatchConversation, SwipeAction, UserProfile } from '../types/dating';

const GUEST_FREE_VIEWS = 10;

interface DiscoverViewProps {
  onPromptLogin: (reason: LoginPromptReason) => void;
  onViewProfile: (profile: UserProfile) => void;
  onOpenExplore: () => void;
  onOpenTopPicks: () => void;
  onOpenPreferences: () => void;
  onOpenPremium: () => void;
  onNewMatchChat: (match: MatchConversation) => void;
  onMatchCreated: (match: MatchConversation) => void;
  guestViewCount: number;
  setGuestViewCount: React.Dispatch<React.SetStateAction<number>>;
}

export const DiscoverView: React.FC<DiscoverViewProps> = ({
  onPromptLogin,
  onViewProfile,
  onOpenExplore,
  onOpenTopPicks,
  onOpenPreferences,
  onOpenPremium,
  onNewMatchChat,
  onMatchCreated,
  guestViewCount,
  setGuestViewCount,
}) => {
  const { user, setUser } = useAuth();
  const { isDark } = useTheme();
  const isGuest = !user;

  const [cards, setCards] = useState<UserProfile[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [lastSwiped, setLastSwiped] = useState<{
    profile: UserProfile;
    index: number;
    action: SwipeAction;
  } | null>(null);
  const [matchedModal, setMatchedModal] = useState<MatchConversation | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const loadCards = useCallback(async () => {
    if (!user) {
      setCards([]);
      setCurrentIndex(0);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const profiles = await getDiscoverableProfiles(user);
      setCards(profiles);
      setCurrentIndex(0);
    } catch {
      setCards([]);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadCards();
  }, [loadCards]);

  const swipesRemaining = user?.isPremium
    ? 'Unlimited'
    : `${Math.max(0, 50 - (user?.swipesUsedToday ?? 0))}/50`;
  const superLikesRemaining = user
    ? Math.max(0, (user.isPremium ? 5 : 1) - user.superLikesUsedToday)
    : 0;

  const handleSwipe = async (profile: UserProfile, action: SwipeAction) => {
    if (isGuest || !user) {
      if (guestViewCount >= GUEST_FREE_VIEWS) {
        onPromptLogin('limit');
        return;
      }
      if (action === 'superlike') {
        onPromptLogin('superlike');
        return;
      }
      const nextViews = guestViewCount + 1;
      setGuestViewCount(nextViews);
      setLastSwiped({ profile, index: currentIndex, action });
      setCurrentIndex((prev) => prev + 1);
      if (nextViews >= GUEST_FREE_VIEWS) {
        onPromptLogin('limit');
      } else if (action === 'like') {
        onPromptLogin('like');
      }
      return;
    }

    try {
      setLastSwiped({ profile, index: currentIndex, action });
      setCurrentIndex((prev) => prev + 1);

      const res = await recordSwipe(user, profile, action);

      setUser((prev) =>
        prev
          ? {
              ...prev,
              swipesUsedToday: res.swipesUsedToday,
              superLikesUsedToday: res.superLikesUsedToday,
            }
          : prev
      );

      if (action === 'superlike') {
        showToast(`Super Liked ${profile.name}!`);
      }

      if (res.isMatch && res.match) {
        onMatchCreated(res.match);
        setMatchedModal(res.match);
      }
    } catch (err) {
      setCurrentIndex((prev) => Math.max(0, prev - 1));
      showToast(err instanceof Error ? err.message : 'Unable to process swipe');
    }
  };

  const handleUndo = async () => {
    if (!lastSwiped || currentIndex === 0) {
      showToast('No recent swipe to undo');
      return;
    }
    if (isGuest || !user) {
      setCurrentIndex(lastSwiped.index);
      setLastSwiped(null);
      return;
    }
    try {
      const res = await undoLastSwipe(user, lastSwiped.profile.id, lastSwiped.action);
      setUser((prev) =>
        prev
          ? {
              ...prev,
              swipesUsedToday: res.swipesUsedToday,
              superLikesUsedToday: res.superLikesUsedToday,
            }
          : prev
      );
      setCurrentIndex(lastSwiped.index);
      setLastSwiped(null);
      showToast('Last swipe undone');
    } catch {
      showToast('Could not undo swipe');
    }
  };

  const visibleCards = cards.slice(currentIndex, currentIndex + 3);
  const currentCard = cards[currentIndex];

  return (
    <div className="flex flex-col h-full w-full max-w-lg mx-auto px-4 pt-3 pb-4">
      {/* Guest Banner or Authenticated Top Header */}
      {isGuest ? (
        <div
          className={`flex items-center justify-between px-4 py-2.5 rounded-2xl mb-3 shadow-sm border ${
            isDark
              ? 'bg-[#1A1A2E]/95 border-[#3A3A5C] text-[#F0F0FF]'
              : 'bg-white/95 border-[#E8EAF6] text-[#1A1A2E]'
          }`}
        >
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#6C63FF]/10 text-[#6C63FF] text-xs font-black tracking-wider">
              <Flame className="w-3.5 h-3.5 fill-current" />
              ASH
            </span>
            <Eye className="w-4 h-4 text-[#6C63FF]" />
            <span className="text-sm font-bold text-[#6C63FF]">
              {guestViewCount >= GUEST_FREE_VIEWS ? 'Limit reached' : 'Guest'}
            </span>
            <span className={`text-xs ${isDark ? 'text-[#9B9BC0]' : 'text-[#6B7194]'}`}>
              • {Math.max(0, GUEST_FREE_VIEWS - guestViewCount)} left
            </span>
          </div>
          <button
            type="button"
            onClick={() => onPromptLogin('banner')}
            className="px-3.5 py-1.5 rounded-full text-xs font-bold text-white shadow cursor-pointer transition hover:opacity-95"
            style={{
              background:
                guestViewCount >= GUEST_FREE_VIEWS
                  ? 'linear-gradient(135deg, #FF6B6B 0%, #F43F5E 100%)'
                  : 'linear-gradient(135deg, #6C63FF 0%, #9F7AEA 100%)',
            }}
          >
            Join Free
          </button>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#6C63FF]/10 text-[#6C63FF] text-xs font-black tracking-wider">
              <Flame className="w-3.5 h-3.5 fill-current" />
              ASH
            </span>
            {user.isPremium ? (
              <span
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold text-white shadow"
                style={{ background: 'linear-gradient(135deg, #FFD700 0%, #F59E0B 100%)' }}
              >
                <Crown className="w-3.5 h-3.5" />
                PREMIUM
              </span>
            ) : (
              <button
                type="button"
                onClick={onOpenPremium}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border border-[#FFD700]/60 bg-[#FFD700]/10 text-[#F59E0B] hover:bg-[#FFD700]/20 transition cursor-pointer"
              >
                <Crown className="w-3.5 h-3.5" />
                Upgrade
              </button>
            )}
            <div className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#FF6B6B]/10 border border-[#FF6B6B]/30 text-xs font-bold text-[#FF6B6B]">
              <Flame className="w-3.5 h-3.5" />
              <span>{swipesRemaining}</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenTopPicks}
              title="Top Picks"
              className={`w-9 h-9 rounded-xl flex items-center justify-center border transition cursor-pointer ${
                isDark
                  ? 'bg-[#232342] border-[#3A3A5C] text-[#FFD700] hover:bg-[#2D2D52]'
                  : 'bg-white border-[#E8EAF6] text-[#F59E0B] hover:bg-[#F5F6FF]'
              }`}
            >
              <Trophy className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onOpenExplore}
              title="Explore Grid"
              className={`w-9 h-9 rounded-xl flex items-center justify-center border transition cursor-pointer ${
                isDark
                  ? 'bg-[#232342] border-[#3A3A5C] text-[#4ECDC4] hover:bg-[#2D2D52]'
                  : 'bg-white border-[#E8EAF6] text-[#4ECDC4] hover:bg-[#F5F6FF]'
              }`}
            >
              <Compass className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onOpenPreferences}
              title="Discovery Filters"
              className={`w-9 h-9 rounded-xl flex items-center justify-center border transition cursor-pointer ${
                isDark
                  ? 'bg-[#232342] border-[#3A3A5C] text-[#F0F0FF] hover:bg-[#2D2D52]'
                  : 'bg-white border-[#E8EAF6] text-[#6C63FF] hover:bg-[#F5F6FF]'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>
            <div
              title="Super Likes left today"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#4ECDC4]/15 text-[#2DB5AA] text-xs font-bold"
            >
              <Star className="w-3.5 h-3.5 fill-current" />
              <span>{superLikesRemaining}</span>
            </div>
          </div>
        </div>
      )}

      {/* Toast Feedback */}
      {toast && (
        <div className="mb-2 px-4 py-2 rounded-xl bg-[#1A1A2E] text-white text-xs font-semibold text-center shadow-lg">
          {toast}
        </div>
      )}

      {/* Card Stack */}
      <div className="relative flex-1 min-h-[420px] max-h-[600px] w-full">
        {loading ? (
          <div
            className={`w-full h-full rounded-[24px] animate-pulse flex items-center justify-center ${
              isDark ? 'bg-[#1A1A2E]' : 'bg-[#E8EAF6]'
            }`}
          >
            <Sparkles className="w-10 h-10 text-[#6C63FF]/50" />
          </div>
        ) : visibleCards.length > 0 ? (
          visibleCards
            .slice()
            .reverse()
            .map((profile, revIdx) => {
              const stackIndex = visibleCards.length - 1 - revIdx;
              return (
                <SwipeCard
                  key={profile.id}
                  profile={profile}
                  isTop={stackIndex === 0}
                  stackIndex={stackIndex}
                  onSwipeLeft={(p) => handleSwipe(p, 'pass')}
                  onSwipeRight={(p) => handleSwipe(p, 'like')}
                  onViewProfile={(p) => {
                    if (isGuest) {
                      onPromptLogin('view');
                    } else {
                      onViewProfile(p);
                    }
                  }}
                />
              );
            })
        ) : (
          <div
            className={`w-full h-full rounded-[24px] p-8 flex flex-col items-center justify-center text-center border shadow-sm ${
              isDark
                ? 'bg-[#1A1A2E] border-[#3A3A5C] text-[#F0F0FF]'
                : 'bg-white border-[#E8EAF6] text-[#1A1A2E]'
            }`}
          >
            <div
              className="w-20 h-20 rounded-full flex items-center justify-center text-white mb-5 shadow-lg"
              style={{ background: 'linear-gradient(135deg, #6C63FF 0%, #9F7AEA 100%)' }}
            >
              <Sparkles className="w-10 h-10" />
            </div>
            <h3 className="text-xl font-extrabold mb-2">
              {isGuest ? 'Meet Real Singles Across India & Worldwide' : "You've Seen Everyone Nearby"}
            </h3>
            <p className={`text-sm mb-6 max-w-xs ${isDark ? 'text-[#9B9BC0]' : 'text-[#6B7194]'}`}>
              {isGuest
                ? 'Sign in or create an 18+ account to discover real members across India and the global Indian community.'
                : 'Refresh the stack or widen your distance and age filters to discover more matches.'}
            </p>
            <div className="flex gap-3">
              {isGuest ? (
                <button
                  type="button"
                  onClick={() => onPromptLogin('banner')}
                  className="px-6 py-2.5 rounded-xl font-bold text-white text-sm shadow cursor-pointer"
                  style={{ background: 'linear-gradient(135deg, #6C63FF 0%, #9F7AEA 100%)' }}
                >
                  Sign In / Join Free
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => void loadCards()}
                    className="px-5 py-2.5 rounded-xl font-bold text-white text-sm shadow cursor-pointer"
                    style={{ background: 'linear-gradient(135deg, #6C63FF 0%, #9F7AEA 100%)' }}
                  >
                    Refresh Profiles
                  </button>
                  <button
                    type="button"
                    onClick={onOpenPreferences}
                    className={`px-5 py-2.5 rounded-xl font-bold text-sm border cursor-pointer ${
                      isDark
                        ? 'border-[#3A3A5C] text-[#F0F0FF] hover:bg-[#232342]'
                        : 'border-[#E8EAF6] text-[#6C63FF] hover:bg-[#F5F6FF]'
                    }`}
                  >
                    Adjust Filters
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Action Buttons Row */}
      {currentCard && !loading && (
        <div className="flex items-center justify-center gap-5 pt-4 pb-1">
          <button
            type="button"
            onClick={handleUndo}
            disabled={!lastSwiped}
            title="Undo Last Swipe"
            className={`w-12 h-12 rounded-full flex items-center justify-center shadow-md border transition cursor-pointer disabled:opacity-40 ${
              isDark
                ? 'bg-[#1A1A2E] border-[#3A3A5C] text-[#F59E0B]'
                : 'bg-white border-[#E8EAF6] text-[#F59E0B] hover:scale-105'
            }`}
          >
            <RotateCcw className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => handleSwipe(currentCard, 'pass')}
            aria-label="Pass"
            className="w-16 h-16 rounded-full flex items-center justify-center text-white shadow-lg hover:scale-105 active:scale-95 transition cursor-pointer"
            style={{ background: 'linear-gradient(135deg, #FF6B6B 0%, #F43F5E 100%)' }}
          >
            <X className="w-8 h-8 stroke-[2.8]" />
          </button>

          <button
            type="button"
            onClick={() => handleSwipe(currentCard, 'superlike')}
            aria-label="Super Like"
            className="w-14 h-14 rounded-full flex items-center justify-center text-white shadow-lg hover:scale-105 active:scale-95 transition cursor-pointer"
            style={{ background: 'linear-gradient(135deg, #4ECDC4 0%, #3B82F6 100%)' }}
          >
            <Star className="w-6 h-6 fill-current" />
          </button>

          <button
            type="button"
            onClick={() => handleSwipe(currentCard, 'like')}
            aria-label="Like"
            className="w-16 h-16 rounded-full flex items-center justify-center text-white shadow-lg hover:scale-105 active:scale-95 transition cursor-pointer"
            style={{ background: 'linear-gradient(135deg, #6C63FF 0%, #FF6B9D 100%)' }}
          >
            <Heart className="w-7 h-7 fill-current" />
          </button>
        </div>
      )}

      {/* Match Modal */}
      <MatchModal
        match={matchedModal}
        currentUserPhoto={user?.photoURL || ''}
        onSendMessage={(m) => {
          setMatchedModal(null);
          onNewMatchChat(m);
        }}
        onKeepSwiping={() => setMatchedModal(null)}
      />
    </div>
  );
};
