import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Ban,
  CheckCircle2,
  Crown,
  FileWarning,
  RefreshCw,
  ShieldCheck,
  Users,
  XCircle,
} from 'lucide-react';
import { SmartImage } from '../components/SmartImage';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import {
  adminGrantMembership,
  adminModerateProfileContent,
  adminModerateReport,
  adminReviewVerification,
  adminSetSuspension,
  loadAdminDashboardBundle,
  type AdminDashboardBundle,
} from '../services/adminAndSafety';
import type { MembershipTier } from '../types/dating';

interface AdminViewProps {
  onBack: () => void;
}

type AdminTab = 'overview' | 'reports' | 'verifications' | 'users' | 'subscriptions' | 'logs';

export const AdminView: React.FC<AdminViewProps> = ({ onBack }) => {
  const { user } = useAuth();
  const { isDark } = useTheme();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [bundle, setBundle] = useState<AdminDashboardBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [userSearch, setUserSearch] = useState('');
  const [notesMap, setNotesMap] = useState<Record<string, string>>({});

  // Authorized subscription grant state
  const [subTargetUid, setSubTargetUid] = useState('');
  const [subTier, setSubTier] = useState<MembershipTier>('plus');
  const [subPlan, setSubPlan] = useState<'none' | 'trial' | 'monthly' | 'yearly'>('monthly');
  const [subAmount, setSubAmount] = useState('100');
  const [subRef, setSubRef] = useState('');

  const loadData = useCallback(async () => {
    if (!user?.isAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await loadAdminDashboardBundle();
      setBundle(res);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load admin dashboard');
    } finally {
      setLoading(false);
    }
  }, [user?.isAdmin]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  if (!user?.isAdmin) {
    return (
      <div className="h-full w-full flex flex-col items-center justify-center p-6 text-center">
        <ShieldCheck className="w-12 h-12 text-[#FF6B6B] mb-3" />
        <h2 className="text-xl font-extrabold mb-1">Administrator Access Required</h2>
        <p className="text-sm text-[#6B7194] mb-4 max-w-sm">
          This area is restricted to verified ASH administrators.
        </p>
        <button
          type="button"
          onClick={onBack}
          className="px-5 py-2.5 rounded-xl bg-[#6C63FF] text-white text-sm font-bold cursor-pointer"
        >
          Go Back
        </button>
      </div>
    );
  }

  const cardClass = `rounded-3xl p-5 border ${
    isDark ? 'bg-[#1A1A2E] border-[#3A3A5C] text-[#F0F0FF]' : 'bg-white border-[#E8EAF6] text-[#1A1A2E]'
  }`;

  const inputClass = `w-full px-3 py-2 rounded-xl border text-xs outline-none ${
    isDark ? 'bg-[#232342] border-[#3A3A5C] text-white' : 'bg-[#F5F6FF] border-[#E8EAF6] text-[#1A1A2E]'
  }`;

  const flash = (msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(null), 3000);
  };

  const suspensionMap = new Map((bundle?.suspensions || []).map((s) => [s.uid, s]));
  const openReportsCount = (bundle?.reports || []).filter((r) => r.status === 'open').length;
  const pendingVerifCount = (bundle?.verifications || []).filter((v) => v.status === 'pending').length;
  const activeSuspCount = (bundle?.suspensions || []).filter((s) => s.active).length;
  const verifiedUsersCount = (bundle?.profiles || []).filter((p) => p.isVerified).length;

  const filteredProfiles = (bundle?.profiles || []).filter((p) => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.id.toLowerCase().includes(q) ||
      (p.locationName || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="h-full w-full max-w-4xl mx-auto px-4 pt-4 pb-8 overflow-y-auto no-scrollbar space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className={`w-10 h-10 rounded-xl flex items-center justify-center border cursor-pointer ${
              isDark ? 'bg-[#1A1A2E] border-[#3A3A5C] text-white' : 'bg-white border-[#E8EAF6]'
            }`}
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-xl font-extrabold">ASH Administrator Console</h1>
            <p className={`text-xs ${isDark ? 'text-[#9B9BC0]' : 'text-[#6B7194]'}`}>
              Moderation, verification review, subscriptions &amp; audit telemetry (private chat messages remain hidden)
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void loadData()}
          className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
            isDark ? 'bg-[#1A1A2E] border-[#3A3A5C] text-white' : 'bg-white border-[#E8EAF6]'
          }`}
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {statusMsg && (
        <div className="p-3 rounded-2xl bg-[#10B981]/15 border border-[#10B981]/40 text-[#10B981] text-xs font-bold">
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div className="p-3 rounded-2xl bg-[#FF6B6B]/15 border border-[#FF6B6B]/40 text-[#FF6B6B] text-xs font-bold">
          {errorMsg}
        </div>
      )}

      {/* Admin Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {(
          [
            { id: 'overview', label: 'Overview' },
            { id: 'reports', label: `Reports (${openReportsCount})` },
            { id: 'verifications', label: `Verifications (${pendingVerifCount})` },
            { id: 'users', label: `Users (${bundle?.profiles.length || 0})` },
            { id: 'subscriptions', label: 'Subscriptions' },
            { id: 'logs', label: 'Errors & Audit' },
          ] as { id: AdminTab; label: string }[]
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer transition ${
              tab === item.id
                ? 'bg-[#6C63FF] border-[#6C63FF] text-white'
                : isDark
                  ? 'bg-[#1A1A2E] border-[#3A3A5C] text-[#9B9BC0]'
                  : 'bg-white border-[#E8EAF6] text-[#6B7194]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {loading && !bundle ? (
        <div className={cardClass}>Loading moderation console...</div>
      ) : (
        <>
          {tab === 'overview' && bundle && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {[
                { label: 'Registered Profiles', val: bundle.profiles.length, icon: Users, color: '#6C63FF' },
                { label: 'Verified Profiles', val: verifiedUsersCount, icon: ShieldCheck, color: '#4ECDC4' },
                { label: 'Open Reports', val: openReportsCount, icon: FileWarning, color: '#FF6B6B' },
                { label: 'Pending Verifications', val: pendingVerifCount, icon: CheckCircle2, color: '#F59E0B' },
                { label: 'Active Suspensions', val: activeSuspCount, icon: Ban, color: '#F43F5E' },
                { label: 'Recorded Errors', val: bundle.errorLogs.length, icon: AlertTriangle, color: '#8B5CF6' },
              ].map((stat) => (
                <div key={stat.label} className={cardClass}>
                  <stat.icon className="w-5 h-5 mb-2" style={{ color: stat.color }} />
                  <p className="text-2xl font-black">{stat.val}</p>
                  <p className={`text-xs ${isDark ? 'text-[#9B9BC0]' : 'text-[#6B7194]'}`}>
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>
          )}

          {tab === 'reports' && bundle && (
            <div className="space-y-3">
              {bundle.reports.length === 0 ? (
                <div className={cardClass}>No safety reports submitted yet.</div>
              ) : (
                bundle.reports.map((rep) => (
                  <div key={rep.id} className={`${cardClass} space-y-2.5`}>
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-full bg-[#FF6B6B]/15 text-[#FF6B6B] text-[11px] font-bold uppercase">
                          {rep.category.replace('_', ' ')}
                        </span>
                        <span className="text-xs font-bold">{rep.reason}</span>
                      </div>
                      <span className="text-[11px] font-bold uppercase text-[#4ECDC4]">
                        {rep.status}
                      </span>
                    </div>
                    <p className={`text-xs ${isDark ? 'text-[#9B9BC0]' : 'text-[#6B7194]'}`}>
                      Reporter: <code>{rep.reporterUid}</code> • Target: <code>{rep.targetUid}</code>
                    </p>
                    {rep.details && <p className="text-xs">{rep.details}</p>}
                    <input
                      type="text"
                      placeholder="Moderator resolution notes..."
                      value={notesMap[rep.id] ?? rep.resolutionNotes}
                      onChange={(e) =>
                        setNotesMap((m) => ({ ...m, [rep.id]: e.target.value }))
                      }
                      className={inputClass}
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busyId === rep.id}
                        onClick={async () => {
                          setBusyId(rep.id);
                          await adminModerateReport(
                            user.id,
                            rep.id,
                            rep.targetUid,
                            'reviewed',
                            notesMap[rep.id] || 'Reviewed by admin'
                          );
                          await loadData();
                          setBusyId(null);
                          flash('Report marked reviewed');
                        }}
                        className="px-3 py-1.5 rounded-xl bg-[#6C63FF] text-white text-xs font-bold cursor-pointer"
                      >
                        Mark Reviewed
                      </button>
                      <button
                        type="button"
                        disabled={busyId === rep.id}
                        onClick={async () => {
                          setBusyId(rep.id);
                          await adminSetSuspension(
                            user.id,
                            rep.targetUid,
                            true,
                            'suspended',
                            notesMap[rep.id] || `Suspended due to report (${rep.category})`
                          );
                          await adminModerateReport(
                            user.id,
                            rep.id,
                            rep.targetUid,
                            'actioned',
                            notesMap[rep.id] || 'Account suspended'
                          );
                          await loadData();
                          setBusyId(null);
                          flash('Account suspended & report actioned');
                        }}
                        className="px-3 py-1.5 rounded-xl bg-[#FF6B6B] text-white text-xs font-bold cursor-pointer"
                      >
                        Action &amp; Suspend User
                      </button>
                      <button
                        type="button"
                        disabled={busyId === rep.id}
                        onClick={async () => {
                          setBusyId(rep.id);
                          await adminModerateReport(
                            user.id,
                            rep.id,
                            rep.targetUid,
                            'dismissed',
                            notesMap[rep.id] || 'Dismissed after review'
                          );
                          await loadData();
                          setBusyId(null);
                          flash('Report dismissed');
                        }}
                        className="px-3 py-1.5 rounded-xl border border-[#3A3A5C]/40 text-xs font-bold cursor-pointer"
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'verifications' && bundle && (
            <div className="space-y-3">
              {bundle.verifications.length === 0 ? (
                <div className={cardClass}>No verification requests submitted yet.</div>
              ) : (
                bundle.verifications.map((ver) => (
                  <div key={ver.uid} className={`${cardClass} space-y-3`}>
                    <div className="flex items-start gap-3.5">
                      {ver.selfieDataUrl && (
                        <img
                          src={ver.selfieDataUrl}
                          alt={ver.applicantName}
                          className="w-20 h-20 rounded-2xl object-cover border border-[#4ECDC4]"
                        />
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-extrabold">
                            {ver.applicantName} (Age {ver.declaredAge})
                          </p>
                          <span className="text-[11px] font-bold uppercase text-[#F59E0B]">
                            {ver.status}
                          </span>
                        </div>
                        <p className={`text-xs ${isDark ? 'text-[#9B9BC0]' : 'text-[#6B7194]'}`}>
                          UID: <code>{ver.uid}</code> • Declared DOB: {ver.declaredDob || 'N/A'}
                        </p>
                        {ver.note && <p className="text-xs mt-1">Applicant note: {ver.note}</p>}
                      </div>
                    </div>

                    <input
                      type="text"
                      placeholder="Review note (required if rejecting)..."
                      value={notesMap[ver.uid] ?? ver.reviewNotes}
                      onChange={(e) =>
                        setNotesMap((m) => ({ ...m, [ver.uid]: e.target.value }))
                      }
                      className={inputClass}
                    />

                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={busyId === ver.uid}
                        onClick={async () => {
                          setBusyId(ver.uid);
                          await adminReviewVerification(
                            user.id,
                            ver.uid,
                            'approved',
                            notesMap[ver.uid] || 'Selfie and age confirmed'
                          );
                          await loadData();
                          setBusyId(null);
                          flash('Verification approved');
                        }}
                        className="px-3.5 py-2 rounded-xl bg-[#10B981] text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                      </button>
                      <button
                        type="button"
                        disabled={busyId === ver.uid}
                        onClick={async () => {
                          setBusyId(ver.uid);
                          await adminReviewVerification(
                            user.id,
                            ver.uid,
                            'rejected',
                            notesMap[ver.uid] || 'Selfie unclear or does not match profile'
                          );
                          await loadData();
                          setBusyId(null);
                          flash('Verification rejected');
                        }}
                        className="px-3.5 py-2 rounded-xl bg-[#FF6B6B] text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Reject
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'users' && bundle && (
            <div className="space-y-3">
              <input
                type="text"
                placeholder="Search users by name, UID, or city..."
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                className={inputClass}
              />
              {filteredProfiles.map((p) => {
                const susp = suspensionMap.get(p.id);
                const isSusp = Boolean(p.isSuspended || susp?.active);
                return (
                  <div key={p.id} className={`${cardClass} space-y-2.5`}>
                    <div className="flex items-center gap-3">
                      <SmartImage
                        src={p.photoURL}
                        alt={p.name}
                        className="w-12 h-12 rounded-2xl object-cover shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-extrabold truncate">
                          {p.name}, {p.age} • {p.locationName}
                        </p>
                        <p className={`text-[11px] truncate ${isDark ? 'text-[#9B9BC0]' : 'text-[#6B7194]'}`}>
                          UID: <code>{p.id}</code> • Tier: {(p.membershipTier || 'free').toUpperCase()} •{' '}
                          {p.isVerified ? 'Verified' : 'Self-declared'}
                          {isSusp ? ` • ${susp?.type?.toUpperCase() || 'SUSPENDED'}` : ''}
                        </p>
                      </div>
                    </div>
                    <p className="text-xs opacity-90">{p.bio}</p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busyId === p.id}
                        onClick={async () => {
                          setBusyId(p.id);
                          await adminModerateProfileContent(
                            user.id,
                            p.id,
                            { bio: '[Moderated for community guideline compliance]' },
                            'Removed inappropriate profile bio'
                          );
                          await loadData();
                          setBusyId(null);
                          flash('Profile bio moderated');
                        }}
                        className="px-3 py-1.5 rounded-xl bg-[#F59E0B]/15 text-[#F59E0B] text-xs font-bold cursor-pointer"
                      >
                        Moderate Bio
                      </button>

                      {p.id !== user.id &&
                        (isSusp ? (
                          <button
                            type="button"
                            disabled={busyId === p.id}
                            onClick={async () => {
                              setBusyId(p.id);
                              await adminSetSuspension(
                                user.id,
                                p.id,
                                false,
                                'suspended',
                                'Reinstated by administrator'
                              );
                              await loadData();
                              setBusyId(null);
                              flash('Account reinstated');
                            }}
                            className="px-3 py-1.5 rounded-xl bg-[#10B981] text-white text-xs font-bold cursor-pointer"
                          >
                            Reinstate Account
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              disabled={busyId === p.id}
                              onClick={async () => {
                                setBusyId(p.id);
                                await adminSetSuspension(
                                  user.id,
                                  p.id,
                                  true,
                                  'suspended',
                                  'Suspended by administrator review'
                                );
                                await loadData();
                                setBusyId(null);
                                flash('User suspended');
                              }}
                              className="px-3 py-1.5 rounded-xl bg-[#FF6B6B] text-white text-xs font-bold cursor-pointer"
                            >
                              Suspend
                            </button>
                            <button
                              type="button"
                              disabled={busyId === p.id}
                              onClick={async () => {
                                setBusyId(p.id);
                                await adminSetSuspension(
                                  user.id,
                                  p.id,
                                  true,
                                  'banned',
                                  'Permanently banned by administrator review'
                                );
                                await loadData();
                                setBusyId(null);
                                flash('User banned');
                              }}
                              className="px-3 py-1.5 rounded-xl bg-[#7F1D1D] text-white text-xs font-bold cursor-pointer"
                            >
                              Ban
                            </button>
                          </>
                        ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'subscriptions' && bundle && (
            <div className="space-y-4">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!subTargetUid.trim()) return;
                  setBusyId('sub');
                  try {
                    await adminGrantMembership(
                      user.id,
                      subTargetUid.trim(),
                      subTier,
                      subPlan,
                      Number(subAmount) || 0,
                      subRef
                    );
                    await loadData();
                    setSubRef('');
                    flash('Subscription and payment record updated');
                  } catch (err) {
                    setErrorMsg(err instanceof Error ? err.message : 'Failed to update subscription');
                  } finally {
                    setBusyId(null);
                  }
                }}
                className={`${cardClass} space-y-3`}
              >
                <div className="flex items-center gap-2">
                  <Crown className="w-4 h-4 text-[#F59E0B]" />
                  <h2 className="text-sm font-extrabold">
                    Authorized Subscription &amp; Payment Record Entry
                  </h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <select
                    required
                    value={subTargetUid}
                    onChange={(e) => setSubTargetUid(e.target.value)}
                    className={inputClass}
                  >
                    <option value="">Select user...</option>
                    {bundle.profiles.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.id.slice(0, 8)}) — {p.membershipTier || 'free'}
                      </option>
                    ))}
                  </select>
                  <select
                    value={subTier}
                    onChange={(e) => setSubTier(e.target.value as MembershipTier)}
                    className={inputClass}
                  >
                    <option value="free">ASH Free</option>
                    <option value="plus">ASH Plus</option>
                    <option value="premium">ASH Premium</option>
                  </select>
                  <select
                    value={subPlan}
                    onChange={(e) =>
                      setSubPlan(e.target.value as 'none' | 'trial' | 'monthly' | 'yearly')
                    }
                    className={inputClass}
                  >
                    <option value="none">None</option>
                    <option value="trial">Trial</option>
                    <option value="monthly">Monthly</option>
                    <option value="yearly">Yearly</option>
                  </select>
                  <input
                    type="number"
                    min={0}
                    placeholder="Authorized INR amount"
                    value={subAmount}
                    onChange={(e) => setSubAmount(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <input
                  type="text"
                  maxLength={120}
                  placeholder="Verified payment receipt / authorization reference ID"
                  value={subRef}
                  onChange={(e) => setSubRef(e.target.value)}
                  className={inputClass}
                />
                <button
                  type="submit"
                  disabled={busyId === 'sub'}
                  className="px-4 py-2 rounded-xl bg-[#6C63FF] text-white text-xs font-bold cursor-pointer"
                >
                  Record Payment &amp; Update Tier
                </button>
              </form>

              <div className={`${cardClass} space-y-2`}>
                <h3 className="text-sm font-extrabold">
                  Payment Records ({bundle.paymentRecords.length})
                </h3>
                {bundle.paymentRecords.length === 0 ? (
                  <p className="text-xs text-[#6B7194]">No payment records logged.</p>
                ) : (
                  bundle.paymentRecords.map((pr) => (
                    <div key={pr.id} className="text-xs py-1.5 border-b border-[#3A3A5C]/20">
                      <strong>{pr.tier.toUpperCase()}</strong> ({pr.plan}) • ₹{pr.amountInr} • UID:{' '}
                      <code>{pr.uid}</code> • Ref: {pr.referenceId}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {tab === 'logs' && bundle && (
            <div className="space-y-4">
              <div className={`${cardClass} space-y-2`}>
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-[#F59E0B]" />
                  <h3 className="text-sm font-extrabold">
                    Technical Error Logs ({bundle.errorLogs.length})
                  </h3>
                </div>
                {bundle.errorLogs.length === 0 ? (
                  <p className="text-xs text-[#6B7194]">No runtime errors recorded.</p>
                ) : (
                  bundle.errorLogs.slice(0, 25).map((el) => (
                    <div key={el.id} className="text-xs py-1.5 border-b border-[#3A3A5C]/20">
                      <span className="font-bold text-[#FF6B6B]">[{el.context}]</span> {el.message}{' '}
                      <span className="opacity-60">({new Date(el.createdAt).toLocaleString()})</span>
                    </div>
                  ))
                )}
              </div>

              <div className={`${cardClass} space-y-2`}>
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4 text-[#4ECDC4]" />
                  <h3 className="text-sm font-extrabold">
                    Moderation Audit History ({bundle.auditLogs.length})
                  </h3>
                </div>
                {bundle.auditLogs.length === 0 ? (
                  <p className="text-xs text-[#6B7194]">No moderation actions recorded yet.</p>
                ) : (
                  bundle.auditLogs.slice(0, 30).map((al) => (
                    <div key={al.id} className="text-xs py-1.5 border-b border-[#3A3A5C]/20">
                      <strong>{al.action}</strong> → Target: <code>{al.targetUid}</code> •{' '}
                      {al.details} ({new Date(al.createdAt).toLocaleString()})
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
