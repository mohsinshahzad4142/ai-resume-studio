import { useState } from 'react';
import { Check, Loader2, Tag } from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';
import { upgradeUserPlanToPro, validateCouponCode } from '../../lib/firestoreService';
import { useToastStore } from '../ui/Toast';

export function PricingView() {
  const { firebaseUser, profile, setAuthModalOpen, updatePlan } = useAuthStore();
  const pushToast = useToastStore((s) => s.push);

  const [billing, setBilling] = useState<'monthly' | 'annual'>('monthly');
  const [couponInput, setCouponInput] = useState('');
  const [appliedDiscount, setAppliedDiscount] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  const baseMonthly = billing === 'annual' ? 12 : 19;
  const finalPrice = appliedDiscount
    ? Math.max(0, +(baseMonthly * (1 - appliedDiscount / 100)).toFixed(2))
    : baseMonthly;

  const handleApplyCoupon = async () => {
    if (!couponInput.trim()) return;
    if (!firebaseUser) {
      setAuthModalOpen(true);
      return;
    }
    const found = await validateCouponCode(couponInput);
    if (!found) {
      pushToast('error', 'Coupon code is invalid or expired.');
      setAppliedDiscount(null);
      return;
    }
    setAppliedDiscount(found.discountPercent);
    pushToast('success', `Applied ${found.discountPercent}% discount (${found.code}).`);
  };

  const handleCheckout = async () => {
    if (!firebaseUser) {
      setAuthModalOpen(true);
      pushToast('info', 'Sign in first to upgrade your account.');
      return;
    }
    if (!firebaseUser.emailVerified) {
      pushToast('info', 'Please verify your email address before upgrading.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/stripe/create-checkout-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          plan: billing === 'annual' ? 'pro_annual' : 'pro_monthly',
          couponCode: couponInput.trim() || undefined,
          userEmail: firebaseUser.email,
          origin: window.location.origin,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Checkout failed.');

      if (data.mode === 'stripe' && data.url) {
        window.location.href = data.url;
        return;
      }

      // Preview sandbox verification flow when live Stripe key isn't set
      const verifyRes = await fetch('/api/stripe/verify-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: data.sessionId }),
      });
      const verified = await verifyRes.json();
      if (verified.verified) {
        const nextCredits = await upgradeUserPlanToPro(
          firebaseUser.uid,
          profile?.credits ?? 25,
          verified.creditsToAdd || 500
        );
        updatePlan('pro', nextCredits);
        pushToast('success', 'Pro plan activated with 500 AI credits (Preview Checkout).');
      }
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Unable to start checkout.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 lg:px-8 py-10 space-y-10">
      <div className="text-center space-y-3 max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Transparent Plans for Active Job Seekers
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Start free with core templates and live editing, or upgrade to Pro for unlimited ATS audits, Career Kit generation, and all 22 templates.
        </p>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl mt-2">
          <button
            type="button"
            onClick={() => setBilling('monthly')}
            className={`px-4 py-1.5 text-xs font-medium rounded-lg ${
              billing === 'monthly'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setBilling('annual')}
            className={`px-4 py-1.5 text-xs font-medium rounded-lg ${
              billing === 'annual'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Annual (Save 37%)
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
        {/* Free Tier */}
        <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div>
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                For individual candidates exploring options
              </div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 mt-1">
                Starter Free
              </h2>
            </div>

            <div className="text-3xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
              $0<span className="text-xs font-normal text-slate-500"> / month</span>
            </div>

            <ul className="space-y-2.5 text-xs text-slate-600 dark:text-slate-300 pt-3 border-t border-slate-100 dark:border-slate-800">
              {[
                '18 core JSON resume templates',
                '25 complimentary AI credits on signup',
                'Live inline canvas editor & photo framer',
                'PDF Print, DOCX Word, Plain Text & JSON exports',
                'Cloud auto-save & public /r/[slug] link',
              ].map((feat) => (
                <li key={feat} className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          <button
            type="button"
            disabled
            className="w-full py-2.5 px-4 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500"
          >
            {profile?.plan === 'pro' ? 'Included in Pro' : 'Current Default Plan'}
          </button>
        </div>

        {/* Pro Tier */}
        <div className="p-6 rounded-2xl border-2 border-indigo-600 bg-white dark:bg-slate-900 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div>
              <div className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                For active applicants & career transitions
              </div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 mt-1">
                Pro Studio
              </h2>
            </div>

            <div className="flex items-baseline gap-2">
              <div className="text-3xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                ${finalPrice}
                <span className="text-xs font-normal text-slate-500"> / month</span>
              </div>
              {appliedDiscount && (
                <span className="text-xs text-emerald-600 font-medium">
                  ({appliedDiscount}% coupon applied)
                </span>
              )}
            </div>

            <ul className="space-y-2.5 text-xs text-slate-600 dark:text-slate-300 pt-3 border-t border-slate-100 dark:border-slate-800">
              {[
                'All 22+ Design-Heavy & Academic JSON templates',
                '+500 AI credits for ATS Audits, JD Match & Auto-Fix',
                'Multimodal PDF/DOCX/Image Clone & Voice-to-CV',
                'Career Kit Generator (Cover Letter, LinkedIn, Pitch)',
                'Interview Prep Simulator & 16-Language Translator',
              ].map((feat) => (
                <li key={feat} className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-indigo-600 shrink-0" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>

            {/* Discount Coupon */}
            <div className="flex gap-2 pt-2">
              <div className="relative flex-1">
                <Tag className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="Promo coupon code"
                  className="w-full pl-8 pr-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>
              <button
                type="button"
                onClick={handleApplyCoupon}
                className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Apply
              </button>
            </div>
          </div>

          <button
            type="button"
            disabled={loading || profile?.plan === 'pro'}
            onClick={handleCheckout}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 rounded-lg transition-colors"
          >
            {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>
              {profile?.plan === 'pro' ? 'Pro Plan Active' : 'Upgrade with Stripe Checkout'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
