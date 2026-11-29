import { useEffect, useState } from 'react';
import {
  Undo2,
  Redo2,
  ZoomIn,
  ZoomOut,
  Download,
  Share2,
  History,
  FileUp,
  FileText,
  Target,
  Mic,
  LayoutGrid,
  Sliders,
  ListChecks,
  Check,
  Loader2,
  Printer,
  FileSpreadsheet,
  Code2,
} from 'lucide-react';
import { useResumeStore } from '../../store/useResumeStore';
import { useAuthStore } from '../../store/useAuthStore';
import { ResumeCanvas } from '../canvas/ResumeCanvas';
import { DesignControlsPanel } from './DesignControlsPanel';
import { GuidedWizardPanel } from './GuidedWizardPanel';
import { AIStudioPanel } from '../ai/AIStudioPanel';
import { PhotoEditorModal } from '../canvas/PhotoEditorModal';
import {
  CreationWorkflowsModal,
  WorkflowTab,
} from '../workflows/CreationWorkflowsModal';
import { ShareVersionModal } from './ShareVersionModal';
import {
  exportToDOCX,
  exportToJSON,
  exportToPDF,
  exportToPlainText,
} from '../../lib/exporters';
import { saveResumeToCloud } from '../../lib/firestoreService';
import { useToastStore } from '../ui/Toast';
import { TEMPLATES } from '../../templates';

interface BuilderWorkspaceProps {
  onNavigate: (path: string) => void;
}

export function BuilderWorkspace({ onNavigate }: BuilderWorkspaceProps) {
  const {
    resume,
    history,
    future,
    zoom,
    isSaving,
    hasUnsavedChanges,
    lastSavedAt,
    setTitle,
    setZoom,
    undo,
    redo,
    applyTemplate,
    setSavingState,
    pendingWorkflowTab,
    setPendingWorkflowTab,
  } = useResumeStore();

  useEffect(() => {
    if (pendingWorkflowTab) {
      setWorkflowModal({ open: true, tab: pendingWorkflowTab });
      setPendingWorkflowTab(null);
    }
  }, [pendingWorkflowTab, setPendingWorkflowTab]);

  const { firebaseUser, setAuthModalOpen } = useAuthStore();
  const pushToast = useToastStore((s) => s.push);

  const [leftTab, setLeftTab] = useState<'wizard' | 'design' | 'templates'>('wizard');
  const [mobilePanel, setMobilePanel] = useState<'canvas' | 'editor' | 'ai'>('canvas');
  const [photoModalOpen, setPhotoModalOpen] = useState(false);
  const [workflowModal, setWorkflowModal] = useState<{ open: boolean; tab: WorkflowTab }>({
    open: false,
    tab: 'prompt',
  });
  const [shareModal, setShareModal] = useState<{ open: boolean; tab: 'share' | 'history' }>({
    open: false,
    tab: 'share',
  });
  const [exportMenuOpen, setExportMenuOpen] = useState(false);

  const handleManualSave = async () => {
    if (!firebaseUser) {
      setAuthModalOpen(true);
      pushToast('info', 'Sign in to save your resume to cloud storage.');
      return;
    }
    if (!firebaseUser.emailVerified) {
      pushToast('info', 'Verify your email address first to enable cloud sync.');
      return;
    }
    setSavingState(true);
    try {
      await saveResumeToCloud({ ...resume, ownerId: firebaseUser.uid });
      setSavingState(false, false, new Date().toISOString());
      pushToast('success', 'Saved to cloud.');
    } catch (err) {
      setSavingState(false, true);
      pushToast('error', err instanceof Error ? err.message : 'Save failed.');
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-3.5rem)] overflow-hidden">
      {/* Workspace Action Toolbar */}
      <div className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 lg:px-5 py-2 flex items-center justify-between gap-3 shrink-0 no-print overflow-x-auto">
        {/* Left: Title + Workflow Shortcuts */}
        <div className="flex items-center gap-2 shrink-0">
          <input
            type="text"
            value={resume.title}
            onChange={(e) => setTitle(e.target.value)}
            aria-label="Resume Title"
            className="text-xs font-semibold text-slate-900 dark:text-slate-100 bg-transparent border border-transparent hover:border-slate-200 dark:hover:border-slate-700 focus:border-indigo-500 rounded-md px-2 py-1 w-44 sm:w-56 focus:outline-none truncate"
          />

          <div className="hidden xl:flex items-center gap-1 pl-2 border-l border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setWorkflowModal({ open: true, tab: 'clone' })}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <FileUp className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>Clone CV</span>
            </button>
            <button
              type="button"
              onClick={() => setWorkflowModal({ open: true, tab: 'prompt' })}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <FileText className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>Prompt-to-CV</span>
            </button>
            <button
              type="button"
              onClick={() => setWorkflowModal({ open: true, tab: 'jd' })}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <Target className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>JD Match</span>
            </button>
            <button
              type="button"
              onClick={() => setWorkflowModal({ open: true, tab: 'voice' })}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <Mic className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>Voice-to-CV</span>
            </button>
          </div>
        </div>

        {/* Center/Right: Undo/Redo, Zoom, Save, History, Share, Export */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setWorkflowModal({ open: true, tab: 'prompt' })}
            className="xl:hidden px-2.5 py-1.5 rounded-lg text-xs font-medium bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 whitespace-nowrap"
          >
            AI Create
          </button>

          <button
            type="button"
            disabled={history.length === 0}
            onClick={undo}
            title="Undo"
            className="p-1.5 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={future.length === 0}
            onClick={redo}
            title="Redo"
            className="p-1.5 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30"
          >
            <Redo2 className="w-4 h-4" />
          </button>

          <div className="hidden sm:flex items-center gap-1 px-1.5 border-x border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setZoom(zoom - 0.1)}
              className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
              title="Zoom out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="text-[11px] font-mono tabular-nums w-10 text-center">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom(zoom + 0.1)}
              className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
              title="Zoom in"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleManualSave}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            {isSaving ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-600" />
            ) : (
              <Check className={`w-3.5 h-3.5 ${hasUnsavedChanges ? 'text-amber-500' : 'text-emerald-600'}`} />
            )}
            <span>{isSaving ? 'Saving' : hasUnsavedChanges ? 'Save' : lastSavedAt ? 'Saved' : 'Save Cloud'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShareModal({ open: true, tab: 'history' })}
            title="Version History"
            className="p-1.5 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <History className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setShareModal({ open: true, tab: 'share' })}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Share</span>
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setExportMenuOpen((o) => !o)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export</span>
            </button>

            {exportMenuOpen && (
              <div
                className="fixed right-4 top-24 w-52 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl py-1.5 z-50 text-xs"
                onMouseLeave={() => setExportMenuOpen(false)}
              >
                <button
                  type="button"
                  onClick={() => {
                    setExportMenuOpen(false);
                    setTimeout(() => exportToPDF(), 100);
                  }}
                  className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-slate-50 dark:hover:bg-slate-800 text-left"
                >
                  <Printer className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Print / Save as PDF</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    setExportMenuOpen(false);
                    await exportToDOCX(resume.content, resume.title);
                    pushToast('success', 'DOCX Word file downloaded.');
                  }}
                  className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-slate-50 dark:hover:bg-slate-800 text-left"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Export Word (.docx)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setExportMenuOpen(false);
                    exportToPlainText(resume.content, resume.title);
                    pushToast('success', 'Plain text resume downloaded.');
                  }}
                  className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-slate-50 dark:hover:bg-slate-800 text-left"
                >
                  <FileText className="w-3.5 h-3.5 text-slate-500" />
                  <span>Plain Text (.txt)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setExportMenuOpen(false);
                    exportToJSON(resume);
                    pushToast('success', 'JSON template config downloaded.');
                  }}
                  className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-slate-50 dark:hover:bg-slate-800 text-left"
                >
                  <Code2 className="w-3.5 h-3.5 text-amber-600" />
                  <span>Export JSON Schema</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile / Tablet Pane Switcher */}
      <div className="lg:hidden flex border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 no-print">
        {(
          [
            { id: 'editor', label: 'Edit & Design' },
            { id: 'canvas', label: 'Live Preview' },
            { id: 'ai', label: 'AI & ATS' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setMobilePanel(tab.id)}
            className={`flex-1 py-2 text-xs font-medium border-b-2 ${
              mobilePanel === tab.id
                ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-slate-500'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Main 3-Pane Studio Workspace */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Sidebar: Wizard, Design & Templates */}
        <aside
          className={`${
            mobilePanel === 'editor' ? 'flex' : 'hidden'
          } lg:flex flex-col w-full lg:w-80 xl:w-[340px] border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0 no-print`}
        >
          <div className="p-3 border-b border-slate-200 dark:border-slate-800">
            <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg text-xs">
              <button
                type="button"
                onClick={() => setLeftTab('wizard')}
                className={`flex items-center justify-center gap-1 py-1.5 rounded-md font-medium ${
                  leftTab === 'wizard'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <ListChecks className="w-3.5 h-3.5" />
                <span>Content</span>
              </button>
              <button
                type="button"
                onClick={() => setLeftTab('design')}
                className={`flex items-center justify-center gap-1 py-1.5 rounded-md font-medium ${
                  leftTab === 'design'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>Design</span>
              </button>
              <button
                type="button"
                onClick={() => setLeftTab('templates')}
                className={`flex items-center justify-center gap-1 py-1.5 rounded-md font-medium ${
                  leftTab === 'templates'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Templates</span>
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4">
            {leftTab === 'wizard' && <GuidedWizardPanel />}
            {leftTab === 'design' && (
              <DesignControlsPanel onOpenPhotoEditor={() => setPhotoModalOpen(true)} />
            )}
            {leftTab === 'templates' && (
              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    22 JSON Templates
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate('/templates')}
                    className="text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    Open Full Gallery
                  </button>
                </div>
                <div className="space-y-2">
                  {TEMPLATES.map((tpl) => {
                    const active = resume.templateId === tpl.id;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => {
                          applyTemplate(tpl.id, true);
                          pushToast('success', `Applied "${tpl.name}" template.`);
                        }}
                        className={`w-full text-left p-3 rounded-xl border transition-colors ${
                          active
                            ? 'border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/30'
                            : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-900 dark:text-slate-100">
                            {tpl.name}
                          </span>
                          <span
                            className="w-3.5 h-3.5 rounded-full shrink-0 border border-slate-200"
                            style={{ backgroundColor: tpl.styles.accentColor }}
                          />
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {tpl.subCategory} · {tpl.atsFriendly ? 'ATS Ready' : 'Visual'}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* Center Live Interactive Canvas */}
        <main
          className={`${
            mobilePanel === 'canvas' ? 'flex' : 'hidden'
          } lg:flex flex-1 flex-col items-center overflow-auto bg-slate-100/80 dark:bg-[#080B12] p-4 sm:p-8 print:p-0 print:bg-white print:overflow-visible`}
        >
          <div className="mb-3 text-[11px] text-slate-500 dark:text-slate-400 no-print">
            Double-click any text on the canvas to edit inline · Drag section handles to reorder
          </div>

          <div
            className="origin-top transition-transform print:transform-none"
            style={{ transform: `scale(${zoom})` }}
          >
            <ResumeCanvas
              doc={resume}
              interactive
              onOpenPhotoEditor={() => setPhotoModalOpen(true)}
            />
          </div>
        </main>

        {/* Right Inspector: 2026 AI Studio */}
        <aside
          className={`${
            mobilePanel === 'ai' ? 'flex' : 'hidden'
          } lg:flex flex-col w-full lg:w-80 xl:w-[350px] border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shrink-0 no-print overflow-hidden`}
        >
          <AIStudioPanel />
        </aside>
      </div>

      {/* Modals */}
      <PhotoEditorModal open={photoModalOpen} onClose={() => setPhotoModalOpen(false)} />
      <CreationWorkflowsModal
        open={workflowModal.open}
        initialTab={workflowModal.tab}
        onClose={() => setWorkflowModal((s) => ({ ...s, open: false }))}
      />
      <ShareVersionModal
        open={shareModal.open}
        initialTab={shareModal.tab}
        onClose={() => setShareModal((s) => ({ ...s, open: false }))}
        onNavigatePublic={(slug) => onNavigate(`/r/${slug}`)}
      />
    </div>
  );
}
