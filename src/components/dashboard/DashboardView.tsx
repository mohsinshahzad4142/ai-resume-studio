import { useState } from 'react';
import {
  Plus,
  Copy,
  Trash2,
  ExternalLink,
  FileUp,
  FileText,
  Target,
  Mic,
  MailCheck,
  ArrowUpRight,
} from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';
import { useResumeStore } from '../../store/useResumeStore';
import {
  deleteResumeFromCloud,
  saveResumeToCloud,
} from '../../lib/firestoreService';
import { resendVerificationEmail } from '../../lib/firebase';
import { ResumeDocument } from '../../types/resume';
import { useToastStore } from '../ui/Toast';

interface DashboardViewProps {
  onNavigate: (path: string) => void;
}

export function DashboardView({ onNavigate }: DashboardViewProps) {
  const { firebaseUser, profile, setAuthModalOpen } = useAuthStore();
  const { resumesList, loadResume, createNewFromTemplate, setPendingWorkflowTab } = useResumeStore();
  const pushToast = useToastStore((s) => s.push);
  const [search, setSearch] = useState('');

  const filtered = resumesList.filter((r) =>
    r.title.toLowerCase().includes(search.toLowerCase())
  );

  const handleDuplicate = async (item: ResumeDocument) => {
    if (!firebaseUser || !firebaseUser.emailVerified) return;
    const copy: ResumeDocument = {
      ...structuredClone(item),
      id: `res-${Date.now()}`,
      title: `${item.title} (Copy)`,
      isPublic: false,
      slug: '',
      viewsCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    try {
      await saveResumeToCloud(copy, true);
      pushToast('success', 'Resume duplicated.');
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Duplication failed.');
    }
  };

  const handleDelete = async (item: ResumeDocument) => {
    try {
      await deleteResumeFromCloud(item.id, item.slug);
      pushToast('info', 'Resume deleted.');
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 lg:px-8 py-8 space-y-8">
      {/* Verification Notice for Email/Password users */}
      {firebaseUser && !firebaseUser.emailVerified && (
        <div className="p-4 rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-amber-900 dark:text-amber-200">
            <MailCheck className="w-4 h-4 shrink-0" />
            <span>
              Verify your email ({firebaseUser.email}) to unlock cloud saving, version history, and public sharing.
            </span>
          </div>
          <button
            type="button"
            onClick={async () => {
              await resendVerificationEmail(firebaseUser);
              pushToast('success', 'Verification link re-sent to your inbox.');
            }}
            className="px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-medium whitespace-nowrap"
          >
            Resend Verification
          </button>
        </div>
      )}

      {/* Top Account & Metrics Strip */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Workspace Dashboard
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            Manage saved resumes, templates, AI credits, and public sharing links.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              createNewFromTemplate('modern-sidebar', firebaseUser?.uid || 'local-guest');
              onNavigate('/');
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Resume</span>
          </button>
        </div>
      </div>

      {/* 4-Column KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="text-xs text-slate-500 dark:text-slate-400">Saved Cloud Resumes</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-1">
            {resumesList.length}
          </div>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="text-xs text-slate-500 dark:text-slate-400">AI Credits Balance</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-1">
            {profile?.credits ?? 25}
          </div>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="text-xs text-slate-500 dark:text-slate-400">Active Subscription</div>
          <div className="flex items-center justify-between mt-1">
            <span className="text-2xl font-bold capitalize text-slate-900 dark:text-slate-100">
              {profile?.plan || 'Free'}
            </span>
            {profile?.plan !== 'pro' && (
              <button
                type="button"
                onClick={() => onNavigate('/pricing')}
                className="text-xs font-medium text-indigo-600 dark:text-indigo-400 inline-flex items-center gap-0.5 hover:underline"
              >
                <span>Upgrade</span>
                <ArrowUpRight className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="text-xs text-slate-500 dark:text-slate-400">Public Shared Links</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-1">
            {resumesList.filter((r) => r.isPublic).length}
          </div>
        </div>
      </div>

      {/* Quick Workflows Launchpad */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          Start a New Creation Workflow
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            {
              title: 'Clone & Upgrade File',
              desc: 'Upload PDF, DOCX, or screenshot',
              icon: FileUp,
              action: () => {
                setPendingWorkflowTab('clone');
                onNavigate('/');
              },
            },
            {
              title: 'Prompt-to-CV',
              desc: 'Turn rough notes into a full CV',
              icon: FileText,
              action: () => {
                setPendingWorkflowTab('prompt');
                onNavigate('/');
              },
            },
            {
              title: 'JD Match Mode',
              desc: 'Optimize for 95+ ATS match',
              icon: Target,
              action: () => {
                setPendingWorkflowTab('jd');
                onNavigate('/');
              },
            },
            {
              title: 'Voice-to-CV',
              desc: 'Speak your career story aloud',
              icon: Mic,
              action: () => {
                setPendingWorkflowTab('voice');
                onNavigate('/');
              },
            },
          ].map((wf) => {
            const Icon = wf.icon;
            return (
              <button
                key={wf.title}
                type="button"
                onClick={wf.action}
                className="text-left p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-indigo-400 transition-colors"
              >
                <Icon className="w-4 h-4 text-indigo-600 dark:text-indigo-400 mb-2" />
                <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {wf.title}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{wf.desc}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Saved Resumes List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            My Saved Resumes
          </h2>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter resumes..."
            className="w-56 px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          />
        </div>

        {!firebaseUser ? (
          <div className="p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-center space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Sign in to sync and manage your cloud resumes
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Your local canvas edits are preserved, and signing in enables unlimited Firestore backups, version history, and public links.
            </p>
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="px-4 py-2 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
            >
              Sign In / Create Account
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-center space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              No saved resumes yet
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Open the Builder and click Save Cloud, or start from one of 22 JSON templates.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('/templates')}
              className="px-4 py-2 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
            >
              Browse Templates
            </button>
          </div>
        ) : (
          <div className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 divide-y divide-slate-200 dark:divide-slate-800 overflow-hidden">
            {filtered.map((item) => (
              <div
                key={item.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        loadResume(item);
                        onNavigate('/');
                      }}
                      className="text-sm font-semibold text-slate-900 dark:text-slate-100 hover:text-indigo-600 truncate"
                    >
                      {item.title}
                    </button>
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                    {item.templateId} · Updated {new Date(item.updatedAt).toLocaleDateString()}
                    {item.atsScore > 0 ? ` · ATS ${item.atsScore}/100` : ''}
                    {item.isPublic ? ` · Public /r/${item.slug}` : ''}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      loadResume(item);
                      onNavigate('/');
                    }}
                    className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    Open Editor
                  </button>
                  {item.isPublic && item.slug && (
                    <button
                      type="button"
                      onClick={() => onNavigate(`/r/${item.slug}`)}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                      title="View Public Link"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDuplicate(item)}
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                    title="Duplicate Resume"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item)}
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                    title="Delete Resume"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
