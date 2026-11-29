import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Loader2, ShieldAlert } from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';
import {
  createCouponAdmin,
  deleteCouponAdmin,
  fetchAllAIUsageAdmin,
  fetchAllCouponsAdmin,
  fetchAllUsersAdmin,
  toggleCouponAdmin,
} from '../../lib/firestoreService';
import { AIUsageRecord, DiscountCoupon, UserProfile } from '../../types/resume';
import { TEMPLATES } from '../../templates';
import { useToastStore } from '../ui/Toast';

export function AdminDashboardView() {
  const { firebaseUser, profile } = useAuthStore();
  const pushToast = useToastStore((s) => s.push);

  const [tab, setTab] = useState<'overview' | 'users' | 'templates' | 'coupons'>('overview');
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [usage, setUsage] = useState<AIUsageRecord[]>([]);
  const [coupons, setCoupons] = useState<DiscountCoupon[]>([]);
  const [loading, setLoading] = useState(true);

  const [newCode, setNewCode] = useState('');
  const [newPercent, setNewPercent] = useState(25);
  const [newMaxUses, setNewMaxUses] = useState(100);

  const isAdmin =
    profile?.role === 'admin' ||
    (firebaseUser?.email === 'mohsinshahzad4142@gmail.com' && firebaseUser.emailVerified);

  useEffect(() => {
    if (!isAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    Promise.all([fetchAllUsersAdmin(), fetchAllAIUsageAdmin(), fetchAllCouponsAdmin()])
      .then(([u, a, c]) => {
        setUsers(u);
        setUsage(a);
        setCoupons(c);
      })
      .catch((err) => {
        pushToast('error', err instanceof Error ? err.message : 'Failed to load admin data.');
      })
      .finally(() => setLoading(false));
  }, [isAdmin, pushToast]);

  if (!isAdmin) {
    return (
      <div className="max-w-lg mx-auto my-16 p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-center space-y-3">
        <ShieldAlert className="w-8 h-8 text-rose-600 mx-auto" />
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Administrator Access Required
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Sign in with the verified administrator account to view analytics, users, and coupon controls.
        </p>
      </div>
    );
  }

  const proUsersCount = users.filter((u) => u.plan === 'pro').length;
  const estMrr = proUsersCount * 19;

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCode.trim()) return;
    try {
      const created = await createCouponAdmin(newCode.trim(), newPercent, newMaxUses);
      setCoupons((prev) => [created, ...prev]);
      setNewCode('');
      pushToast('success', `Coupon ${created.code} created.`);
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Failed to create coupon.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Admin Console
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Monitor users, AI usage telemetry, template catalog, revenue metrics, and discount coupons.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl text-xs">
          {(
            [
              { id: 'overview', label: 'Analytics & AI' },
              { id: 'users', label: `Users (${users.length})` },
              { id: 'templates', label: `Templates (${TEMPLATES.length})` },
              { id: 'coupons', label: `Coupons (${coupons.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3 py-1.5 rounded-lg font-medium whitespace-nowrap ${
                tab === t.id
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16 text-xs text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin mr-2" />
          <span>Loading telemetry...</span>
        </div>
      ) : (
        <>
          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                  <div className="text-xs text-slate-500">Registered Users</div>
                  <div className="text-2xl font-bold font-mono tabular-nums mt-1">
                    {users.length}
                  </div>
                </div>
                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                  <div className="text-xs text-slate-500">Pro Subscribers</div>
                  <div className="text-2xl font-bold font-mono tabular-nums mt-1">
                    {proUsersCount}
                  </div>
                </div>
                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                  <div className="text-xs text-slate-500">Estimated MRR</div>
                  <div className="text-2xl font-bold font-mono tabular-nums mt-1">${estMrr}</div>
                </div>
                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                  <div className="text-xs text-slate-500">AI Requests Logged</div>
                  <div className="text-2xl font-bold font-mono tabular-nums mt-1">
                    {usage.length}
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold">
                  Recent Gemini AI Usage
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500">
                      <tr>
                        <th className="text-left px-5 py-2.5 font-medium">Action</th>
                        <th className="text-left px-5 py-2.5 font-medium">User ID</th>
                        <th className="text-left px-5 py-2.5 font-medium">Model</th>
                        <th className="text-right px-5 py-2.5 font-medium">Credits</th>
                        <th className="text-right px-5 py-2.5 font-medium">Timestamp</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {usage.map((row) => (
                        <tr key={row.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                          <td className="px-5 py-2.5 font-medium">{row.action}</td>
                          <td className="px-5 py-2.5 font-mono text-slate-500">
                            {row.userId.slice(0, 12)}...
                          </td>
                          <td className="px-5 py-2.5 text-slate-600 dark:text-slate-400">
                            {row.model}
                          </td>
                          <td className="px-5 py-2.5 text-right font-mono tabular-nums">
                            {row.creditsUsed}
                          </td>
                          <td className="px-5 py-2.5 text-right font-mono tabular-nums text-slate-500">
                            {new Date(row.createdAt).toLocaleString()}
                          </td>
                        </tr>
                      ))}
                      {usage.length === 0 && (
                        <tr>
                          <td colSpan={5} className="px-5 py-8 text-center text-slate-500">
                            No AI invocations logged yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {tab === 'users' && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500">
                  <tr>
                    <th className="text-left px-5 py-3 font-medium">Name</th>
                    <th className="text-left px-5 py-3 font-medium">Email</th>
                    <th className="text-left px-5 py-3 font-medium">Role</th>
                    <th className="text-left px-5 py-3 font-medium">Plan</th>
                    <th className="text-right px-5 py-3 font-medium">Credits</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {users.map((u) => (
                    <tr key={u.uid}>
                      <td className="px-5 py-3 font-medium">{u.displayName}</td>
                      <td className="px-5 py-3 text-slate-600 dark:text-slate-400">{u.email}</td>
                      <td className="px-5 py-3 capitalize">{u.role}</td>
                      <td className="px-5 py-3 capitalize">{u.plan}</td>
                      <td className="px-5 py-3 text-right font-mono tabular-nums">{u.credits}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'templates' && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500">
                  <tr>
                    <th className="text-left px-5 py-3 font-medium">Template Name</th>
                    <th className="text-left px-5 py-3 font-medium">ID</th>
                    <th className="text-left px-5 py-3 font-medium">Category</th>
                    <th className="text-left px-5 py-3 font-medium">Layout</th>
                    <th className="text-left px-5 py-3 font-medium">ATS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {TEMPLATES.map((t) => (
                    <tr key={t.id}>
                      <td className="px-5 py-2.5 font-medium">{t.name}</td>
                      <td className="px-5 py-2.5 font-mono text-slate-500">{t.id}</td>
                      <td className="px-5 py-2.5">{t.subCategory}</td>
                      <td className="px-5 py-2.5">{t.layout.mode}</td>
                      <td className="px-5 py-2.5">{t.atsFriendly ? 'Yes' : 'Visual'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'coupons' && (
            <div className="space-y-4">
              <form
                onSubmit={handleCreateCoupon}
                className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-wrap items-end gap-3 text-xs"
              >
                <div>
                  <label className="block text-slate-500 mb-1">Coupon Code</label>
                  <input
                    type="text"
                    required
                    value={newCode}
                    onChange={(e) => setNewCode(e.target.value)}
                    placeholder="LAUNCH30"
                    className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 uppercase"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">Discount %</label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={newPercent}
                    onChange={(e) => setNewPercent(Number(e.target.value))}
                    className="w-24 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">Max Uses</label>
                  <input
                    type="number"
                    min={1}
                    value={newMaxUses}
                    onChange={(e) => setNewMaxUses(Number(e.target.value))}
                    className="w-24 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 text-white font-medium"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Create Coupon</span>
                </button>
              </form>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
                {coupons.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between px-5 py-3 text-xs"
                  >
                    <div>
                      <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                        {c.code}
                      </span>
                      <span className="text-slate-500 ml-2 tabular-nums">
                        {c.discountPercent}% off · {c.usedCount}/{c.maxUses} uses ·{' '}
                        {c.active ? 'Active' : 'Paused'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          await toggleCouponAdmin(c.id, !c.active);
                          setCoupons((prev) =>
                            prev.map((x) => (x.id === c.id ? { ...x, active: !c.active } : x))
                          );
                        }}
                        className="px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700"
                      >
                        {c.active ? 'Pause' : 'Activate'}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteCouponAdmin(c.id);
                          setCoupons((prev) => prev.filter((x) => x.id !== c.id));
                        }}
                        className="p-1.5 text-rose-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
                {coupons.length === 0 && (
                  <div className="px-5 py-8 text-center text-xs text-slate-500">
                    No discount coupons created yet.
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
