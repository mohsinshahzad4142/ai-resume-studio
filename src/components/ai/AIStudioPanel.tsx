import { useState } from 'react';
import {
  Activity,
  Wand2,
  Briefcase,
  MessageSquare,
  Languages,
  Loader2,
  Check,
  Copy,
  RefreshCw,
} from 'lucide-react';
import { useResumeStore } from '../../store/useResumeStore';
import { useAuthStore } from '../../store/useAuthStore';
import { logAIUsageAndDeductCredit } from '../../lib/firestoreService';
import { useToastStore } from '../ui/Toast';

type AITab = 'ats' | 'enhance' | 'kit' | 'interview' | 'translate';

const LANGUAGES = [
  'Spanish',
  'French',
  'German',
  'Portuguese',
  'Italian',
  'Dutch',
  'Swedish',
  'Japanese',
  'Korean',
  'Mandarin Chinese',
  'Arabic',
  'Hindi',
  'Urdu',
  'Turkish',
  'Polish',
  'Russian',
];

export function AIStudioPanel() {
  const [activeTab, setActiveTab] = useState<AITab>('ats');
  const [loading, setLoading] = useState(false);
  const [jdFilter, setJdFilter] = useState('');
  const [tone, setTone] = useState('Executive');
  const [targetRole, setTargetRole] = useState('');
  const [targetCompany, setTargetCompany] = useState('');
  const [targetLang, setTargetLang] = useState('Spanish');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const {
    resume,
    atsResult,
    careerKit,
    interviewPrep,
    setContent,
    setAtsResult,
    setCareerKit,
    setInterviewPrep,
  } = useResumeStore();
  const { firebaseUser, profile, updateCredits } = useAuthStore();
  const pushToast = useToastStore((s) => s.push);

  const trackCredit = async (action: string) => {
    if (firebaseUser && firebaseUser.emailVerified && profile) {
      try {
        const next = await logAIUsageAndDeductCredit(firebaseUser.uid, profile.credits, action, 1);
        updateCredits(next);
      } catch {
        // Non-blocking
      }
    }
  };

  const copyText = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
    pushToast('success', 'Copied to clipboard.');
  };

  const runAtsScan = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/ai/ats-score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: resume.content, jobDescription: jdFilter }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'ATS scan failed.');
      setAtsResult(data);
      await trackCredit('ats_score');
      pushToast('success', `ATS audit complete: ${data.overallScore}/100`);
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'ATS audit failed.');
    } finally {
      setLoading(false);
    }
  };

  const runAutoFixAll = async () => {
    if (!atsResult) return;
    setLoading(true);
    try {
      const res = await fetch('/api/ai/auto-fix', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: resume.content,
          suggestions: atsResult.suggestions,
          jobDescription: jdFilter,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Auto-fix failed.');
      setContent(data.content);
      await trackCredit('ats_auto_fix');
      pushToast('success', 'All ATS suggestions applied to your live resume.');
      // Re-run score silently
      const res2 = await fetch('/api/ai/ats-score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: data.content, jobDescription: jdFilter }),
      });
      if (res2.ok) setAtsResult(await res2.json());
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Auto-fix failed.');
    } finally {
      setLoading(false);
    }
  };

  const runEnhance = async (
    mode: 'rewrite_summary' | 'quantify_bullets' | 'fix_grammar' | 'adjust_tone' | 'suggest_skills'
  ) => {
    setLoading(true);
    try {
      const res = await fetch('/api/ai/enhance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          content: resume.content,
          tone,
          targetRole: targetRole || resume.content.personal.headline,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Enhancement failed.');
      setContent(data.content);
      await trackCredit(`enhance_${mode}`);
      pushToast('success', data.changeSummary || 'Resume enhanced.');
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Enhancement failed.');
    } finally {
      setLoading(false);
    }
  };

  const runCareerKit = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/ai/career-kit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: resume.content,
          targetRole: targetRole || resume.content.personal.headline,
          company: targetCompany,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Career Kit generation failed.');
      setCareerKit(data);
      await trackCredit('career_kit');
      pushToast('success', 'Cover letter, LinkedIn profile, and pitch generated.');
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Career Kit failed.');
    } finally {
      setLoading(false);
    }
  };

  const runInterviewPrep = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/ai/interview-prep', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: resume.content,
          targetRole: targetRole || resume.content.personal.headline,
          jobDescription: jdFilter,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Interview Prep failed.');
      setInterviewPrep(data);
      await trackCredit('interview_prep');
      pushToast('success', 'Generated role-specific interview simulator.');
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Interview Prep failed.');
    } finally {
      setLoading(false);
    }
  };

  const runTranslate = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/ai/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: resume.content, targetLanguage: targetLang }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Translation failed.');
      setContent(data.content);
      await trackCredit('translate');
      pushToast('success', `Translated entire resume into ${targetLang}.`);
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Translation failed.');
    } finally {
      setLoading(false);
    }
  };

  const tabs: Array<{ id: AITab; label: string; icon: any }> = [
    { id: 'ats', label: 'ATS', icon: Activity },
    { id: 'enhance', label: 'Enhance', icon: Wand2 },
    { id: 'kit', label: 'Career Kit', icon: Briefcase },
    { id: 'interview', label: 'Interview', icon: MessageSquare },
    { id: 'translate', label: 'Translate', icon: Languages },
  ];

  return (
    <div className="flex flex-col h-full text-xs">
      {/* Sub-navigation Tabs */}
      <div className="grid grid-cols-5 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg mb-4 shrink-0">
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-md text-[11px] font-medium transition-colors ${
                activeTab === t.id
                  ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span className="truncate max-w-full">{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Body */}
      <div className="flex-1 overflow-y-auto space-y-4 pr-1">
        {activeTab === 'ats' && (
          <div className="space-y-4">
            <div>
              <label className="block text-slate-500 dark:text-slate-400 mb-1">
                Optional Target JD for Keyword Check
              </label>
              <textarea
                rows={2}
                value={jdFilter}
                onChange={(e) => setJdFilter(e.target.value)}
                placeholder="Paste job requirements to benchmark keyword coverage..."
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>

            <button
              type="button"
              disabled={loading}
              onClick={runAtsScan}
              className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-medium disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" />
              )}
              <span>Run Live ATS Audit</span>
            </button>

            {atsResult && (
              <div className="space-y-4 pt-2 border-t border-slate-200 dark:border-slate-800">
                {/* Score Summary */}
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">Overall ATS Score</span>
                    <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                      {atsResult.overallScore}
                      <span className="text-xs font-normal text-slate-400"> / 100</span>
                    </div>
                  </div>
                  {atsResult.suggestions?.length > 0 && (
                    <button
                      type="button"
                      disabled={loading}
                      onClick={runAutoFixAll}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-medium whitespace-nowrap disabled:opacity-50"
                    >
                      Auto-Fix All
                    </button>
                  )}
                </div>

                {/* 7-Dimension Heatmap */}
                <div className="space-y-2">
                  {atsResult.categories?.map((cat) => {
                    const barColor =
                      cat.score >= 80
                        ? 'bg-emerald-600'
                        : cat.score >= 60
                        ? 'bg-amber-500'
                        : 'bg-rose-600';
                    return (
                      <div key={cat.name} className="space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-slate-800 dark:text-slate-200">
                            {cat.name}
                          </span>
                          <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400">
                            {cat.score}%
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${barColor}`}
                            style={{ width: `${cat.score}%` }}
                          />
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {cat.feedback}
                        </p>
                      </div>
                    );
                  })}
                </div>

                {atsResult.missingKeywords?.length > 0 && (
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
                    <span className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Missing High-Signal Keywords
                    </span>
                    <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                      {atsResult.missingKeywords.join(' · ')}
                    </p>
                  </div>
                )}

                {atsResult.suggestions?.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                    <span className="block font-semibold text-slate-700 dark:text-slate-300">
                      Actionable Fixes
                    </span>
                    {atsResult.suggestions.map((sug) => (
                      <div
                        key={sug.id}
                        className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-1"
                      >
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {sug.title}
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {sug.issue}
                        </p>
                        <p className="text-[11px] text-indigo-700 dark:text-indigo-300">
                          Suggested: {sug.fixPreview}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === 'enhance' && (
          <div className="space-y-3">
            <p className="text-slate-500 dark:text-slate-400">
              Apply targeted Gemini AI rewrites directly onto your active canvas.
            </p>

            <button
              type="button"
              disabled={loading}
              onClick={() => runEnhance('rewrite_summary')}
              className="w-full text-left p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-indigo-400 transition-colors space-y-0.5"
            >
              <div className="font-semibold text-slate-900 dark:text-slate-100">
                Rewrite Professional Summary
              </div>
              <div className="text-[11px] text-slate-500">
                Tighten into 3 authoritative, value-driven sentences.
              </div>
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={() => runEnhance('quantify_bullets')}
              className="w-full text-left p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-indigo-400 transition-colors space-y-0.5"
            >
              <div className="font-semibold text-slate-900 dark:text-slate-100">
                Quantify Bullets (Google XYZ Format)
              </div>
              <div className="text-[11px] text-slate-500">
                Transform passive duties into measurable impact statements.
              </div>
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={() => runEnhance('fix_grammar')}
              className="w-full text-left p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-indigo-400 transition-colors space-y-0.5"
            >
              <div className="font-semibold text-slate-900 dark:text-slate-100">
                Fix Grammar & Tense Consistency
              </div>
              <div className="text-[11px] text-slate-500">
                Polish punctuation, parallel structure, and active verbs.
              </div>
            </button>

            <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="font-semibold text-slate-900 dark:text-slate-100">Adjust Tone</div>
              <div className="flex gap-2">
                <select
                  value={tone}
                  onChange={(e) => setTone(e.target.value)}
                  className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                >
                  <option value="Executive">Executive</option>
                  <option value="Technical">Technical</option>
                  <option value="Creative">Creative</option>
                  <option value="Academic">Academic</option>
                </select>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => runEnhance('adjust_tone')}
                  className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white font-medium disabled:opacity-50"
                >
                  Apply
                </button>
              </div>
            </div>

            <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="font-semibold text-slate-900 dark:text-slate-100">
                Suggest Missing Industry Skills
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  placeholder="Target role (optional)"
                  className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => runEnhance('suggest_skills')}
                  className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white font-medium disabled:opacity-50"
                >
                  Add
                </button>
              </div>
            </div>

            {loading && (
              <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Applying AI enhancement...</span>
              </div>
            )}
          </div>
        )}

        {activeTab === 'kit' && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                placeholder="Target role"
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
              <input
                type="text"
                value={targetCompany}
                onChange={(e) => setTargetCompany(e.target.value)}
                placeholder="Company (optional)"
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>

            <button
              type="button"
              disabled={loading}
              onClick={runCareerKit}
              className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-medium disabled:opacity-50"
            >
              {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Generate Career Kit</span>
            </button>

            {careerKit && (
              <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
                {[
                  { key: 'headline', title: 'LinkedIn Headline', body: careerKit.linkedinHeadline },
                  { key: 'pitch', title: '30-Second Elevator Pitch', body: careerKit.elevatorPitch },
                  { key: 'about', title: 'LinkedIn About', body: careerKit.linkedinAbout },
                  { key: 'cover', title: 'Tailored Cover Letter', body: careerKit.coverLetter },
                ].map((item) => (
                  <div
                    key={item.key}
                    className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        {item.title}
                      </span>
                      <button
                        type="button"
                        onClick={() => copyText(item.key, item.body)}
                        className="inline-flex items-center gap-1 text-[11px] text-indigo-600 dark:text-indigo-400"
                      >
                        {copiedKey === item.key ? (
                          <Check className="w-3 h-3" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        <span>Copy</span>
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 whitespace-pre-line leading-relaxed">
                      {item.body}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'interview' && (
          <div className="space-y-3">
            <input
              type="text"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              placeholder="Target role (defaults to resume headline)"
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
            />
            <button
              type="button"
              disabled={loading}
              onClick={runInterviewPrep}
              className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-medium disabled:opacity-50"
            >
              {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Simulate Role Interview</span>
            </button>

            {interviewPrep && (
              <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  Prepared for: <strong className="text-slate-800 dark:text-slate-200">{interviewPrep.roleTitle}</strong>
                </div>
                {interviewPrep.questions?.map((q, idx) => (
                  <div
                    key={q.id || idx}
                    className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1.5"
                  >
                    <div className="text-[11px] text-indigo-600 dark:text-indigo-400 font-medium capitalize">
                      {q.category.replace('_', ' ')}
                    </div>
                    <p className="font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                      {idx + 1}. {q.question}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Why asked: {q.whyAsked}
                    </p>
                    <p className="text-[11px] text-emerald-700 dark:text-emerald-400">
                      Coach tip: {q.coachingTip}
                    </p>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 p-2 rounded-lg">
                      Outline: {q.sampleOutline}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'translate' && (
          <div className="space-y-3">
            <p className="text-slate-500 dark:text-slate-400">
              Translate your entire CV into 15+ languages while preserving layout, metrics, and authentic industry terminology.
            </p>
            <div>
              <label className="block text-slate-600 dark:text-slate-400 mb-1">
                Target Language
              </label>
              <select
                value={targetLang}
                onChange={(e) => setTargetLang(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              disabled={loading}
              onClick={runTranslate}
              className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-medium disabled:opacity-50"
            >
              {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Translate Entire Resume</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
