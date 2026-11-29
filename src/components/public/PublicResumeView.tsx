import { useEffect, useState } from 'react';
import { Loader2, Printer, FileSpreadsheet, ArrowLeft } from 'lucide-react';
import { fetchPublicResumeBySlug } from '../../lib/firestoreService';
import { ResumeDocument } from '../../types/resume';
import { ResumeCanvas } from '../canvas/ResumeCanvas';
import { exportToDOCX, exportToPDF } from '../../lib/exporters';

interface PublicResumeViewProps {
  slug: string;
  onNavigate: (path: string) => void;
}

export function PublicResumeView({ slug, onNavigate }: PublicResumeViewProps) {
  const [docData, setDocData] = useState<ResumeDocument | null>(null);
  const [views, setViews] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    fetchPublicResumeBySlug(slug)
      .then(async (res) => {
        if (!res) {
          setError('This resume link is private or does not exist.');
          return;
        }
        setDocData(res);
        try {
          const r = await fetch('/api/analytics/view', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ slug }),
          });
          if (r.ok) {
            const d = await r.json();
            setViews(d.views || 1);
          }
        } catch {
          // ignore view telemetry failure
        }
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Unable to load shared resume.');
      })
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center text-xs text-slate-500">
        <Loader2 className="w-4 h-4 animate-spin mr-2" />
        <span>Loading shared resume...</span>
      </div>
    );
  }

  if (error || !docData) {
    return (
      <div className="max-w-md mx-auto my-20 p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-center space-y-4">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Resume Unavailable
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">{error}</p>
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="px-4 py-2 text-xs font-medium text-white bg-indigo-600 rounded-lg"
        >
          Open AI Resume Studio
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-[#080B12] py-8 px-4 print:p-0 print:bg-white">
      <div className="max-w-4xl mx-auto mb-6 flex flex-wrap items-center justify-between gap-3 no-print">
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-indigo-600"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>AI Resume Studio</span>
        </button>

        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-500 tabular-nums">Views: {views}</span>
          <button
            type="button"
            onClick={() => exportToDOCX(docData.content, docData.title)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            <span>DOCX</span>
          </button>
          <button
            type="button"
            onClick={() => exportToPDF()}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-lg bg-indigo-600 text-white"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print / PDF</span>
          </button>
        </div>
      </div>

      <ResumeCanvas doc={docData} interactive={false} />
    </div>
  );
}
