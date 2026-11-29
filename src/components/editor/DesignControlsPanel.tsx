import {
  ArrowLeftRight,
  ArrowUp,
  ArrowDown,
  Camera,
  Eye,
  EyeOff,
  Moon,
  Sun,
} from 'lucide-react';
import { useResumeStore } from '../../store/useResumeStore';
import {
  HeaderStyle,
  LayoutMode,
  ResumeFontFamily,
  SectionKey,
} from '../../types/resume';

const FONT_OPTIONS: ResumeFontFamily[] = [
  'Plus Jakarta Sans',
  'DM Sans',
  'Manrope',
  'Outfit',
  'Public Sans',
  'Source Serif 4',
  'Lora',
  'Playfair Display',
];

const ACCENT_SWATCHES = [
  '#4F46E5',
  '#2563EB',
  '#0EA5E9',
  '#059669',
  '#0D9488',
  '#B45309',
  '#E11D48',
  '#0F172A',
];

interface DesignControlsPanelProps {
  onOpenPhotoEditor: () => void;
}

export function DesignControlsPanel({ onOpenPhotoEditor }: DesignControlsPanelProps) {
  const {
    resume,
    updateStyles,
    updateLayout,
    toggleSectionVisibility,
    moveSectionToColumn,
    reorderSection,
  } = useResumeStore();

  const { styles, layout } = resume;

  const renderSectionList = (sections: SectionKey[], column: 'main' | 'sidebar') => (
    <div className="space-y-1.5">
      {sections.map((sec, idx) => {
        const isHidden = layout.hiddenSections.includes(sec);
        return (
          <div
            key={sec}
            className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 text-xs"
          >
            <span className={`font-medium truncate ${isHidden ? 'line-through opacity-50' : ''}`}>
              {layout.sectionTitles[sec] || sec}
            </span>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                disabled={idx === 0}
                onClick={() => reorderSection(column, idx, idx - 1)}
                className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-30"
                title="Move up"
              >
                <ArrowUp className="w-3 h-3" />
              </button>
              <button
                type="button"
                disabled={idx === sections.length - 1}
                onClick={() => reorderSection(column, idx, idx + 1)}
                className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-30"
                title="Move down"
              >
                <ArrowDown className="w-3 h-3" />
              </button>
              {layout.mode !== 'single-column' && (
                <button
                  type="button"
                  onClick={() =>
                    moveSectionToColumn(sec, column === 'main' ? 'sidebar' : 'main')
                  }
                  className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700"
                  title={`Move to ${column === 'main' ? 'sidebar' : 'main'}`}
                >
                  <ArrowLeftRight className="w-3 h-3" />
                </button>
              )}
              <button
                type="button"
                onClick={() => toggleSectionVisibility(sec)}
                className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700"
                title={isHidden ? 'Show section' : 'Hide section'}
              >
                {isHidden ? (
                  <EyeOff className="w-3 h-3 text-slate-400" />
                ) : (
                  <Eye className="w-3 h-3 text-indigo-600 dark:text-indigo-400" />
                )}
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="space-y-6 text-xs">
      {/* Layout & Columns */}
      <div className="space-y-2.5">
        <h3 className="font-semibold text-slate-900 dark:text-slate-100">Layout & Header</h3>
        <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
          {(
            [
              { id: 'single-column', label: '1-Col' },
              { id: 'two-column-left', label: 'Left Bar' },
              { id: 'two-column-right', label: 'Right Bar' },
            ] as Array<{ id: LayoutMode; label: string }>
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => updateLayout({ mode: m.id })}
              className={`py-1.5 rounded-md font-medium transition-colors whitespace-nowrap ${
                layout.mode === m.id
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-slate-500 dark:text-slate-400 mb-1">Header Style</label>
            <select
              value={layout.headerStyle}
              onChange={(e) => updateLayout({ headerStyle: e.target.value as HeaderStyle })}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
            >
              <option value="classic">Classic Left</option>
              <option value="centered">Centered</option>
              <option value="split">Split Header</option>
              <option value="banner-dark">Dark Banner</option>
              <option value="banner-accent">Accent Banner</option>
              <option value="editorial">Editorial</option>
            </select>
          </div>
          <div>
            <label className="block text-slate-500 dark:text-slate-400 mb-1">Paper Size</label>
            <select
              value={styles.paperSize}
              onChange={(e) => updateStyles({ paperSize: e.target.value as 'A4' | 'Letter' })}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
            >
              <option value="A4">A4 (International)</option>
              <option value="Letter">US Letter</option>
            </select>
          </div>
        </div>
      </div>

      {/* Sections Order & Visibility */}
      <div className="space-y-2.5 pt-3 border-t border-slate-200 dark:border-slate-800">
        <h3 className="font-semibold text-slate-900 dark:text-slate-100">
          Sections & Reordering
        </h3>
        <div>
          <span className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
            Main Column
          </span>
          {renderSectionList(layout.mainSections, 'main')}
        </div>
        {layout.mode !== 'single-column' && (
          <div>
            <span className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
              Sidebar Column
            </span>
            {renderSectionList(layout.sidebarSections, 'sidebar')}
          </div>
        )}
      </div>

      {/* Typography */}
      <div className="space-y-2.5 pt-3 border-t border-slate-200 dark:border-slate-800">
        <h3 className="font-semibold text-slate-900 dark:text-slate-100">Typography</h3>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-slate-500 dark:text-slate-400 mb-1">Body Font</label>
            <select
              value={styles.fontFamily}
              onChange={(e) => updateStyles({ fontFamily: e.target.value as ResumeFontFamily })}
              className="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
            >
              {FONT_OPTIONS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-slate-500 dark:text-slate-400 mb-1">Heading Font</label>
            <select
              value={styles.headingFontFamily}
              onChange={(e) =>
                updateStyles({ headingFontFamily: e.target.value as ResumeFontFamily })
              }
              className="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
            >
              {FONT_OPTIONS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <div className="flex justify-between text-slate-600 dark:text-slate-400 mb-1">
            <span>Font Size</span>
            <span className="tabular-nums font-mono">{styles.fontSize}pt</span>
          </div>
          <input
            type="range"
            min={9}
            max={12.5}
            step={0.5}
            value={styles.fontSize}
            onChange={(e) => updateStyles({ fontSize: Number(e.target.value) })}
            className="w-full accent-indigo-600"
          />
        </div>

        <div>
          <div className="flex justify-between text-slate-600 dark:text-slate-400 mb-1">
            <span>Line Height</span>
            <span className="tabular-nums font-mono">{styles.lineHeight.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min={1.2}
            max={1.8}
            step={0.04}
            value={styles.lineHeight}
            onChange={(e) => updateStyles({ lineHeight: Number(e.target.value) })}
            className="w-full accent-indigo-600"
          />
        </div>

        <div>
          <div className="flex justify-between text-slate-600 dark:text-slate-400 mb-1">
            <span>Letter Spacing</span>
            <span className="tabular-nums font-mono">{styles.letterSpacing.toFixed(2)}em</span>
          </div>
          <input
            type="range"
            min={-0.02}
            max={0.06}
            step={0.01}
            value={styles.letterSpacing}
            onChange={(e) => updateStyles({ letterSpacing: Number(e.target.value) })}
            className="w-full accent-indigo-600"
          />
        </div>
      </div>

      {/* Spacing */}
      <div className="space-y-2.5 pt-3 border-t border-slate-200 dark:border-slate-800">
        <h3 className="font-semibold text-slate-900 dark:text-slate-100">Margins & Spacing</h3>
        <div>
          <div className="flex justify-between text-slate-600 dark:text-slate-400 mb-1">
            <span>Page Margin</span>
            <span className="tabular-nums font-mono">{styles.pageMargin}px</span>
          </div>
          <input
            type="range"
            min={20}
            max={52}
            step={2}
            value={styles.pageMargin}
            onChange={(e) => updateStyles({ pageMargin: Number(e.target.value) })}
            className="w-full accent-indigo-600"
          />
        </div>

        <div>
          <div className="flex justify-between text-slate-600 dark:text-slate-400 mb-1">
            <span>Section Spacing</span>
            <span className="tabular-nums font-mono">{styles.sectionSpacing}px</span>
          </div>
          <input
            type="range"
            min={8}
            max={28}
            step={2}
            value={styles.sectionSpacing}
            onChange={(e) => updateStyles({ sectionSpacing: Number(e.target.value) })}
            className="w-full accent-indigo-600"
          />
        </div>
      </div>

      {/* Color & Theme */}
      <div className="space-y-3 pt-3 border-t border-slate-200 dark:border-slate-800">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-slate-900 dark:text-slate-100">Colors & Theme</h3>
          <button
            type="button"
            onClick={() =>
              updateStyles({ themeMode: styles.themeMode === 'dark' ? 'light' : 'dark' })
            }
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
          >
            {styles.themeMode === 'dark' ? (
              <>
                <Moon className="w-3 h-3" />
                <span>Dark CV</span>
              </>
            ) : (
              <>
                <Sun className="w-3 h-3" />
                <span>Light CV</span>
              </>
            )}
          </button>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {ACCENT_SWATCHES.map((hex) => (
            <button
              key={hex}
              type="button"
              onClick={() => updateStyles({ accentColor: hex })}
              className={`w-6 h-6 rounded-full border-2 transition-transform ${
                styles.accentColor.toLowerCase() === hex.toLowerCase()
                  ? 'border-slate-900 dark:border-white scale-110'
                  : 'border-transparent'
              }`}
              style={{ backgroundColor: hex }}
              aria-label={`Select accent color ${hex}`}
            />
          ))}
          <input
            type="color"
            value={styles.accentColor}
            onChange={(e) => updateStyles({ accentColor: e.target.value })}
            title="Unlimited accent color picker"
            className="w-7 h-7 rounded cursor-pointer border border-slate-200 dark:border-slate-700"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-slate-500 dark:text-slate-400 mb-1">Skills Display</label>
            <select
              value={styles.skillDisplay}
              onChange={(e) =>
                updateStyles({
                  skillDisplay: e.target.value as 'tags' | 'comma' | 'bars' | 'grid',
                })
              }
              className="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
            >
              <option value="tags">Badges</option>
              <option value="comma">ATS Comma List</option>
              <option value="bars">Proficiency Bars</option>
              <option value="grid">2-Column Grid</option>
            </select>
          </div>
          <div>
            <label className="block text-slate-500 dark:text-slate-400 mb-1">Dividers</label>
            <select
              value={styles.dividerStyle}
              onChange={(e) =>
                updateStyles({
                  dividerStyle: e.target.value as 'line' | 'double' | 'minimal' | 'dotted' | 'none',
                })
              }
              className="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
            >
              <option value="line">Hairline</option>
              <option value="double">Bold Rule</option>
              <option value="dotted">Dotted</option>
              <option value="minimal">Minimal</option>
              <option value="none">None</option>
            </select>
          </div>
        </div>
      </div>

      {/* Photo Studio Shortcut */}
      <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
        <button
          type="button"
          onClick={onOpenPhotoEditor}
          className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 font-medium text-slate-700 dark:text-slate-200 transition-colors"
        >
          <Camera className="w-3.5 h-3.5" />
          <span>Configure Photo & Frame</span>
        </button>
      </div>
    </div>
  );
}
