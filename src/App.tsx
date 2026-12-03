import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Flame, Heart, LogOut, ShieldAlert, ShieldBan, User } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginModal, type LoginPromptReason } from './components/LoginModal';
import { NotificationsDrawer } from './components/NotificationsDrawer';
import { ViewProfileModal } from './components/ViewProfileModal';
import { DiscoverView } from './views/DiscoverView';
import { MatchesView } from './views/MatchesView';
import { ChatView } from './views/ChatView';
import { ExploreView } from './views/ExploreView';
import { ProfileView } from './views/ProfileView';
import { PreferencesView } from './views/PreferencesView';
import { EventsView } from './views/EventsView';
import { PremiumView } from './views/PremiumView';
import { SafetyView } from './views/SafetyView';
import { AdminView } from './views/AdminView';
import {
  deleteMatch,
  loadMatchesAndLikes,
  recordSwipe,
  respondToLike,
  subscribeMatchesRealtime,
} from './services/firestoreDating';
import {
  markAllNotificationsRead,
  markNotificationRead,
  reportAndMaybeBlockUser,
  subscribeNotifications,
} from './services/adminAndSafety';
import type {
  AppNotification,
  MatchConversation,
  ReceivedLike,
  ReportCategory,
  UserProfile,
} from './types/dating';

type ActiveScreen =
  | { type: 'tab'; tab: 'discover' | 'matches' | 'profile' }
  | { type: 'chat'; match: MatchConversation }
  | { type: 'explore'; mode: 'explore' | 'topPicks' }
  | { type: 'preferences' }
  | { type: 'events' }
  | { type: 'premium' }
  | { type: 'safety' }
  | { type: 'admin' };

const REPORT_OPTIONS: { category: ReportCategory; label: string }[] = [
  { category: 'harassment', label: 'Harassment or abusive messages' },
  { category: 'scams', label: 'Financial scam / extortion attempt' },
  { category: 'impersonation', label: 'Impersonation / stolen photos' },
  { category: 'inappropriate_content', label: 'Inappropriate or explicit content' },
  { category: 'suspected_underage', label: 'Suspected underage user (under 18)' },
  { category: 'other', label: 'Other safety concern' },
];

function AppShell() {
  const { user, loading: authLoading, needsOnboarding, needsVerification, logout } = useAuth();
  const { isDark } = useTheme();
  const { setLanguage, t } = useLanguage();

  const [screen, setScreen] = useState<ActiveScreen>({ type: 'tab', tab: 'discover' });
  const [loginOpen, setLoginOpen] = useState(false);
  const [loginReason, setLoginReason] = useState<LoginPromptReason>('banner');
  const [guestViewCount, setGuestViewCount] = useState(0);

  const [matches, setMatches] = useState<MatchConversation[]>([]);
  const [receivedLikes, setReceivedLikes] = useState<ReceivedLike[]>([]);
  const [matchesLoading, setMatchesLoading] = useState(false);

  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [notifsOpen, setNotifsOpen] = useState(false);
  const seenNotifIdsRef = useRef<Set<string>>(new Set());

  const [viewedProfile, setViewedProfile] = useState<UserProfile | null>(null);
  const [reportTarget, setReportTarget] = useState<UserProfile | null>(null);
  const [reportCategory, setReportCategory] = useState<ReportCategory>('harassment');
  const [reportDetails, setReportDetails] = useState('');

  const promptLogin = (reason: LoginPromptReason) => {
    setLoginReason(reason);
    setLoginOpen(true);
  };

  useEffect(() => {
    if (needsOnboarding || needsVerification) {
      setLoginOpen(true);
    }
  }, [needsOnboarding, needsVerification]);

  useEffect(() => {
    if (user?.preferredLanguage) {
      setLanguage(user.preferredLanguage);
    }
  }, [user?.preferredLanguage, setLanguage]);

  const loadMatches = useCallback(async () => {
    if (!user || user.suspension?.active) {
      setMatches([]);
      setReceivedLikes([]);
      return;
    }
    setMatchesLoading(true);
    try {
      const res = await loadMatchesAndLikes(user);
      setMatches(res.matches);
      setReceivedLikes(res.receivedLikes);
    } finally {
      setMatchesLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadMatches();
  }, [loadMatches]);

  useEffect(() => {
    if (!user || user.suspension?.active) {
      setNotifications([]);
      return;
    }

    const unsubMatches = subscribeMatchesRealtime(user.id, () => {
      void loadMatches();
    });

    const unsubNotifs = subscribeNotifications(user.id, (items) => {
      setNotifications(items);
      if (
        user.preferences.notifications.push &&
        typeof window !== 'undefined' &&
        'Notification' in window &&
        Notification.permission === 'granted'
      ) {
        for (const n of items) {
          if (!n.read && !seenNotifIdsRef.current.has(n.id)) {
            seenNotifIdsRef.current.add(n.id);
            new Notification(n.title, { body: n.body });
          }
        }
      }
      for (const n of items) seenNotifIdsRef.current.add(n.id);
    });

    return () => {
      unsubMatches();
      unsubNotifs();
    };
  }, [user, loadMatches]);

  useEffect(() => {
    if (!user && screen.type !== 'tab') {
      setScreen({ type: 'tab', tab: 'discover' });
    }
  }, [user, screen.type]);

  const unreadCount = useMemo(
    () => matches.reduce((sum, m) => sum + (m.unreadCount || 0), 0),
    [matches]
  );

  const unreadNotifCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const handleTabSwitch = (tab: 'discover' | 'matches' | 'profile') => {
    if (!user && tab !== 'discover') {
      promptLogin(tab === 'matches' ? 'matches' : 'banner');
      return;
    }
    setScreen({ type: 'tab', tab });
  };

  const handleUnmatch = async (matchId: string) => {
    await deleteMatch(matchId);
    setMatches((prev) => prev.filter((m) => m.matchId !== matchId));
    if (screen.type === 'chat' && screen.match.matchId === matchId) {
      setScreen({ type: 'tab', tab: 'matches' });
    }
  };

  const handleRespondLike = async (likeId: string, action: 'like' | 'pass') => {
    if (!user) return;
    const targetLike = receivedLikes.find((l) => l.id === likeId);
    if (!targetLike) return;
    const res = await respondToLike(user, likeId, targetLike.user, action);
    setReceivedLikes((prev) => prev.filter((l) => l.id !== likeId));
    if (res.isMatch && res.match) {
      setMatches((prev) => [res.match!, ...prev]);
    }
  };

  const handleQuickExploreLike = async (profile: UserProfile) => {
    if (!user) {
      promptLogin('like');
      return;
    }
    const res = await recordSwipe(user, profile, 'like');
    if (res.isMatch && res.match) {
      setMatches((prev) => [res.match!, ...prev]);
    }
  };

  const handleReportSubmit = async (blockUser: boolean) => {
    if (!reportTarget || !user) return;
    const chosen = REPORT_OPTIONS.find((r) => r.category === reportCategory);
    await reportAndMaybeBlockUser(
      user.id,
      reportTarget.id,
      reportCategory,
      chosen?.label || 'Safety concern',
      reportDetails,
      blockUser
    );
    if (blockUser) {
      setMatches((prev) => prev.filter((m) => m.otherUser.id !== reportTarget.id));
      setReceivedLikes((prev) => prev.filter((l) => l.user.id !== reportTarget.id));
      if (screen.type === 'chat' && screen.match.otherUser.id === reportTarget.id) {
        setScreen({ type: 'tab', tab: 'matches' });
      }
    }
    setReportTarget(null);
    setReportDetails('');
    setViewedProfile(null);
  };

  if (authLoading) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-[#1A1A2E] text-white">
        <Flame className="w-12 h-12 text-[#FF6B9D] animate-pulse mb-3" />
        <p className="text-sm font-semibold">Loading ASH...</p>
      </div>
    );
  }

  if (user?.suspension?.active) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-[#0D0D1A] text-[#F0F0FF] p-6">
        <div className="max-w-md w-full rounded-3xl bg-[#1A1A2E] border border-[#FF6B6B]/40 p-7 text-center space-y-4 shadow-2xl">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#FF6B6B]/15 text-[#FF6B6B] flex items-center justify-center">
            <ShieldBan className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-extrabold">
            Account {user.suspension.type === 'banned' ? 'Banned' : 'Suspended'}
          </h1>
          <p className="text-sm text-[#9B9BC0] leading-relaxed">
            {user.suspension.reason || 'Your account has been restricted by ASH moderation.'}
          </p>
          <button
            type="button"
            onClick={() => void logout()}
            className="w-full py-3 rounded-2xl bg-[#FF6B6B] text-white font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    );
  }

  const showBottomTabs = screen.type === 'tab';

  return (
    <div
      className={`h-screen w-screen flex flex-col overflow-hidden transition-colors ${
        isDark
          ? 'bg-[#0D0D1A] text-[#F0F0FF]'
          : 'bg-gradient-to-b from-[#F0F2FF] to-[#FAFBFF] text-[#1A1A2E]'
      }`}
    >
      {/* Main Viewport */}
      <main className="flex-1 min-h-0 overflow-hidden">
        {screen.type === 'tab' && screen.tab === 'discover' && (
          <DiscoverView
            onPromptLogin={promptLogin}
            onViewProfile={(p) => setViewedProfile(p)}
            onOpenExplore={() => setScreen({ type: 'explore', mode: 'explore' })}
            onOpenTopPicks={() => setScreen({ type: 'explore', mode: 'topPicks' })}
            onOpenPreferences={() => setScreen({ type: 'preferences' })}
            onOpenPremium={() => setScreen({ type: 'premium' })}
            onOpenNotifications={() => setNotifsOpen(true)}
            unreadNotifications={unreadNotifCount}
            onMatchCreated={(m) => setMatches((prev) => [m, ...prev])}
            onNewMatchChat={(m) => setScreen({ type: 'chat', match: m })}
            guestViewCount={guestViewCount}
            setGuestViewCount={setGuestViewCount}
          />
        )}

        {screen.type === 'tab' && screen.tab === 'matches' && (
          <MatchesView
            matches={matches}
            receivedLikes={receivedLikes}
            loading={matchesLoading}
            onOpenChat={(m) => setScreen({ type: 'chat', match: m })}
            onViewProfile={(p) => setViewedProfile(p)}
            onUnmatch={handleUnmatch}
            onRespondLike={handleRespondLike}
            onOpenPremium={() => setScreen({ type: 'premium' })}
          />
        )}

        {screen.type === 'tab' && screen.tab === 'profile' && (
          <ProfileView
            onOpenPreferences={() => setScreen({ type: 'preferences' })}
            onOpenEvents={() => setScreen({ type: 'events' })}
            onOpenPremium={() => setScreen({ type: 'premium' })}
            onOpenSafety={() => setScreen({ type: 'safety' })}
            onOpenAdmin={user?.isAdmin ? () => setScreen({ type: 'admin' }) : undefined}
          />
        )}

        {screen.type === 'chat' && (
          <ChatView
            match={screen.match}
            onBack={() => setScreen({ type: 'tab', tab: 'matches' })}
            onViewProfile={(p) => setViewedProfile(p)}
            onReportUser={(p) => setReportTarget(p)}
            onUnmatch={handleUnmatch}
            onConversationUpdated={loadMatches}
          />
        )}

        {screen.type === 'explore' && (
          <ExploreView
            mode={screen.mode}
            onBack={() => setScreen({ type: 'tab', tab: 'discover' })}
            onViewProfile={(p) => setViewedProfile(p)}
            onQuickLike={handleQuickExploreLike}
          />
        )}

        {screen.type === 'preferences' && (
          <PreferencesView onBack={() => setScreen({ type: 'tab', tab: 'profile' })} />
        )}

        {screen.type === 'events' && (
          <EventsView onBack={() => setScreen({ type: 'tab', tab: 'profile' })} />
        )}

        {screen.type === 'premium' && (
          <PremiumView onBack={() => setScreen({ type: 'tab', tab: 'profile' })} />
        )}

        {screen.type === 'safety' && (
          <SafetyView onBack={() => setScreen({ type: 'tab', tab: 'profile' })} />
        )}

        {screen.type === 'admin' && (
          <AdminView onBack={() => setScreen({ type: 'tab', tab: 'profile' })} />
        )}
      </main>

      {/* Bottom Tab Bar (Discover / Matches / Profile) */}
      {showBottomTabs && (
        <nav
          aria-label="Primary Navigation"
          className={`shrink-0 border-t px-4 py-2 ${
            isDark
              ? 'bg-[#1A1A2E]/95 border-[#3A3A5C]'
              : 'bg-white/95 border-[#E8EAF6]'
          }`}
        >
          <div className="max-w-lg mx-auto grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => handleTabSwitch('discover')}
              className={`flex flex-col items-center justify-center py-1.5 rounded-2xl transition cursor-pointer ${
                screen.tab === 'discover'
                  ? 'text-[#6C63FF]'
                  : isDark
                    ? 'text-[#9B9BC0] hover:text-white'
                    : 'text-[#6B7194] hover:text-[#1A1A2E]'
              }`}
            >
              <Flame className={`w-6 h-6 ${screen.tab === 'discover' ? 'fill-current' : ''}`} />
              <span className="text-[11px] font-bold mt-0.5">{t('nav.discover')}</span>
            </button>

            <button
              type="button"
              onClick={() => handleTabSwitch('matches')}
              className={`relative flex flex-col items-center justify-center py-1.5 rounded-2xl transition cursor-pointer ${
                screen.tab === 'matches'
                  ? 'text-[#F43F5E]'
                  : isDark
                    ? 'text-[#9B9BC0] hover:text-white'
                    : 'text-[#6B7194] hover:text-[#1A1A2E]'
              }`}
            >
              <div className="relative">
                <Heart className={`w-6 h-6 ${screen.tab === 'matches' ? 'fill-current' : ''}`} />
                {unreadCount > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#F43F5E] text-white text-[10px] font-extrabold flex items-center justify-center shadow">
                    {unreadCount}
                  </span>
                )}
              </div>
              <span className="text-[11px] font-bold mt-0.5">{t('nav.matches')}</span>
            </button>

            <button
              type="button"
              onClick={() => handleTabSwitch('profile')}
              className={`flex flex-col items-center justify-center py-1.5 rounded-2xl transition cursor-pointer ${
                screen.tab === 'profile'
                  ? 'text-[#6C63FF]'
                  : isDark
                    ? 'text-[#9B9BC0] hover:text-white'
                    : 'text-[#6B7194] hover:text-[#1A1A2E]'
              }`}
            >
              <User className={`w-6 h-6 ${screen.tab === 'profile' ? 'fill-current' : ''}`} />
              <span className="text-[11px] font-bold mt-0.5">{t('nav.profile')}</span>
            </button>
          </div>
        </nav>
      )}

      {/* Modals */}
      <LoginModal
        open={loginOpen}
        reason={loginReason}
        guestViewCount={guestViewCount}
        onClose={() => setLoginOpen(false)}
      />

      <NotificationsDrawer
        open={notifsOpen}
        notifications={notifications}
        onClose={() => setNotifsOpen(false)}
        onMarkAllRead={() => void markAllNotificationsRead(notifications)}
        onSelectNotification={(n) => {
          setNotifsOpen(false);
          if (!n.read) void markNotificationRead(n.id);
          if (n.linkTab === 'matches') setScreen({ type: 'tab', tab: 'matches' });
          else if (n.linkTab === 'profile') setScreen({ type: 'tab', tab: 'profile' });
          else if (n.linkTab === 'safety') setScreen({ type: 'safety' });
          else if (n.linkTab === 'premium') setScreen({ type: 'premium' });
          else setScreen({ type: 'tab', tab: 'discover' });
        }}
      />

      <ViewProfileModal
        profile={viewedProfile}
        onClose={() => setViewedProfile(null)}
        onReport={user ? (p) => setReportTarget(p) : undefined}
      />

      {reportTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4">
          <div
            className={`w-full max-w-sm rounded-3xl p-6 shadow-2xl space-y-4 ${
              isDark ? 'bg-[#1A1A2E] text-white border border-[#3A3A5C]' : 'bg-white text-[#1A1A2E]'
            }`}
          >
            <div className="flex items-center gap-2 text-[#FF6B6B]">
              <ShieldAlert className="w-5 h-5" />
              <h3 className="text-lg font-extrabold">Report {reportTarget.name}</h3>
            </div>
            <select
              value={reportCategory}
              onChange={(e) => setReportCategory(e.target.value as ReportCategory)}
              className={`w-full px-3.5 py-2.5 rounded-xl border text-sm ${
                isDark ? 'bg-[#232342] border-[#3A3A5C] text-white' : 'bg-[#F5F6FF] border-[#E8EAF6]'
              }`}
            >
              {REPORT_OPTIONS.map((opt) => (
                <option key={opt.category} value={opt.category}>
                  {opt.label}
                </option>
              ))}
            </select>
            <textarea
              rows={3}
              maxLength={400}
              placeholder="Optional details for our safety moderators..."
              value={reportDetails}
              onChange={(e) => setReportDetails(e.target.value)}
              className={`w-full px-3.5 py-2.5 rounded-xl border text-xs outline-none ${
                isDark ? 'bg-[#232342] border-[#3A3A5C] text-white' : 'bg-[#F5F6FF] border-[#E8EAF6]'
              }`}
            />
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => void handleReportSubmit(true)}
                className="w-full py-2.5 rounded-xl bg-[#FF6B6B] text-white text-sm font-bold cursor-pointer"
              >
                Report &amp; Block User
              </button>
              <button
                type="button"
                onClick={() => void handleReportSubmit(false)}
                className={`w-full py-2.5 rounded-xl text-sm font-semibold border cursor-pointer ${
                  isDark ? 'border-[#3A3A5C] text-[#F0F0FF]' : 'border-[#E8EAF6] text-[#1A1A2E]'
                }`}
              >
                Report Only
              </button>
              <button
                type="button"
                onClick={() => {
                  setReportTarget(null);
                  setReportDetails('');
                }}
                className={`w-full py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                  isDark ? 'text-[#9B9BC0]' : 'text-[#6B7194]'
                }`}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <LanguageProvider>
          <AuthProvider>
            <AppShell />
          </AuthProvider>
        </LanguageProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
