import { useMemo, useState } from 'react';
import { Search, ArrowRight, Check } from 'lucide-react';
import { TEMPLATES } from '../../templates';
import { useResumeStore } from '../../store/useResumeStore';
import { useAuthStore } from '../../store/useAuthStore';
import { TemplateConfig } from '../../types/resume';
import { useToastStore } from '../ui/Toast';

interface TemplateGalleryViewProps {
  onNavigate: (path: string) => void;
}

type FilterMode = 'all' | 'design-heavy' | 'classic-academic' | 'ats';

export function TemplateGalleryView({ onNavigate }: TemplateGalleryViewProps) {
  const [filter, setFilter] = useState<FilterMode>('all');
  const [search, setSearch] = useState('');
  const [preserveContent, setPreserveContent] = useState(true);

  const { resume, applyTemplate, createNewFromTemplate } = useResumeStore();
  const { firebaseUser } = useAuthStore();
  const pushToast = useToastStore((s) => s.push);

  const filtered = useMemo(() => {
    return TEMPLATES.filter((t) => {
      if (filter === 'design-heavy' && t.category !== 'design-heavy') return false;
      if (filter === 'classic-academic' && t.category !== 'classic-academic') return false;
      if (filter === 'ats' && !t.atsFriendly) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          t.name.toLowerCase().includes(q) ||
          t.subCategory.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [filter, search]);

  const handleSelectTemplate = (tpl: TemplateConfig) => {
    if (preserveContent) {
      applyTemplate(tpl.id, true);
      pushToast('success', `Switched layout to "${tpl.name}" keeping your resume data.`);
    } else {
      createNewFromTemplate(tpl.id, firebaseUser?.uid || 'local-guest');
      pushToast('success', `Started fresh resume with "${tpl.name}".`);
    }
    onNavigate('/');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 lg:px-8 py-8 space-y-8">
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div className="space-y-1.5">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            JSON Resume Template Gallery
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {TEMPLATES.length} modular templates across visual editorial and ATS-strict academic formats.
          </p>
        </div>

        <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={preserveContent}
            onChange={(e) => setPreserveContent(e.target.checked)}
            className="rounded accent-indigo-600"
          />
          <span>Keep my current CV text when switching templates</span>
        </label>
      </div>

      {/* Filter & Search Row */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
          {(
            [
              { id: 'all', label: `All (${TEMPLATES.length})` },
              { id: 'design-heavy', label: 'Design-Heavy / Visual' },
              { id: 'classic-academic', label: 'Classic & Academic' },
              { id: 'ats', label: 'ATS-Verified' },
            ] as Array<{ id: FilterMode; label: string }>
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Harvard, Sidebar, Oxford..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          />
        </div>
      </div>

      {/* Templates Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {filtered.map((tpl) => {
          const isCurrent = resume.templateId === tpl.id;
          const isDarkPaper = tpl.styles.themeMode === 'dark';
          const isTwoCol = tpl.layout.mode !== 'single-column';

          return (
            <div
              key={tpl.id}
              className={`group flex flex-col rounded-2xl border bg-white dark:bg-slate-900 overflow-hidden transition-colors ${
                isCurrent
                  ? 'border-indigo-600 ring-1 ring-indigo-600'
                  : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              {/* Miniature Structural Blueprint Preview */}
              <div
                className="h-44 p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-center bg-slate-50 dark:bg-slate-950/60"
              >
                <div
                  className="w-28 h-36 rounded shadow-sm border border-slate-200/80 overflow-hidden flex flex-col p-2 text-[6px]"
                  style={{
                    backgroundColor: isDarkPaper ? '#0F172A' : '#FFFFFF',
                    color: isDarkPaper ? '#E2E8F0' : '#0F172A',
                  }}
                >
                  {/* Mini Header */}
                  <div
                    className="pb-1.5 mb-1.5 border-b"
                    style={{
                      backgroundColor:
                        tpl.layout.headerStyle === 'banner-dark'
                          ? '#0F172A'
                          : tpl.layout.headerStyle === 'banner-accent'
                          ? tpl.styles.accentColor
                          : 'transparent',
                      borderColor: `${tpl.styles.accentColor}40`,
                      padding: tpl.layout.headerStyle.startsWith('banner') ? '4px' : '0 0 4px 0',
                    }}
                  >
                    <div
                      className="h-2 w-16 rounded-xs"
                      style={{
                        backgroundColor: tpl.layout.headerStyle.startsWith('banner')
                          ? '#FFFFFF'
                          : tpl.styles.accentColor,
                      }}
                    />
                    <div className="h-1 w-10 rounded-xs bg-slate-300/80 mt-1" />
                  </div>

                  {/* Mini Columns */}
                  <div
                    className={`flex-1 flex gap-1.5 ${
                      tpl.layout.mode === 'two-column-right' ? 'flex-row-reverse' : ''
                    }`}
                  >
                    {isTwoCol && (
                      <div
                        className="w-1/3 rounded-xs p-1 space-y-1"
                        style={{
                          backgroundColor: isDarkPaper ? '#1E293B' : tpl.styles.sidebarBgColor,
                        }}
                      >
                        <div className="h-1 w-full rounded-xs bg-slate-400/50" />
                        <div className="h-1 w-3/4 rounded-xs bg-slate-400/40" />
                        <div className="h-1 w-full rounded-xs bg-slate-400/40" />
                      </div>
                    )}
                    <div className="flex-1 space-y-1.5">
                      <div
                        className="h-1 w-8 rounded-xs"
                        style={{ backgroundColor: tpl.styles.accentColor }}
                      />
                      <div className="h-1 w-full rounded-xs bg-slate-300/70" />
                      <div className="h-1 w-5/6 rounded-xs bg-slate-300/60" />
                      <div
                        className="h-1 w-8 rounded-xs mt-1.5"
                        style={{ backgroundColor: tpl.styles.accentColor }}
                      />
                      <div className="h-1 w-full rounded-xs bg-slate-300/70" />
                      <div className="h-1 w-4/5 rounded-xs bg-slate-300/60" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Card Body — Zero-Pill Unboxed Metadata */}
              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {tpl.subCategory} · {tpl.atsFriendly ? 'ATS Ready' : 'Visual'}
                    {tpl.isPro ? ' · Pro' : ''}
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-1">
                    {tpl.name}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 line-clamp-2">
                    {tpl.description}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleSelectTemplate(tpl)}
                  className={`w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-medium transition-colors ${
                    isCurrent
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                      : 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-indigo-600 dark:hover:bg-indigo-500 dark:hover:text-white'
                  }`}
                >
                  {isCurrent ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Active Template</span>
                    </>
                  ) : (
                    <>
                      <span>Use Template</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
