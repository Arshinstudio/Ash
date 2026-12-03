import React from 'react';
import { Bell, CheckCheck, Heart, MessageCircle, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import type { AppNotification } from '../types/dating';

interface NotificationsDrawerProps {
  open: boolean;
  notifications: AppNotification[];
  onClose: () => void;
  onSelectNotification: (notif: AppNotification) => void;
  onMarkAllRead: () => void;
}

export const NotificationsDrawer: React.FC<NotificationsDrawerProps> = ({
  open,
  notifications,
  onClose,
  onSelectNotification,
  onMarkAllRead,
}) => {
  const { isDark } = useTheme();
  const { t } = useLanguage();

  if (!open) return null;

  const unreadCount = notifications.filter((n) => !n.read).length;

  const iconForType = (type: AppNotification['type']) => {
    switch (type) {
      case 'match':
        return <Heart className="w-4 h-4 text-[#FF6B9D]" />;
      case 'message':
        return <MessageCircle className="w-4 h-4 text-[#6C63FF]" />;
      case 'verification':
        return <ShieldCheck className="w-4 h-4 text-[#4ECDC4]" />;
      case 'security':
        return <ShieldAlert className="w-4 h-4 text-[#F59E0B]" />;
      default:
        return <Bell className="w-4 h-4 text-[#6C63FF]" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-sm">
      <div
        className={`w-full max-w-md h-full flex flex-col shadow-2xl ${
          isDark ? 'bg-[#1A1A2E] text-[#F0F0FF] border-l border-[#3A3A5C]' : 'bg-white text-[#1A1A2E]'
        }`}
      >
        <div
          className={`px-5 py-4 border-b flex items-center justify-between ${
            isDark ? 'border-[#3A3A5C]' : 'border-[#E8EAF6]'
          }`}
        >
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-[#6C63FF]" />
            <h2 className="text-lg font-extrabold">{t('notifications.title')}</h2>
            {unreadCount > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-[#6C63FF] text-white text-[11px] font-bold">
                {unreadCount}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold text-[#6C63FF] hover:bg-[#6C63FF]/10 cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>{t('notifications.markAllRead')}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close notifications"
              className={`w-9 h-9 rounded-full flex items-center justify-center cursor-pointer ${
                isDark ? 'bg-[#232342] text-white' : 'bg-[#F5F6FF] text-[#1A1A2E]'
              }`}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {notifications.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-6">
              <div
                className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-3 ${
                  isDark ? 'bg-[#232342]' : 'bg-[#F5F6FF]'
                }`}
              >
                <Bell className="w-6 h-6 text-[#6C63FF]" />
              </div>
              <p className="text-sm font-bold">{t('notifications.empty')}</p>
              <p className={`text-xs mt-1 ${isDark ? 'text-[#9B9BC0]' : 'text-[#6B7194]'}`}>
                Match alerts, new messages, verification updates, and security notices appear here.
              </p>
            </div>
          ) : (
            notifications.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => onSelectNotification(n)}
                className={`w-full text-left p-3.5 rounded-2xl border transition flex items-start gap-3 cursor-pointer ${
                  n.read
                    ? isDark
                      ? 'bg-[#1A1A2E] border-[#3A3A5C]/60 opacity-75'
                      : 'bg-white border-[#E8EAF6] opacity-80'
                    : isDark
                      ? 'bg-[#232342] border-[#6C63FF]/50'
                      : 'bg-[#F5F6FF] border-[#6C63FF]/35'
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    isDark ? 'bg-[#1A1A2E]' : 'bg-white'
                  }`}
                >
                  {iconForType(n.type)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold truncate">{n.title}</p>
                    {!n.read && <span className="w-2 h-2 rounded-full bg-[#6C63FF] shrink-0" />}
                  </div>
                  <p className={`text-xs mt-0.5 leading-relaxed ${isDark ? 'text-[#9B9BC0]' : 'text-[#6B7194]'}`}>
                    {n.body}
                  </p>
                  <p className={`text-[10px] mt-1.5 ${isDark ? 'text-[#9B9BC0]/70' : 'text-[#9CA3C0]'}`}>
                    {new Date(n.createdAt).toLocaleString()}
                  </p>
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
