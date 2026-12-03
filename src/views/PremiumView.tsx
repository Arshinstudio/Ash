import React, { useEffect, useState } from 'react';
import { ArrowLeft, Check, Crown, Lock, ShieldCheck, Sparkles, Star, Zap } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { auth } from '../lib/firebase';
import { getTierEntitlements } from '../utils/validation';

interface PremiumViewProps {
  onBack: () => void;
}

interface PaymentConfigResponse {
  paymentsEnabled: boolean;
  providers: { razorpay: boolean; stripe: boolean };
  message: string;
}

export const PremiumView: React.FC<PremiumViewProps> = ({ onBack }) => {
  const { user } = useAuth();
  const { isDark } = useTheme();
  const [config, setConfig] = useState<PaymentConfigResponse | null>(null);
  const [checkoutNotice, setCheckoutNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const token = await auth.currentUser?.getIdToken();
        const res = await fetch('/api/payments/config', {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (!res.ok) {
          throw new Error('Payments disabled');
        }
        const raw = (await res.json()) as {
          configured?: boolean;
          paymentsEnabled?: boolean;
          provider?: 'razorpay' | 'stripe' | null;
        };
        if (!active) return;
        const enabled = Boolean(raw.paymentsEnabled ?? raw.configured);
        setConfig({
          paymentsEnabled: enabled,
          providers: {
            razorpay: raw.provider === 'razorpay',
            stripe: raw.provider === 'stripe',
          },
          message: enabled
            ? 'Live payment gateway ready.'
            : 'Payment processing is currently disabled until a verified Razorpay or Stripe gateway is configured.',
        });
      } catch {
        if (!active) return;
        setConfig({
          paymentsEnabled: false,
          providers: { razorpay: false, stripe: false },
          message: 'Payment processing is currently disabled until a provider is configured.',
        });
      }
    })();
    return () => {
      active = false;
    };
  }, [user?.id]);

  const currentEntitlements = getTierEntitlements(user?.membershipTier);

  const attemptCheckout = async (tier: 'plus' | 'premium', plan: 'monthly' | 'yearly') => {
    setCheckoutNotice(null);
    try {
      const token = await auth.currentUser?.getIdToken();
      const res = await fetch('/api/payments/create-checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ tier, plan }),
      });
      const data = (await res.json()) as { error?: string };
      setCheckoutNotice(
        data.error || 'Paid subscriptions require a verified payment gateway configuration.'
      );
    } catch {
      setCheckoutNotice('Payment gateway is not configured yet.');
    }
  };

  return (
    <div className="h-full w-full max-w-2xl mx-auto px-4 pt-4 pb-8 overflow-y-auto no-scrollbar space-y-5">
      <div className="flex items-center gap-3">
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
          <h1 className="text-xl font-extrabold">ASH Membership Plans</h1>
          <p className={`text-xs ${isDark ? 'text-[#9B9BC0]' : 'text-[#6B7194]'}`}>
            Current Plan: <strong className="text-[#4ECDC4]">{currentEntitlements.label}</strong>
          </p>
        </div>
      </div>

      {/* Hero Banner */}
      <div
        className="rounded-3xl p-6 text-white shadow-xl"
        style={{ background: 'linear-gradient(135deg, #F59E0B 0%, #F97316 55%, #EC4899 100%)' }}
      >
        <div className="flex items-center gap-2 mb-2">
          <Crown className="w-6 h-6" />
          <span className="text-xs font-extrabold uppercase tracking-wider">
            {currentEntitlements.label}
          </span>
        </div>
        <h2 className="text-2xl font-black mb-1">
          {user?.membershipTier === 'premium'
            ? 'ASH Premium Active'
            : user?.membershipTier === 'plus'
              ? 'ASH Plus Active'
              : 'Transparent Membership Tiers'}
        </h2>
        <p className="text-sm text-white/90">
          Subscriptions are validated strictly on the backend and remain disabled until a live Razorpay or Stripe gateway is configured.
        </p>
      </div>

      {/* Payment Readiness Notice */}
      <div
        className={`rounded-2xl p-4 border flex items-start gap-2.5 text-xs ${
          isDark
            ? 'bg-[#1A1A2E] border-[#3A3A5C] text-[#9B9BC0]'
            : 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]'
        }`}
      >
        <Lock className="w-4 h-4 shrink-0 mt-0.5 text-[#F59E0B]" />
        <div>
          <p className="font-bold">
            {config?.paymentsEnabled
              ? 'Live payment gateway ready'
              : 'Paid Upgrades Disabled (No Simulated Billing)'}
          </p>
          <p className="mt-0.5">
            {config?.message ||
              'Checkout is locked until verified Razorpay or Stripe keys are provisioned. Only genuine verified payments or authorized administrator records can grant Plus or Premium tiers.'}
          </p>
        </div>
      </div>

      {checkoutNotice && (
        <div className="p-3.5 rounded-2xl bg-[#FF6B6B]/15 border border-[#FF6B6B]/30 text-[#FF6B6B] text-xs font-semibold">
          {checkoutNotice}
        </div>
      )}

      {/* Three Tiers */}
      <div className="space-y-4">
        {/* ASH Free */}
        <div
          className={`rounded-3xl p-5 border space-y-3 ${
            isDark
              ? 'bg-[#1A1A2E] border-[#3A3A5C] text-[#F0F0FF]'
              : 'bg-white border-[#E8EAF6] text-[#1A1A2E]'
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-extrabold">ASH Free</h3>
              <p className={`text-xs ${isDark ? 'text-[#9B9BC0]' : 'text-[#6B7194]'}`}>
                Included for every verified adult member
              </p>
            </div>
            <span className="text-xl font-black text-[#4ECDC4]">₹0</span>
          </div>
          <ul className={`text-xs space-y-1.5 ${isDark ? 'text-[#9B9BC0]' : 'text-[#4A4E6A]'}`}>
            <li className="flex items-center gap-2">
              <Check className="w-3.5 h-3.5 text-[#4ECDC4]" /> Basic discovery &amp; location filters
            </li>
            <li className="flex items-center gap-2">
              <Check className="w-3.5 h-3.5 text-[#4ECDC4]" /> 25 daily likes &amp; 1 Super Like
            </li>
            <li className="flex items-center gap-2">
              <Check className="w-3.5 h-3.5 text-[#4ECDC4]" /> Mutual matching &amp; real-time chat
            </li>
          </ul>
        </div>

        {/* ASH Plus */}
        <div
          className={`rounded-3xl p-5 border space-y-3 ${
            isDark
              ? 'bg-[#1A1A2E] border-[#6C63FF]/60 text-[#F0F0FF]'
              : 'bg-white border-[#6C63FF]/50 text-[#1A1A2E]'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Star className="w-5 h-5 text-[#6C63FF]" />
              <div>
                <h3 className="text-base font-extrabold">ASH Plus</h3>
                <p className={`text-xs ${isDark ? 'text-[#9B9BC0]' : 'text-[#6B7194]'}`}>
                  Enhanced control &amp; discovery flexibility
                </p>
              </div>
            </div>
            <div className="text-right">
              <span className="text-xl font-black">₹100</span>
              <span className="text-xs text-[#6B7194]">/mo</span>
            </div>
          </div>
          <ul className={`text-xs space-y-1.5 ${isDark ? 'text-[#9B9BC0]' : 'text-[#4A4E6A]'}`}>
            <li className="flex items-center gap-2">
              <Check className="w-3.5 h-3.5 text-[#6C63FF]" /> 150 daily likes &amp; 2 daily Super Likes
            </li>
            <li className="flex items-center gap-2">
              <Check className="w-3.5 h-3.5 text-[#6C63FF]" /> Advanced relationship &amp; location filters
            </li>
            <li className="flex items-center gap-2">
              <Check className="w-3.5 h-3.5 text-[#6C63FF]" /> Undo accidental swipes
            </li>
            <li className="flex items-center gap-2">
              <Check className="w-3.5 h-3.5 text-[#6C63FF]" /> Incognito profile visibility controls
            </li>
          </ul>
          <button
            type="button"
            disabled={!config?.paymentsEnabled || user?.membershipTier === 'plus'}
            onClick={() => void attemptCheckout('plus', 'monthly')}
            className="w-full py-3 rounded-2xl font-bold text-xs text-white bg-[#6C63FF] disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
          >
            {user?.membershipTier === 'plus'
              ? 'Current Plan'
              : config?.paymentsEnabled
                ? 'Subscribe to ASH Plus'
                : 'Payments Not Enabled Yet'}
          </button>
        </div>

        {/* ASH Premium */}
        <div
          className={`rounded-3xl p-5 border-2 border-[#F59E0B] space-y-3 ${
            isDark ? 'bg-[#1A1A2E] text-[#F0F0FF]' : 'bg-white text-[#1A1A2E]'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Crown className="w-5 h-5 text-[#F59E0B]" />
              <div>
                <h3 className="text-base font-extrabold">ASH Premium</h3>
                <p className={`text-xs ${isDark ? 'text-[#9B9BC0]' : 'text-[#6B7194]'}`}>
                  Maximum visibility, boosts &amp; likes reveal
                </p>
              </div>
            </div>
            <div className="text-right">
              <span className="text-xl font-black">₹249</span>
              <span className="text-xs text-[#6B7194]">/mo</span>
            </div>
          </div>
          <ul className={`text-xs space-y-1.5 ${isDark ? 'text-[#9B9BC0]' : 'text-[#4A4E6A]'}`}>
            <li className="flex items-center gap-2">
              <Zap className="w-3.5 h-3.5 text-[#F59E0B]" /> Profile boosts in discovery
            </li>
            <li className="flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-[#F59E0B]" /> See everyone who liked you
            </li>
            <li className="flex items-center gap-2">
              <Star className="w-3.5 h-3.5 text-[#F59E0B]" /> Unlimited likes &amp; 5 daily Super Likes
            </li>
            <li className="flex items-center gap-2">
              <ShieldCheck className="w-3.5 h-3.5 text-[#F59E0B]" /> All Plus benefits &amp; custom chat themes
            </li>
          </ul>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={!config?.paymentsEnabled || user?.membershipTier === 'premium'}
              onClick={() => void attemptCheckout('premium', 'monthly')}
              className="py-3 rounded-2xl font-bold text-xs text-white disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
              style={{ background: 'linear-gradient(135deg, #F59E0B 0%, #F97316 100%)' }}
            >
              {user?.membershipTier === 'premium'
                ? 'Active'
                : config?.paymentsEnabled
                  ? 'Monthly • ₹249'
                  : 'Monthly (Unavailable)'}
            </button>
            <button
              type="button"
              disabled={!config?.paymentsEnabled || user?.membershipTier === 'premium'}
              onClick={() => void attemptCheckout('premium', 'yearly')}
              className="py-3 rounded-2xl font-bold text-xs text-white disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
              style={{ background: 'linear-gradient(135deg, #6C63FF 0%, #EC4899 100%)' }}
            >
              {user?.membershipTier === 'premium'
                ? 'Active'
                : config?.paymentsEnabled
                  ? 'Yearly • ₹1,999'
                  : 'Yearly (Unavailable)'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
