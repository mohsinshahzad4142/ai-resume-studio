#!/usr/bin/env node
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import {
  escapeHtml,
  parseCliArgs,
  readValidatedFile,
  resolveSafePath,
  sanitizeResumeContent,
} from './_lib/security.ts';
import { getTemplateOrDefault } from './_lib/templates.ts';
import { RawTemplateDefinition, ResumeContent } from './_lib/types.ts';

function toMarkdown(content: ResumeContent): string {
  const lines: string[] = [
    `# ${content.personal.fullName}`,
    content.personal.headline ? `**${content.personal.headline}**` : '',
    [
      content.personal.email,
      content.personal.phone,
      content.personal.location,
      content.personal.linkedin,
      content.personal.website,
      content.personal.github,
    ]
      .filter(Boolean)
      .join(' · '),
    '',
  ].filter((x) => x !== undefined);

  if (content.summary) {
    lines.push('## Summary', '', content.summary, '');
  }

  if (content.experience.length > 0) {
    lines.push('## Experience', '');
    for (const exp of content.experience) {
      lines.push(
        `### ${exp.role}${exp.company ? ` — ${exp.company}` : ''}`,
        `*${[exp.location, `${exp.startDate} – ${exp.current ? 'Present' : exp.endDate}`]
          .filter(Boolean)
          .join(' · ')}*`,
        ''
      );
      for (const b of exp.bullets) {
        lines.push(`- ${b}`);
      }
      lines.push('');
    }
  }

  if (content.projects.length > 0) {
    lines.push('## Projects', '');
    for (const p of content.projects) {
      lines.push(`### ${p.name}${p.role ? ` — ${p.role}` : ''}`);
      if (p.description) lines.push(p.description);
      for (const h of p.highlights) lines.push(`- ${h}`);
      lines.push('');
    }
  }

  if (content.education.length > 0) {
    lines.push('## Education', '');
    for (const ed of content.education) {
      lines.push(
        `- **${ed.degree}**${ed.school ? `, ${ed.school}` : ''} (${ed.startDate} – ${ed.endDate})${
          ed.gpa || ed.honors ? ` — ${[ed.gpa ? `GPA: ${ed.gpa}` : '', ed.honors].filter(Boolean).join(' · ')}` : ''
        }`
      );
    }
    lines.push('');
  }

  if (content.skills.length > 0) {
    lines.push('## Skills', '');
    for (const s of content.skills) {
      lines.push(`- **${s.category}:** ${s.items.join(', ')}`);
    }
    lines.push('');
  }

  if (content.certifications.length > 0) {
    lines.push('## Certifications', '');
    for (const c of content.certifications) {
      lines.push(`- **${c.name}** — ${c.issuer} (${c.date})`);
    }
    lines.push('');
  }

  if (content.languages.length > 0) {
    lines.push('## Languages', '');
    lines.push(content.languages.map((l) => `- **${l.name}:** ${l.proficiency}`).join('\n'));
    lines.push('');
  }

  return lines.join('\n').trim() + '\n';
}

function toPlainText(content: ResumeContent): string {
  const lines: string[] = [
    content.personal.fullName,
    content.personal.headline,
    [
      content.personal.email,
      content.personal.phone,
      content.personal.location,
      content.personal.linkedin,
      content.personal.website,
      content.personal.github,
    ]
      .filter(Boolean)
      .join(' | '),
    '',
  ];

  if (content.summary) {
    lines.push('SUMMARY', '----------------------------------------', content.summary, '');
  }

  if (content.experience.length > 0) {
    lines.push('EXPERIENCE', '----------------------------------------');
    for (const exp of content.experience) {
      lines.push(
        `${exp.role}${exp.company ? ` | ${exp.company}` : ''} (${exp.startDate} - ${
          exp.current ? 'Present' : exp.endDate
        })`
      );
      for (const b of exp.bullets) lines.push(`  • ${b}`);
      lines.push('');
    }
  }

  if (content.projects.length > 0) {
    lines.push('PROJECTS', '----------------------------------------');
    for (const p of content.projects) {
      lines.push(`${p.name}${p.role ? ` (${p.role})` : ''}`);
      if (p.description) lines.push(`  ${p.description}`);
      for (const h of p.highlights) lines.push(`  • ${h}`);
      lines.push('');
    }
  }

  if (content.education.length > 0) {
    lines.push('EDUCATION', '----------------------------------------');
    for (const ed of content.education) {
      lines.push(`${ed.degree} — ${ed.school} (${ed.startDate} - ${ed.endDate})`);
    }
    lines.push('');
  }

  if (content.skills.length > 0) {
    lines.push('SKILLS', '----------------------------------------');
    for (const s of content.skills) {
      lines.push(`${s.category}: ${s.items.join(', ')}`);
    }
    lines.push('');
  }

  return lines.join('\n').trim() + '\n';
}

function toPrintReadyHtml(content: ResumeContent, tpl: RawTemplateDefinition): string {
  const { styles, layout } = tpl;
  const isDark = styles.themeMode === 'dark';
  const bg = isDark ? '#0F172A' : '#FFFFFF';
  const fg = isDark ? '#E2E8F0' : styles.primaryColor;
  const contact = [
    content.personal.email,
    content.personal.phone,
    content.personal.location,
    content.personal.linkedin,
    content.personal.website,
    content.personal.github,
  ]
    .filter(Boolean)
    .map(escapeHtml)
    .join(' · ');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(content.personal.fullName)} — Resume</title>
  <style>
    @page { size: ${styles.paperSize}; margin: 14mm; }
    body {
      font-family: "${escapeHtml(styles.fontFamily)}", -apple-system, BlinkMacSystemFont, sans-serif;
      font-size: ${styles.fontSize}pt;
      line-height: ${styles.lineHeight};
      color: ${fg};
      background: ${bg};
      max-width: 800px;
      margin: 0 auto;
      padding: ${styles.pageMargin}px;
    }
    h1 { font-size: ${styles.fontSize + 10}pt; margin: 0; }
    h2 {
      font-size: ${styles.fontSize + 1}pt;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: ${styles.accentColor};
      border-bottom: 1px solid ${styles.accentColor}40;
      padding-bottom: 3px;
      margin-top: ${styles.sectionSpacing}px;
      margin-bottom: 6px;
    }
    .headline { color: ${styles.accentColor}; font-weight: 600; margin-top: 2px; }
    .meta { color: #64748B; font-size: ${styles.fontSize - 1}pt; margin-top: 6px; }
    .role-row { display: flex; justify-content: space-between; font-weight: 600; margin-top: 8px; }
    ul { margin: 4px 0 8px 18px; padding: 0; }
    li { margin-bottom: 3px; }
  </style>
</head>
<body>
  <header>
    <h1>${escapeHtml(content.personal.fullName)}</h1>
    <div class="headline">${escapeHtml(content.personal.headline)}</div>
    <div class="meta">${contact}</div>
  </header>
  ${content.summary ? `<section><h2>${escapeHtml(layout.sectionTitles.summary || 'Summary')}</h2><p>${escapeHtml(content.summary)}</p></section>` : ''}
  ${content.experience.length ? `<section><h2>${escapeHtml(layout.sectionTitles.experience || 'Experience')}</h2>${content.experience.map((e) => `
    <div class="role-row"><span>${escapeHtml(e.role)} · ${escapeHtml(e.company)}</span><span>${escapeHtml(e.startDate)} – ${escapeHtml(e.current ? 'Present' : e.endDate)}</span></div>
    <ul>${e.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}</ul>
  `).join('')}</section>` : ''}
  ${content.projects.length ? `<section><h2>${escapeHtml(layout.sectionTitles.projects || 'Projects')}</h2>${content.projects.map((p) => `
    <div><strong>${escapeHtml(p.name)}</strong>${p.role ? ` · ${escapeHtml(p.role)}` : ''}<p>${escapeHtml(p.description)}</p></div>
  `).join('')}</section>` : ''}
  ${content.education.length ? `<section><h2>${escapeHtml(layout.sectionTitles.education || 'Education')}</h2>${content.education.map((ed) => `
    <div class="role-row"><span>${escapeHtml(ed.degree)} — ${escapeHtml(ed.school)}</span><span>${escapeHtml(ed.startDate)} – ${escapeHtml(ed.endDate)}</span></div>
  `).join('')}</section>` : ''}
  ${content.skills.length ? `<section><h2>${escapeHtml(layout.sectionTitles.skills || 'Skills')}</h2>${content.skills.map((s) => `
    <p><strong>${escapeHtml(s.category)}:</strong> ${s.items.map(escapeHtml).join(', ')}</p>
  `).join('')}</section>` : ''}
</body>
</html>`;
}

async function toDocxBuffer(content: ResumeContent): Promise<Buffer> {
  let docxMod: typeof import('docx');
  try {
    docxMod = await import('docx');
  } catch {
    throw new Error(
      'Missing dependency "docx" required for Word export. Run "npm install" inside the skill directory.'
    );
  }
  const { AlignmentType, BorderStyle, Document, HeadingLevel, Packer, Paragraph, TextRun } = docxMod;

  const contactParts = [
    content.personal.email,
    content.personal.phone,
    content.personal.location,
    content.personal.linkedin,
    content.personal.website,
    content.personal.github,
  ].filter(Boolean);

  const children: InstanceType<typeof Paragraph>[] = [
    new Paragraph({
      alignment: AlignmentType.LEFT,
      spacing: { after: 60 },
      children: [new TextRun({ text: content.personal.fullName || 'Resume', bold: true, size: 36, color: '0F172A' })],
    }),
    new Paragraph({
      spacing: { after: 80 },
      children: [new TextRun({ text: content.personal.headline || '', size: 22, color: '4F46E5', bold: true })],
    }),
    new Paragraph({
      spacing: { after: 200 },
      border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: 'CBD5E1' } },
      children: [new TextRun({ text: contactParts.join('  |  '), size: 18, color: '475569' })],
    }),
  ];

  const addHeader = (label: string) => {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 220, after: 100 },
        border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: 'E2E8F0' } },
        children: [new TextRun({ text: label.toUpperCase(), bold: true, size: 20, color: '0F172A' })],
      })
    );
  };

  if (content.summary) {
    addHeader('Professional Summary');
    children.push(new Paragraph({ spacing: { after: 120 }, children: [new TextRun({ text: content.summary, size: 20 })] }));
  }

  if (content.experience.length > 0) {
    addHeader('Experience');
    for (const exp of content.experience) {
      children.push(
        new Paragraph({
          spacing: { before: 120, after: 40 },
          children: [
            new TextRun({ text: exp.role, bold: true, size: 21 }),
            new TextRun({ text: exp.company ? `  —  ${exp.company}` : '', size: 21, color: '334155' }),
            new TextRun({
              text: `   (${exp.startDate} – ${exp.current ? 'Present' : exp.endDate})`,
              size: 18,
              color: '64748B',
            }),
          ],
        })
      );
      for (const b of exp.bullets) {
        children.push(
          new Paragraph({ bullet: { level: 0 }, spacing: { after: 40 }, children: [new TextRun({ text: b, size: 19 })] })
        );
      }
    }
  }

  if (content.education.length > 0) {
    addHeader('Education');
    for (const edu of content.education) {
      children.push(
        new Paragraph({
          spacing: { before: 80, after: 40 },
          children: [
            new TextRun({ text: edu.degree, bold: true, size: 20 }),
            new TextRun({ text: edu.school ? `  —  ${edu.school}` : '', size: 20 }),
            new TextRun({ text: `  (${edu.startDate} – ${edu.endDate})`, size: 18, color: '64748B' }),
          ],
        })
      );
    }
  }

  if (content.skills.length > 0) {
    addHeader('Skills');
    for (const g of content.skills) {
      children.push(
        new Paragraph({
          spacing: { after: 60 },
          children: [
            new TextRun({ text: `${g.category}: `, bold: true, size: 19 }),
            new TextRun({ text: g.items.join(', '), size: 19 }),
          ],
        })
      );
    }
  }

  const doc = new Document({ sections: [{ properties: {}, children }] });
  return Packer.toBuffer(doc);
}

function findChromiumBinary(): string | null {
  for (const bin of ['chromium', 'chromium-browser', 'google-chrome']) {
    try {
      const resolved = execFileSync('which', [bin], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
      if (resolved) return resolved;
    } catch {
      // continue
    }
  }
  return null;
}

async function main() {
  const { flags } = parseCliArgs(process.argv.slice(2));
  const inputArg = flags.input as string;
  const format = ((flags.format as string) || 'md').toLowerCase();
  const outArg = flags.out as string;

  if (!inputArg || !outArg) {
    console.error(
      'Usage: npx tsx scripts/export-resume.ts --input resume.json --format md|txt|json|docx|html|pdf --out output.ext [--template modern-sidebar]'
    );
    process.exit(1);
  }

  const baseDir = (flags['base-dir'] as string) || process.cwd();
  const safeInput = resolveSafePath(inputArg, 'input', baseDir);
  const safeOut = resolveSafePath(outArg, 'output', baseDir);

  const parsed = JSON.parse(readValidatedFile(safeInput).buffer.toString('utf8'));
  const content = sanitizeResumeContent(parsed?.content?.personal ? parsed.content : parsed);
  const templateId = (flags.template as string) || parsed?.templateId;
  const template = getTemplateOrDefault(templateId);

  if (format === 'json') {
    fs.writeFileSync(safeOut, JSON.stringify({ templateId: template.id, content }, null, 2) + '\n', 'utf8');
  } else if (format === 'md' || format === 'markdown') {
    fs.writeFileSync(safeOut, toMarkdown(content), 'utf8');
  } else if (format === 'txt') {
    fs.writeFileSync(safeOut, toPlainText(content), 'utf8');
  } else if (format === 'html') {
    fs.writeFileSync(safeOut, toPrintReadyHtml(content, template), 'utf8');
  } else if (format === 'docx') {
    const buf = await toDocxBuffer(content);
    fs.writeFileSync(safeOut, buf);
  } else if (format === 'pdf') {
    const chrome = findChromiumBinary();
    if (!chrome) {
      throw new Error(
        'Headless Chromium/Chrome binary not found on this host for CLI PDF rendering. Export as --format html and print to PDF in any browser, or use the AI Resume Studio web app Print / Save as PDF exporter.'
      );
    }
    const htmlTempPath = safeOut.replace(/\.pdf$/i, '.print-temp.html');
    fs.writeFileSync(htmlTempPath, toPrintReadyHtml(content, template), 'utf8');
    try {
      execFileSync(chrome, [
        '--headless',
        '--disable-gpu',
        '--no-sandbox',
        `--print-to-pdf=${safeOut}`,
        `file://${htmlTempPath}`,
      ]);
    } finally {
      if (fs.existsSync(htmlTempPath)) fs.unlinkSync(htmlTempPath);
    }
  } else {
    throw new Error(`Unsupported export format "${format}". Supported: json, md, txt, html, docx, pdf.`);
  }

  process.stdout.write(
    JSON.stringify({ ok: true, format, templateId: template.id, outputPath: safeOut }, null, 2) + '\n'
  );
}

main().catch((err) => {
  console.error(JSON.stringify({ error: err instanceof Error ? err.message : String(err) }, null, 2));
  process.exit(1);
});
