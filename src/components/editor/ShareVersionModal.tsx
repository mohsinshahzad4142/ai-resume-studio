import { useEffect, useState } from 'react';
import { X, Globe, History, Copy, Check, RotateCcw, Loader2, ExternalLink } from 'lucide-react';
import { useResumeStore } from '../../store/useResumeStore';
import { useAuthStore } from '../../store/useAuthStore';
import {
  createVersionSnapshot,
  fetchResumeVersions,
  saveResumeToCloud,
  toggleResumePublicSharing,
} from '../../lib/firestoreService';
import { ResumeVersion } from '../../types/resume';
import { useToastStore } from '../ui/Toast';

interface ShareVersionModalProps {
  open: boolean;
  initialTab: 'share' | 'history';
  onClose: () => void;
  onNavigatePublic: (slug: string) => void;
}

export function ShareVersionModal({
  open,
  initialTab,
  onClose,
  onNavigatePublic,
}: ShareVersionModalProps) {
  const [tab, setTab] = useState<'share' | 'history'>(initialTab);
  const { resume, setSharingState, loadResume } = useResumeStore();
  const { firebaseUser, setAuthModalOpen } = useAuthStore();
  const pushToast = useToastStore((s) => s.push);

  const [slugInput, setSlugInput] = useState(
    resume.slug ||
      (resume.content.personal.fullName || 'resume')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '') +
        '-' +
        resume.id.slice(-4)
  );
  const [versions, setVersions] = useState<ResumeVersion[]>([]);
  const [snapshotLabel, setSnapshotLabel] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [viewCount, setViewCount] = useState(resume.viewsCount || 0);

  useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab]);

  useEffect(() => {
    if (!open) return;
    if (resume.slug) {
      fetch(`/api/analytics/view/${encodeURIComponent(resume.slug)}`)
        .then((r) => r.json())
        .then((d) => setViewCount(d.views || 0))
        .catch(() => {});
    }
    if (tab === 'history' && firebaseUser && firebaseUser.emailVerified) {
      setLoading(true);
      fetchResumeVersions(resume.id, firebaseUser.uid)
        .then(setVersions)
        .catch(() => setVersions([]))
        .finally(() => setLoading(false));
    }
  }, [open, tab, resume.id, resume.slug, firebaseUser]);

  if (!open) return null;

  const shareUrl = `${window.location.origin}/r/${slugInput}`;

  const handleToggleShare = async (nextPublic: boolean) => {
    if (!firebaseUser || !firebaseUser.emailVerified) {
      setAuthModalOpen(true);
      pushToast('info', 'Sign in with a verified account to publish a live resume link.');
      return;
    }
    setLoading(true);
    try {
      const cleanSlug = slugInput
        .toLowerCase()
        .replace(/[^a-z0-9_-]+/g, '-')
        .replace(/(^-|-$)/g, '');
      await saveResumeToCloud({ ...resume, ownerId: firebaseUser.uid });
      await toggleResumePublicSharing({ ...resume, ownerId: firebaseUser.uid }, nextPublic, cleanSlug);
      setSharingState(nextPublic, cleanSlug);
      setSlugInput(cleanSlug);
      pushToast('success', nextPublic ? 'Public share link is live.' : 'Public link disabled.');
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Unable to update sharing.');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSnapshot = async () => {
    if (!firebaseUser || !firebaseUser.emailVerified) {
      setAuthModalOpen(true);
      pushToast('info', 'Sign in to save cloud version snapshots.');
      return;
    }
    setLoading(true);
    try {
      await saveResumeToCloud({ ...resume, ownerId: firebaseUser.uid });
      const snap = await createVersionSnapshot(
        { ...resume, ownerId: firebaseUser.uid },
        snapshotLabel.trim() || `Snapshot ${new Date().toLocaleTimeString()}`
      );
      setVersions((v) => [snap, ...v]);
      setSnapshotLabel('');
      pushToast('success', 'Version snapshot saved.');
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Failed to save snapshot.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4 no-print">
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => setTab('share')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium ${
                tab === 'share'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Live Share Link</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('history')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium ${
                tab === 'history'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span>Version History</span>
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4 text-xs">
          {tab === 'share' ? (
            <>
              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Custom Share URL Slug
                </label>
                <div className="flex items-center gap-2">
                  <span className="text-slate-400">/r/</span>
                  <input
                    type="text"
                    value={slugInput}
                    onChange={(e) => setSlugInput(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
                <div>
                  <div className="font-semibold text-slate-900 dark:text-slate-100">
                    {resume.isPublic ? 'Public Link Active' : 'Private Draft'}
                  </div>
                  <div className="text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                    Total link views: {viewCount}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleToggleShare(!resume.isPublic)}
                  className={`px-4 py-2 rounded-lg font-medium text-white transition-colors ${
                    resume.isPublic
                      ? 'bg-slate-700 hover:bg-slate-800'
                      : 'bg-indigo-600 hover:bg-indigo-700'
                  }`}
                >
                  {loading ? 'Updating...' : resume.isPublic ? 'Make Private' : 'Publish Live Link'}
                </button>
              </div>

              {resume.isPublic && (
                <div className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700">
                  <input
                    readOnly
                    value={shareUrl}
                    className="flex-1 bg-transparent text-slate-700 dark:text-slate-300 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(shareUrl);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 1800);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800 hover:bg-slate-200"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>Copy</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onNavigatePublic(resume.slug || slugInput);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-indigo-600 text-white"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open</span>
                  </button>
                </div>
              )}
            </>
          ) : (
            <>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={snapshotLabel}
                  onChange={(e) => setSnapshotLabel(e.target.value)}
                  placeholder="Snapshot label (e.g. Tailored for Stripe)"
                  className="flex-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleCreateSnapshot}
                  className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-medium whitespace-nowrap"
                >
                  Save Snapshot
                </button>
              </div>

              {loading ? (
                <div className="flex items-center justify-center py-8 text-slate-400">
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  <span>Loading snapshots...</span>
                </div>
              ) : versions.length === 0 ? (
                <div className="text-center py-8 text-slate-500 dark:text-slate-400">
                  No snapshots saved yet. Save a version before major edits or JD tailoring.
                </div>
              ) : (
                <div className="max-h-64 overflow-y-auto space-y-2">
                  {versions.map((v) => (
                    <div
                      key={v.id}
                      className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-800"
                    >
                      <div>
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {v.label}
                        </div>
                        <div className="text-[11px] text-slate-500 tabular-nums">
                          {new Date(v.createdAt).toLocaleString()} · {v.templateId}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          loadResume({
                            ...resume,
                            templateId: v.templateId,
                            content: v.content,
                            styles: v.styles,
                            layout: v.layout,
                          });
                          pushToast('success', `Restored snapshot "${v.label}".`);
                          onClose();
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Restore</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
