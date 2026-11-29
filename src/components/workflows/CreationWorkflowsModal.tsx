import React, { useRef, useState } from 'react';
import {
  FileUp,
  FileText,
  Target,
  Mic,
  MicOff,
  X,
  Loader2,
  CheckCircle2,
} from 'lucide-react';
import { useResumeStore } from '../../store/useResumeStore';
import { useAuthStore } from '../../store/useAuthStore';
import { fileToBase64, blobToBase64 } from '../../lib/parsers';
import { logAIUsageAndDeductCredit } from '../../lib/firestoreService';
import { useToastStore } from '../ui/Toast';

export type WorkflowTab = 'clone' | 'prompt' | 'jd' | 'voice';

interface CreationWorkflowsModalProps {
  open: boolean;
  initialTab: WorkflowTab;
  onClose: () => void;
}

export function CreationWorkflowsModal({
  open,
  initialTab,
  onClose,
}: CreationWorkflowsModalProps) {
  const [tab, setTab] = useState<WorkflowTab>(initialTab);
  const [loading, setLoading] = useState(false);

  // Clone & Upgrade state
  const [cloneFile, setCloneFile] = useState<File | null>(null);
  const [rawResumeText, setRawResumeText] = useState('');

  // Prompt-to-CV state
  const [promptInput, setPromptInput] = useState('');
  const [targetRole, setTargetRole] = useState('');
  const [tone, setTone] = useState('Executive & Metric-Driven');

  // JD Match state
  const [jobDesc, setJobDesc] = useState('');
  const [jobUrl, setJobUrl] = useState('');

  // Voice-to-CV state
  const [transcript, setTranscript] = useState('');
  const [recording, setRecording] = useState(false);
  const recognitionRef = useRef<any>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);

  const { resume, setContent, applyTemplate, setTitle } = useResumeStore();
  const { firebaseUser, profile, updateCredits } = useAuthStore();
  const pushToast = useToastStore((s) => s.push);

  // Keep tab synced when opened
  React.useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab]);

  if (!open) return null;

  const trackCredit = async (action: string) => {
    if (firebaseUser && firebaseUser.emailVerified && profile) {
      try {
        const next = await logAIUsageAndDeductCredit(firebaseUser.uid, profile.credits, action, 1);
        updateCredits(next);
      } catch {
        // Non-blocking telemetry
      }
    }
  };

  const handleCloneSubmit = async () => {
    if (!cloneFile && !rawResumeText.trim()) {
      pushToast('error', 'Upload a PDF, DOCX, or image file, or paste your resume text.');
      return;
    }
    setLoading(true);
    try {
      let fileBase64: string | undefined;
      let mimeType: string | undefined;
      if (cloneFile) {
        const encoded = await fileToBase64(cloneFile);
        fileBase64 = encoded.base64;
        mimeType = encoded.mimeType;
      }

      const res = await fetch('/api/ai/parse-resume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileBase64, mimeType, rawText: rawResumeText }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to parse resume.');

      if (data.detectedTemplateId) {
        applyTemplate(data.detectedTemplateId, false);
      }
      setContent(data.content);
      if (data.content?.personal?.fullName) {
        setTitle(`${data.content.personal.fullName} Resume`);
      }
      await trackCredit('clone_upgrade');
      pushToast('success', data.detectedLayoutSummary || 'Resume cloned into live canvas.');
      onClose();
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Clone failed.');
    } finally {
      setLoading(false);
    }
  };

  const handlePromptSubmit = async () => {
    if (promptInput.trim().length < 8) {
      pushToast('error', 'Enter a brief description of your career background.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/ai/generate-from-prompt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: promptInput, targetRole, tone }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Generation failed.');

      if (data.recommendedTemplateId) {
        applyTemplate(data.recommendedTemplateId, false);
      }
      setContent(data.content);
      if (targetRole.trim()) setTitle(`${targetRole.trim()} Resume`);
      await trackCredit('prompt_to_cv');
      pushToast('success', 'Complete metric-driven CV generated.');
      onClose();
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Generation failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleJdMatchSubmit = async () => {
    if (!jobDesc.trim() && !jobUrl.trim()) {
      pushToast('error', 'Paste a Job Description or enter a public job posting URL.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/ai/jd-match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: resume.content,
          jobDescription: jobDesc,
          jobUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'JD matching failed.');

      setContent(data.content);
      await trackCredit('jd_match');
      pushToast('success', `Tailored for ${data.matchScore}% ATS match (${data.addedKeywords?.length || 0} keywords aligned).`);
      onClose();
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'JD matching failed.');
    } finally {
      setLoading(false);
    }
  };

  const startVoiceCapture = async () => {
    setRecordedBlob(null);
    setRecording(true);

    // 1. Web Speech API live transcript if supported
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';
      recognition.onresult = (event: any) => {
        let text = '';
        for (let i = 0; i < event.results.length; i++) {
          text += event.results[i][0].transcript + ' ';
        }
        setTranscript(text.trim());
      };
      recognition.start();
      recognitionRef.current = recognition;
    }

    // 2. Also capture raw audio via MediaRecorder for Gemini native audio fallback
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        setRecordedBlob(blob);
        stream.getTracks().forEach((t) => t.stop());
      };
      recorder.start();
      mediaRecorderRef.current = recorder;
    } catch {
      // Microphone permission may be denied or unavailable; transcript text box still works
    }
  };

  const stopVoiceCapture = () => {
    setRecording(false);
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  };

  const handleVoiceSubmit = async () => {
    if (!transcript.trim() && !recordedBlob) {
      pushToast('error', 'Record your career story or type/dictate notes first.');
      return;
    }
    setLoading(true);
    try {
      let audioBase64: string | undefined;
      let mimeType: string | undefined;
      if (recordedBlob && !transcript.trim()) {
        audioBase64 = await blobToBase64(recordedBlob);
        mimeType = recordedBlob.type || 'audio/webm';
      }

      const res = await fetch('/api/ai/voice-to-cv', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transcript, audioBase64, mimeType }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Voice conversion failed.');

      setContent(data.content);
      await trackCredit('voice_to_cv');
      pushToast('success', 'Spoken history structured into your live resume.');
      onClose();
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Voice-to-CV failed.');
    } finally {
      setLoading(false);
    }
  };

  const tabs: Array<{ id: WorkflowTab; label: string; icon: any }> = [
    { id: 'clone', label: 'Clone & Upgrade', icon: FileUp },
    { id: 'prompt', label: 'Prompt-to-CV', icon: FileText },
    { id: 'jd', label: 'JD Match Mode', icon: Target },
    { id: 'voice', label: 'Voice-to-CV', icon: Mic },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4 no-print">
      <div className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              AI Creation & Import Studio
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Choose a workflow to generate, clone, or tailor your resume into the live canvas.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="px-6 pt-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
            {tabs.map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                    tab === t.id
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-6 space-y-4">
          {tab === 'clone' && (
            <div className="space-y-4">
              <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-6 cursor-pointer hover:border-indigo-500 transition-colors bg-slate-50/50 dark:bg-slate-800/30">
                <FileUp className="w-7 h-7 text-indigo-600 dark:text-indigo-400 mb-2" />
                <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                  {cloneFile ? cloneFile.name : 'Upload PDF, DOCX, or Resume Screenshot (PNG/JPG)'}
                </span>
                <span className="text-xs text-slate-500 mt-1">
                  Gemini multimodal extracts all sections and matches the original layout style
                </span>
                <input
                  type="file"
                  accept=".pdf,.docx,.doc,image/png,image/jpeg,image/webp"
                  onChange={(e) => setCloneFile(e.target.files?.[0] || null)}
                  className="hidden"
                />
              </label>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Or paste existing resume text
                </label>
                <textarea
                  rows={4}
                  value={rawResumeText}
                  onChange={(e) => setRawResumeText(e.target.value)}
                  placeholder="Paste plain resume content here..."
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleCloneSubmit}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg disabled:opacity-50"
                >
                  {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Clone & Convert to Editable Template</span>
                </button>
              </div>
            </div>
          )}

          {tab === 'prompt' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Target Role
                  </label>
                  <input
                    type="text"
                    value={targetRole}
                    onChange={(e) => setTargetRole(e.target.value)}
                    placeholder="e.g. Senior Full-Stack Developer"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Writing Tone
                  </label>
                  <select
                    value={tone}
                    onChange={(e) => setTone(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  >
                    <option>Executive & Metric-Driven</option>
                    <option>Technical & Architecture-Focused</option>
                    <option>Creative & Portfolio-Oriented</option>
                    <option>Academic & Research-Focused</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Career Prompt or Rough Notes
                </label>
                <textarea
                  rows={5}
                  value={promptInput}
                  onChange={(e) => setPromptInput(e.target.value)}
                  placeholder="Example: Senior Full-Stack Developer with 5 years experience in React, TypeScript, Node.js, and Python. Built high-throughput payment APIs, mentored 4 junior devs, BS CS from Georgia Tech..."
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={loading}
                  onClick={handlePromptSubmit}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg disabled:opacity-50"
                >
                  {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Generate Metric-Driven CV</span>
                </button>
              </div>
            </div>
          )}

          {tab === 'jd' && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Target Job Posting URL (Optional)
                </label>
                <input
                  type="url"
                  value={jobUrl}
                  onChange={(e) => setJobUrl(e.target.value)}
                  placeholder="https://boards.greenhouse.io/company/jobs/12345"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Target Job Description
                </label>
                <textarea
                  rows={5}
                  value={jobDesc}
                  onChange={(e) => setJobDesc(e.target.value)}
                  placeholder="Paste the full job description responsibilities and requirements..."
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleJdMatchSubmit}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg disabled:opacity-50"
                >
                  {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Tailor Active CV for 95+ ATS Match</span>
                </button>
              </div>
            </div>
          )}

          {tab === 'voice' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
                <div>
                  <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    Speak your career history naturally
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Describe your past roles, impact numbers, skills, and education aloud.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={recording ? stopVoiceCapture : startVoiceCapture}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium text-white transition-colors ${
                    recording ? 'bg-rose-600 hover:bg-rose-700' : 'bg-indigo-600 hover:bg-indigo-700'
                  }`}
                >
                  {recording ? (
                    <>
                      <MicOff className="w-3.5 h-3.5" />
                      <span>Stop Recording</span>
                    </>
                  ) : (
                    <>
                      <Mic className="w-3.5 h-3.5" />
                      <span>Start Speaking</span>
                    </>
                  )}
                </button>
              </div>

              {recordedBlob && (
                <div className="flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Audio captured ({Math.round(recordedBlob.size / 1024)} KB) ready for Gemini transcription.</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Live Transcript (editable before conversion)
                </label>
                <textarea
                  rows={5}
                  value={transcript}
                  onChange={(e) => setTranscript(e.target.value)}
                  placeholder="Your spoken career summary will appear here in real time..."
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleVoiceSubmit}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg disabled:opacity-50"
                >
                  {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Convert Voice to Structured CV</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
