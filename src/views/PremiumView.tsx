import React, { useState } from 'react';
import { ArrowLeft, Check, Crown, Heart, Palette, Sparkles, Star, Zap } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { apiRequest } from '../services/api';
import type { AuthUser } from '../types/dating';

interface PremiumViewProps {
  onBack: () => void;
}

export const PremiumView: React.FC<PremiumViewProps> = ({ onBack }) => {
  const { user, setUser } = useAuth();
  const { isDark } = useTheme();
  const [processing, setProcessing] = useState(false);

  const activateTrial = async () => {
    setProcessing(true);
    try {
      const res = await apiRequest<{ user: AuthUser }>('/api/premium/trial', { method: 'POST' });
      setUser(res.user);
    } finally {
      setProcessing(false);
    }
  };

  const upgradePlan = async (plan: 'monthly' | 'yearly') => {
    setProcessing(true);
    try {
      const res = await apiRequest<{ user: AuthUser }>('/api/premium/upgrade', {
        method: 'POST',
        body: JSON.stringify({ plan }),
      });
      setUser(res.user);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="h-full w-full max-w-2xl mx-auto px-4 pt-4 pb-8 overflow-y-auto no-scrollbar">
      <div className="flex items-center gap-3 mb-4">
        <button
          type="button"
          onClick={onBack}
          className={`w-10 h-10 rounded-xl flex items-center justify-center border cursor-pointer ${
            isDark
              ? 'bg-[#1A1A2E] border-[#3A3A5C] text-white'
              : 'bg-white border-[#E8EAF6] text-[#1A1A2E]'
          }`}
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-xl font-extrabold">ASH Premium</h1>
          <p className={`text-xs ${isDark ? 'text-[#9B9BC0]' : 'text-[#6B7194]'}`}>
            Supercharge your matches & stand out
          </p>
        </div>
      </div>

      <div
        className="rounded-3xl p-6 text-white shadow-xl mb-5"
        style={{ background: 'linear-gradient(135deg, #F59E0B 0%, #F97316 55%, #EC4899 100%)' }}
      >
        <div className="flex items-center gap-2 mb-2">
          <Crown className="w-6 h-6" />
          <span className="text-xs font-extrabold uppercase tracking-wider">
            {user?.isPremium ? `Active (${user.premiumPlan || 'Premium'})` : 'Upgrade Your Experience'}
          </span>
        </div>
        <h2 className="text-2xl font-black mb-1">
          {user?.isPremium ? 'You Have Full Premium Access' : 'Unlock Unlimited Connections'}
        </h2>
        <p className="text-sm text-white/90">
          See who already likes you, swipe without limits, and customize every chat.
        </p>
      </div>

      <div
        className={`rounded-3xl p-5 border space-y-3.5 mb-5 ${
          isDark
            ? 'bg-[#1A1A2E] border-[#3A3A5C] text-[#F0F0FF]'
            : 'bg-white border-[#E8EAF6] text-[#1A1A2E]'
        }`}
      >
        {[
          { icon: Heart, color: '#FF6B9D', title: 'Unlimited Daily Swipes', desc: 'No 50-swipe daily cap' },
          { icon: Sparkles, color: '#FFD700', title: 'See Who Likes You', desc: 'Reveal full profiles in your Likes tab' },
          { icon: Star, color: '#4ECDC4', title: '5 Super Likes Every Day', desc: 'Stand out 3x more in discovery' },
          { icon: Palette, color: '#8B5CF6', title: 'All Premium Chat Themes', desc: 'Unlock Forest & Midnight themes' },
          { icon: Zap, color: '#F59E0B', title: 'Priority Top Picks', desc: 'First look at curated standout profiles' },
        ].map((f) => (
          <div key={f.title} className="flex items-center gap-3.5">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
              style={{ backgroundColor: `${f.color}20`, color: f.color }}
            >
              <f.icon className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold">{f.title}</p>
              <p className={`text-xs ${isDark ? 'text-[#9B9BC0]' : 'text-[#6B7194]'}`}>{f.desc}</p>
            </div>
          </div>
        ))}
      </div>

      {user?.isPremium ? (
        <div className="rounded-2xl p-4 bg-[#10B981]/15 border border-[#10B981]/30 text-[#10B981] flex items-center justify-center gap-2 font-bold text-sm">
          <Check className="w-5 h-5" />
          <span>Premium benefits are active on your account</span>
        </div>
      ) : (
        <div className="space-y-3">
          <button
            type="button"
            disabled={processing}
            onClick={activateTrial}
            className="w-full py-4 rounded-2xl text-white font-extrabold shadow-lg cursor-pointer transition hover:opacity-95"
            style={{ background: 'linear-gradient(135deg, #6C63FF 0%, #9F7AEA 100%)' }}
          >
            Start 7-Day Free Trial
          </button>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              disabled={processing}
              onClick={() => upgradePlan('monthly')}
              className={`p-4 rounded-2xl border text-left cursor-pointer transition ${
                isDark
                  ? 'bg-[#1A1A2E] border-[#3A3A5C] hover:border-[#6C63FF]'
                  : 'bg-white border-[#E8EAF6] hover:border-[#6C63FF]'
              }`}
            >
              <p className="text-xs font-bold text-[#6B7194]">Monthly</p>
              <p className="text-xl font-black mt-0.5">₹100<span className="text-xs font-medium">/mo</span></p>
            </button>

            <button
              type="button"
              disabled={processing}
              onClick={() => upgradePlan('yearly')}
              className={`p-4 rounded-2xl border-2 border-[#F59E0B] text-left cursor-pointer relative ${
                isDark ? 'bg-[#1A1A2E]' : 'bg-white'
              }`}
            >
              <span className="absolute -top-2.5 right-3 px-2 py-0.5 rounded-full bg-[#F59E0B] text-white text-[10px] font-extrabold">
                SAVE 17%
              </span>
              <p className="text-xs font-bold text-[#F59E0B]">Annual</p>
              <p className="text-xl font-black mt-0.5">₹999<span className="text-xs font-medium">/yr</span></p>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
