import React, { useState } from 'react';
import { GripVertical, Plus, Trash2, User } from 'lucide-react';
import { ResumeDocument, SectionKey } from '../../types/resume';
import { useResumeStore } from '../../store/useResumeStore';
import { InlineEditableText } from './InlineEditableText';

interface ResumeCanvasProps {
  doc: ResumeDocument;
  interactive?: boolean;
  onOpenPhotoEditor?: () => void;
}

export function ResumeCanvas({
  doc,
  interactive = true,
  onOpenPhotoEditor,
}: ResumeCanvasProps) {
  const {
    updatePersonal,
    updateSummary,
    updateExperience,
    updateEducation,
    updateProject,
    updateSkillGroup,
    updateCertification,
    updateLanguage,
    updateSectionTitle,
    reorderSection,
    addExperience,
    removeExperience,
  } = useResumeStore();

  const [dragInfo, setDragInfo] = useState<{ column: 'main' | 'sidebar'; index: number } | null>(
    null
  );
  const [imgError, setImgError] = useState(false);

  const { content, styles, layout } = doc;
  const isDark = styles.themeMode === 'dark';

  const paperWidth = styles.paperSize === 'Letter' ? 816 : 794;
  const paperMinHeight = styles.paperSize === 'Letter' ? 1056 : 1123;

  const baseTextColor = isDark ? '#E2E8F0' : styles.primaryColor || '#0F172A';
  const mutedTextColor = isDark ? '#94A3B8' : '#475569';
  const paperBg = isDark ? '#0F172A' : '#FFFFFF';
  const sidebarBg = isDark ? '#1E293B' : styles.sidebarBgColor || '#F8FAFC';

  const bulletSymbol =
    styles.bulletStyle === 'dash'
      ? '–'
      : styles.bulletStyle === 'square'
      ? '▪'
      : styles.bulletStyle === 'chevron'
      ? '›'
      : '•';

  const renderSectionHeading = (section: SectionKey) => {
    const title = layout.sectionTitles[section] || section;
    const borderClass =
      styles.dividerStyle === 'double'
        ? 'border-b-2 pb-1'
        : styles.dividerStyle === 'line'
        ? 'border-b pb-1'
        : styles.dividerStyle === 'dotted'
        ? 'border-b border-dotted pb-1'
        : 'pb-0.5';

    return (
      <div
        className={`flex items-center justify-between gap-2 mb-2 ${borderClass}`}
        style={{
          borderColor:
            styles.dividerStyle === 'none' || styles.dividerStyle === 'minimal'
              ? 'transparent'
              : `${styles.accentColor}40`,
        }}
      >
        <InlineEditableText
          value={title}
          onChange={(val) => updateSectionTitle(section, val)}
          interactive={interactive}
          as="h2"
          className="font-bold tracking-wide uppercase"
          style={{
            fontFamily: `"${styles.headingFontFamily}", sans-serif`,
            fontSize: `${styles.fontSize + 1}pt`,
            color: styles.accentColor,
          }}
        />
        {interactive && section === 'experience' && (
          <button
            type="button"
            onClick={addExperience}
            title="Add Experience Entry"
            className="opacity-0 group-hover/sec:opacity-100 transition-opacity p-0.5 rounded hover:bg-indigo-100 text-indigo-600 no-print"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    );
  };

  const renderPhoto = (inDarkBanner = false) => {
    if (!styles.photo.visible) return null;
    const radiusClass =
      styles.photo.shape === 'circle'
        ? 'rounded-full'
        : styles.photo.shape === 'rounded'
        ? 'rounded-xl'
        : 'rounded-none';

    return (
      <div
        onClick={interactive && onOpenPhotoEditor ? onOpenPhotoEditor : undefined}
        title={interactive ? 'Click to edit photo' : undefined}
        className={`shrink-0 overflow-hidden bg-slate-200 dark:bg-slate-700 flex items-center justify-center ${radiusClass} ${
          interactive ? 'cursor-pointer hover:ring-2 hover:ring-indigo-500 transition-all' : ''
        } ${styles.photo.shadow ? 'shadow-md' : ''}`}
        style={{
          width: 78,
          height: 78,
          borderWidth: styles.photo.borderWidth,
          borderStyle: 'solid',
          borderColor: inDarkBanner ? '#FFFFFF' : styles.photo.borderColor,
        }}
      >
        {content.personal.photoUrl && !imgError ? (
          <img
            src={content.personal.photoUrl}
            alt={content.personal.fullName || 'Candidate portrait'}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover"
            style={{
              transform: `scale(${styles.photo.zoom}) translate(${styles.photo.offsetX}%, ${styles.photo.offsetY}%)`,
            }}
          />
        ) : (
          <User className="w-8 h-8 text-slate-400" />
        )}
      </div>
    );
  };

  const renderHeader = () => {
    const isBannerDark = layout.headerStyle === 'banner-dark';
    const isBannerAccent = layout.headerStyle === 'banner-accent';
    const isCentered = layout.headerStyle === 'centered';
    const isBanner = isBannerDark || isBannerAccent;

    const headerBg = isBannerDark
      ? '#0F172A'
      : isBannerAccent
      ? styles.accentColor
      : 'transparent';
    const headerText = isBanner ? '#FFFFFF' : baseTextColor;
    const headerSub = isBanner ? 'rgba(255,255,255,0.85)' : styles.accentColor;
    const contactText = isBanner ? 'rgba(255,255,255,0.82)' : mutedTextColor;

    const contactItems = [
      { key: 'email' as const, val: content.personal.email },
      { key: 'phone' as const, val: content.personal.phone },
      { key: 'location' as const, val: content.personal.location },
      { key: 'website' as const, val: content.personal.website },
      { key: 'linkedin' as const, val: content.personal.linkedin },
      { key: 'github' as const, val: content.personal.github },
    ].filter((c) => c.val || interactive);

    return (
      <header
        className={`${isBanner ? 'px-8 py-6 mb-4' : 'pb-4 mb-4 border-b'} ${
          isCentered ? 'text-center' : ''
        }`}
        style={{
          backgroundColor: headerBg,
          borderColor: isBanner ? 'transparent' : `${styles.accentColor}30`,
        }}
      >
        <div
          className={`flex gap-5 ${
            isCentered ? 'flex-col items-center' : 'items-center justify-between'
          }`}
        >
          <div className="flex-1 min-w-0">
            <InlineEditableText
              value={content.personal.fullName}
              onChange={(fullName) => updatePersonal({ fullName })}
              interactive={interactive}
              as="h1"
              className="font-bold tracking-tight leading-tight"
              style={{
                fontFamily: `"${styles.headingFontFamily}", sans-serif`,
                fontSize: `${styles.fontSize + 11}pt`,
                color: headerText,
              }}
            />
            <div className="mt-1">
              <InlineEditableText
                value={content.personal.headline}
                onChange={(headline) => updatePersonal({ headline })}
                interactive={interactive}
                as="p"
                className="font-medium"
                style={{
                  fontSize: `${styles.fontSize + 1.5}pt`,
                  color: headerSub,
                }}
              />
            </div>

            <div
              className={`mt-2.5 flex flex-wrap gap-x-3 gap-y-1 ${
                isCentered ? 'justify-center' : ''
              }`}
              style={{ fontSize: `${styles.fontSize - 1.5}pt`, color: contactText }}
            >
              {contactItems.map((item, idx) => (
                <React.Fragment key={item.key}>
                  {idx > 0 && item.val && <span aria-hidden="true">·</span>}
                  {item.val ? (
                    <InlineEditableText
                      value={item.val}
                      onChange={(val) => updatePersonal({ [item.key]: val })}
                      interactive={interactive}
                    />
                  ) : null}
                </React.Fragment>
              ))}
            </div>
          </div>

          {!isCentered && renderPhoto(isBanner)}
          {isCentered && styles.photo.visible && <div className="mt-1">{renderPhoto(isBanner)}</div>}
        </div>
      </header>
    );
  };

  const renderSectionContent = (section: SectionKey) => {
    switch (section) {
      case 'summary':
        if (!content.summary && !interactive) return null;
        return (
          <InlineEditableText
            value={content.summary}
            onChange={updateSummary}
            interactive={interactive}
            multiline
            as="p"
            style={{ color: baseTextColor }}
          />
        );

      case 'experience':
        return (
          <div className="space-y-3">
            {content.experience.map((exp) => (
              <div key={exp.id} className="group/item relative">
                {interactive && (
                  <button
                    type="button"
                    onClick={() => removeExperience(exp.id)}
                    title="Remove role"
                    className="opacity-0 group-hover/item:opacity-100 transition-opacity absolute -right-5 top-0.5 text-rose-500 hover:text-rose-600 no-print"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="flex flex-wrap items-baseline gap-1.5">
                    <InlineEditableText
                      value={exp.role}
                      onChange={(role) => updateExperience(exp.id, { role })}
                      interactive={interactive}
                      className="font-semibold"
                      style={{ color: baseTextColor }}
                    />
                    <span style={{ color: mutedTextColor }}>·</span>
                    <InlineEditableText
                      value={exp.company}
                      onChange={(company) => updateExperience(exp.id, { company })}
                      interactive={interactive}
                      className="font-medium"
                      style={{ color: styles.accentColor }}
                    />
                  </div>
                  <div
                    className="tabular-nums shrink-0 flex items-center gap-1"
                    style={{ fontSize: `${styles.fontSize - 1.5}pt`, color: mutedTextColor }}
                  >
                    <InlineEditableText
                      value={exp.startDate}
                      onChange={(startDate) => updateExperience(exp.id, { startDate })}
                      interactive={interactive}
                    />
                    <span>–</span>
                    <InlineEditableText
                      value={exp.current ? 'Present' : exp.endDate}
                      onChange={(endDate) =>
                        updateExperience(exp.id, {
                          endDate,
                          current: endDate.toLowerCase() === 'present',
                        })
                      }
                      interactive={interactive}
                    />
                  </div>
                </div>
                {exp.location && (
                  <div style={{ fontSize: `${styles.fontSize - 1.5}pt`, color: mutedTextColor }}>
                    <InlineEditableText
                      value={exp.location}
                      onChange={(location) => updateExperience(exp.id, { location })}
                      interactive={interactive}
                    />
                  </div>
                )}
                <ul className="mt-1 space-y-1">
                  {exp.bullets.map((bullet, bIdx) => (
                    <li key={bIdx} className="flex items-start gap-2">
                      <span className="shrink-0 mt-[1px]" style={{ color: styles.accentColor }}>
                        {bulletSymbol}
                      </span>
                      <InlineEditableText
                        value={bullet}
                        onChange={(val) => {
                          const nextBullets = [...exp.bullets];
                          nextBullets[bIdx] = val;
                          updateExperience(exp.id, { bullets: nextBullets });
                        }}
                        interactive={interactive}
                        multiline
                        className="flex-1"
                        style={{ color: baseTextColor }}
                      />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        );

      case 'education':
        return (
          <div className="space-y-2.5">
            {content.education.map((edu) => (
              <div key={edu.id}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <InlineEditableText
                    value={edu.degree}
                    onChange={(degree) => updateEducation(edu.id, { degree })}
                    interactive={interactive}
                    className="font-semibold"
                    style={{ color: baseTextColor }}
                  />
                  <span
                    className="tabular-nums"
                    style={{ fontSize: `${styles.fontSize - 1.5}pt`, color: mutedTextColor }}
                  >
                    {edu.startDate} – {edu.endDate}
                  </span>
                </div>
                <div style={{ color: styles.accentColor }} className="font-medium">
                  <InlineEditableText
                    value={edu.school}
                    onChange={(school) => updateEducation(edu.id, { school })}
                    interactive={interactive}
                  />
                </div>
                {(edu.gpa || edu.honors) && (
                  <div style={{ fontSize: `${styles.fontSize - 1.2}pt`, color: mutedTextColor }}>
                    {[edu.gpa ? `GPA: ${edu.gpa}` : '', edu.honors].filter(Boolean).join(' · ')}
                  </div>
                )}
              </div>
            ))}
          </div>
        );

      case 'projects':
        return (
          <div className="space-y-2.5">
            {content.projects.map((proj) => (
              <div key={proj.id}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="flex items-baseline gap-1.5">
                    <InlineEditableText
                      value={proj.name}
                      onChange={(name) => updateProject(proj.id, { name })}
                      interactive={interactive}
                      className="font-semibold"
                      style={{ color: baseTextColor }}
                    />
                    {proj.role && (
                      <>
                        <span style={{ color: mutedTextColor }}>·</span>
                        <InlineEditableText
                          value={proj.role}
                          onChange={(role) => updateProject(proj.id, { role })}
                          interactive={interactive}
                          style={{ color: styles.accentColor }}
                        />
                      </>
                    )}
                  </div>
                  {proj.url && (
                    <span style={{ fontSize: `${styles.fontSize - 1.5}pt`, color: mutedTextColor }}>
                      {proj.url}
                    </span>
                  )}
                </div>
                {proj.description && (
                  <InlineEditableText
                    value={proj.description}
                    onChange={(description) => updateProject(proj.id, { description })}
                    interactive={interactive}
                    multiline
                    as="p"
                    className="mt-0.5"
                    style={{ color: baseTextColor }}
                  />
                )}
                {proj.highlights.length > 0 && (
                  <ul className="mt-1 space-y-0.5">
                    {proj.highlights.map((h, hIdx) => (
                      <li key={hIdx} className="flex items-start gap-2">
                        <span style={{ color: styles.accentColor }}>{bulletSymbol}</span>
                        <InlineEditableText
                          value={h}
                          onChange={(val) => {
                            const next = [...proj.highlights];
                            next[hIdx] = val;
                            updateProject(proj.id, { highlights: next });
                          }}
                          interactive={interactive}
                          className="flex-1"
                        />
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        );

      case 'skills':
        return (
          <div className={styles.skillDisplay === 'grid' ? 'grid grid-cols-2 gap-3' : 'space-y-2'}>
            {content.skills.map((group) => (
              <div key={group.id}>
                <InlineEditableText
                  value={group.category}
                  onChange={(category) => updateSkillGroup(group.id, { category })}
                  interactive={interactive}
                  className="font-semibold block mb-1"
                  style={{ color: baseTextColor, fontSize: `${styles.fontSize - 0.5}pt` }}
                />
                {styles.skillDisplay === 'bars' ? (
                  <div className="space-y-1.5">
                    {group.items.slice(0, 6).map((item, idx) => (
                      <div key={idx}>
                        <div className="flex justify-between text-[0.9em]">
                          <span>{item}</span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-slate-200/80 dark:bg-slate-700 overflow-hidden mt-0.5">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${Math.max(68, 95 - idx * 5)}%`,
                              backgroundColor: styles.accentColor,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : styles.skillDisplay === 'tags' ? (
                  <div className="flex flex-wrap gap-1.5">
                    {group.items.map((item, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 rounded text-[0.88em] font-medium"
                        style={{
                          backgroundColor: isDark ? '#1E293B' : `${styles.accentColor}12`,
                          color: isDark ? '#E2E8F0' : styles.accentColor,
                          border: `1px solid ${styles.accentColor}28`,
                        }}
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                ) : (
                  <InlineEditableText
                    value={group.items.join(', ')}
                    onChange={(val) =>
                      updateSkillGroup(group.id, {
                        items: val
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                    interactive={interactive}
                    style={{ color: mutedTextColor }}
                  />
                )}
              </div>
            ))}
          </div>
        );

      case 'certifications':
        return (
          <div className="space-y-1.5">
            {content.certifications.map((cert) => (
              <div key={cert.id} className="flex items-baseline justify-between gap-2">
                <div>
                  <InlineEditableText
                    value={cert.name}
                    onChange={(name) => updateCertification(cert.id, { name })}
                    interactive={interactive}
                    className="font-medium"
                  />
                  {cert.issuer && (
                    <span style={{ color: mutedTextColor }}> · {cert.issuer}</span>
                  )}
                </div>
                {cert.date && (
                  <span
                    className="tabular-nums shrink-0"
                    style={{ fontSize: `${styles.fontSize - 1.5}pt`, color: mutedTextColor }}
                  >
                    {cert.date}
                  </span>
                )}
              </div>
            ))}
          </div>
        );

      case 'languages':
        return (
          <div className="space-y-1">
            {content.languages.map((lang) => (
              <div key={lang.id} className="flex items-center justify-between gap-2">
                <InlineEditableText
                  value={lang.name}
                  onChange={(name) => updateLanguage(lang.id, { name })}
                  interactive={interactive}
                  className="font-medium"
                />
                <InlineEditableText
                  value={lang.proficiency}
                  onChange={(proficiency) => updateLanguage(lang.id, { proficiency })}
                  interactive={interactive}
                  style={{ color: mutedTextColor, fontSize: `${styles.fontSize - 1}pt` }}
                />
              </div>
            ))}
          </div>
        );
    }
  };

  const renderDraggableColumn = (sections: SectionKey[], column: 'main' | 'sidebar') => {
    const visibleSections = sections.filter((s) => !layout.hiddenSections.includes(s));

    return visibleSections.map((section, idx) => (
      <section
        key={section}
        draggable={interactive}
        onDragStart={() => setDragInfo({ column, index: idx })}
        onDragOver={(e) => {
          if (dragInfo && dragInfo.column === column) e.preventDefault();
        }}
        onDrop={() => {
          if (dragInfo && dragInfo.column === column && dragInfo.index !== idx) {
            reorderSection(column, dragInfo.index, idx);
          }
          setDragInfo(null);
        }}
        className="group/sec relative"
        style={{ marginBottom: `${styles.sectionSpacing}px` }}
      >
        {interactive && (
          <div
            className="opacity-0 group-hover/sec:opacity-100 transition-opacity absolute -left-5 top-0.5 cursor-grab text-slate-400 hover:text-indigo-500 no-print"
            title="Drag to reorder section"
          >
            <GripVertical className="w-3.5 h-3.5" />
          </div>
        )}
        {renderSectionHeading(section)}
        {renderSectionContent(section)}
      </section>
    ));
  };

  const isBannerHeader =
    layout.headerStyle === 'banner-dark' || layout.headerStyle === 'banner-accent';

  const allSingleColumnSections =
    layout.mode === 'single-column'
      ? [
          ...layout.mainSections,
          ...layout.sidebarSections.filter((s) => !layout.mainSections.includes(s)),
        ]
      : layout.mainSections;

  return (
    <div
      className="print-only-canvas mx-auto shadow-xl border border-slate-200 dark:border-slate-800 transition-colors"
      style={{
        width: `${paperWidth}px`,
        minHeight: `${paperMinHeight}px`,
        backgroundColor: paperBg,
        color: baseTextColor,
        fontFamily: `"${styles.fontFamily}", sans-serif`,
        fontSize: `${styles.fontSize}pt`,
        lineHeight: styles.lineHeight,
        letterSpacing: `${styles.letterSpacing}em`,
        padding: isBannerHeader ? 0 : `${styles.pageMargin}px`,
      }}
    >
      {isBannerHeader && renderHeader()}

      <div style={{ padding: isBannerHeader ? `0 ${styles.pageMargin}px ${styles.pageMargin}px` : 0 }}>
        {!isBannerHeader && renderHeader()}

        {layout.mode === 'single-column' ? (
          <div>{renderDraggableColumn(allSingleColumnSections, 'main')}</div>
        ) : (
          <div
            className={`flex gap-6 items-start ${
              layout.mode === 'two-column-right' ? 'flex-row-reverse' : 'flex-row'
            }`}
          >
            <aside
              className="rounded-lg p-4 shrink-0"
              style={{
                width: `${layout.sidebarWidth}%`,
                backgroundColor: sidebarBg,
              }}
            >
              {renderDraggableColumn(layout.sidebarSections, 'sidebar')}
            </aside>
            <main className="flex-1 min-w-0">
              {renderDraggableColumn(layout.mainSections, 'main')}
            </main>
          </div>
        )}
      </div>
    </div>
  );
}
