import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  TextRun,
} from 'docx';
import { ResumeContent, ResumeDocument } from '../types/resume';

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportToPDF(): void {
  window.print();
}

export async function exportToDOCX(content: ResumeContent, title: string): Promise<void> {
  const contactParts = [
    content.personal.email,
    content.personal.phone,
    content.personal.location,
    content.personal.linkedin,
    content.personal.website,
    content.personal.github,
  ].filter(Boolean);

  const children: Paragraph[] = [
    new Paragraph({
      alignment: AlignmentType.LEFT,
      spacing: { after: 60 },
      children: [
        new TextRun({
          text: content.personal.fullName || 'Resume',
          bold: true,
          size: 36,
          color: '0F172A',
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 80 },
      children: [
        new TextRun({
          text: content.personal.headline || '',
          size: 22,
          color: '4F46E5',
          bold: true,
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 200 },
      border: {
        bottom: { style: BorderStyle.SINGLE, size: 6, color: 'CBD5E1' },
      },
      children: [
        new TextRun({
          text: contactParts.join('  |  '),
          size: 18,
          color: '475569',
        }),
      ],
    }),
  ];

  const addSectionHeader = (label: string) => {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 220, after: 100 },
        border: {
          bottom: { style: BorderStyle.SINGLE, size: 4, color: 'E2E8F0' },
        },
        children: [
          new TextRun({
            text: label.toUpperCase(),
            bold: true,
            size: 20,
            color: '0F172A',
          }),
        ],
      })
    );
  };

  if (content.summary) {
    addSectionHeader('Professional Summary');
    children.push(
      new Paragraph({
        spacing: { after: 120 },
        children: [new TextRun({ text: content.summary, size: 20 })],
      })
    );
  }

  if (content.experience.length > 0) {
    addSectionHeader('Experience');
    for (const exp of content.experience) {
      children.push(
        new Paragraph({
          spacing: { before: 120, after: 40 },
          children: [
            new TextRun({ text: exp.role, bold: true, size: 21 }),
            new TextRun({ text: `  —  ${exp.company}`, size: 21, color: '334155' }),
            new TextRun({
              text: `   (${exp.startDate} – ${exp.current ? 'Present' : exp.endDate})`,
              size: 18,
              color: '64748B',
            }),
          ],
        })
      );
      for (const bullet of exp.bullets) {
        children.push(
          new Paragraph({
            bullet: { level: 0 },
            spacing: { after: 40 },
            children: [new TextRun({ text: bullet, size: 19 })],
          })
        );
      }
    }
  }

  if (content.projects.length > 0) {
    addSectionHeader('Selected Projects');
    for (const proj of content.projects) {
      children.push(
        new Paragraph({
          spacing: { before: 100, after: 40 },
          children: [
            new TextRun({ text: proj.name, bold: true, size: 20 }),
            proj.role ? new TextRun({ text: ` — ${proj.role}`, size: 19, color: '475569' }) : new TextRun(''),
          ],
        })
      );
      if (proj.description) {
        children.push(
          new Paragraph({
            spacing: { after: 40 },
            children: [new TextRun({ text: proj.description, size: 19 })],
          })
        );
      }
      for (const h of proj.highlights) {
        children.push(
          new Paragraph({
            bullet: { level: 0 },
            spacing: { after: 40 },
            children: [new TextRun({ text: h, size: 19 })],
          })
        );
      }
    }
  }

  if (content.education.length > 0) {
    addSectionHeader('Education');
    for (const edu of content.education) {
      children.push(
        new Paragraph({
          spacing: { before: 80, after: 40 },
          children: [
            new TextRun({ text: edu.degree, bold: true, size: 20 }),
            new TextRun({ text: `  —  ${edu.school}`, size: 20 }),
            new TextRun({
              text: `  (${edu.startDate} – ${edu.endDate})`,
              size: 18,
              color: '64748B',
            }),
          ],
        })
      );
      if (edu.honors || edu.gpa) {
        children.push(
          new Paragraph({
            spacing: { after: 60 },
            children: [
              new TextRun({
                text: [edu.gpa ? `GPA: ${edu.gpa}` : '', edu.honors].filter(Boolean).join(' · '),
                size: 18,
                color: '475569',
              }),
            ],
          })
        );
      }
    }
  }

  if (content.skills.length > 0) {
    addSectionHeader('Skills');
    for (const group of content.skills) {
      children.push(
        new Paragraph({
          spacing: { after: 60 },
          children: [
            new TextRun({ text: `${group.category}: `, bold: true, size: 19 }),
            new TextRun({ text: group.items.join(', '), size: 19 }),
          ],
        })
      );
    }
  }

  if (content.certifications.length > 0) {
    addSectionHeader('Certifications');
    for (const cert of content.certifications) {
      children.push(
        new Paragraph({
          spacing: { after: 40 },
          children: [
            new TextRun({ text: cert.name, bold: true, size: 19 }),
            new TextRun({ text: ` — ${cert.issuer} (${cert.date})`, size: 19, color: '475569' }),
          ],
        })
      );
    }
  }

  if (content.languages.length > 0) {
    addSectionHeader('Languages');
    children.push(
      new Paragraph({
        spacing: { after: 60 },
        children: [
          new TextRun({
            text: content.languages.map((l) => `${l.name} (${l.proficiency})`).join('  ·  '),
            size: 19,
          }),
        ],
      })
    );
  }

  const doc = new Document({
    sections: [{ properties: {}, children }],
  });

  const blob = await Packer.toBlob(doc);
  const safeName = (title || content.personal.fullName || 'resume').replace(/[^a-zA-Z0-9_-]+/g, '_');
  triggerDownload(blob, `${safeName}.docx`);
}

export function exportToPlainText(content: ResumeContent, title: string): void {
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
        `${exp.role} | ${exp.company} (${exp.location}) | ${exp.startDate} - ${exp.current ? 'Present' : exp.endDate}`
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
      if (ed.gpa || ed.honors) lines.push(`  ${[ed.gpa, ed.honors].filter(Boolean).join(' | ')}`);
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

  if (content.certifications.length > 0) {
    lines.push('CERTIFICATIONS', '----------------------------------------');
    for (const c of content.certifications) {
      lines.push(`${c.name} — ${c.issuer} (${c.date})`);
    }
    lines.push('');
  }

  if (content.languages.length > 0) {
    lines.push('LANGUAGES', '----------------------------------------');
    lines.push(content.languages.map((l) => `${l.name} (${l.proficiency})`).join(', '));
  }

  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
  const safeName = (title || 'resume').replace(/[^a-zA-Z0-9_-]+/g, '_');
  triggerDownload(blob, `${safeName}.txt`);
}

export function exportToJSON(resume: ResumeDocument): void {
  const blob = new Blob([JSON.stringify(resume, null, 2)], { type: 'application/json' });
  const safeName = (resume.title || 'resume').replace(/[^a-zA-Z0-9_-]+/g, '_');
  triggerDownload(blob, `${safeName}.json`);
}
