#!/usr/bin/env node
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import {
  parseCliArgs,
  readValidatedFile,
  resolveSafePath,
  sanitizeResumeContent,
  sanitizeText,
} from './_lib/security.ts';
import { getTemplateOrDefault, recommendTemplateForContext } from './_lib/templates.ts';
import { buildResumeContentSchema, createGeminiClient, hasGeminiKey, MODEL_FLASH } from './_lib/gemini.ts';
import { ResumeContent } from './_lib/types.ts';

function parsePlainTextResume(rawText: string): ResumeContent {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const emailMatch = rawText.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  const phoneMatch = rawText.match(/(\+?\d[\d\s\-().]{7,}\d)/);
  const linkedinMatch = rawText.match(/linkedin\.com\/in\/[a-zA-Z0-9_-]+/i);
  const githubMatch = rawText.match(/github\.com\/[a-zA-Z0-9_-]+/i);

  const fullName = lines[0] && lines[0].length < 80 ? lines[0] : 'Candidate';
  const headline =
    lines[1] && !lines[1].includes('@') && lines[1].length < 120 ? lines[1] : '';

  const sectionBuckets: Record<string, string[]> = {
    summary: [],
    experience: [],
    education: [],
    projects: [],
    skills: [],
    certifications: [],
    languages: [],
  };

  let activeSection: keyof typeof sectionBuckets = 'summary';
  for (let i = 2; i < lines.length; i++) {
    const line = lines[i];
    if (
      activeSection === 'summary' &&
      sectionBuckets.summary.length === 0 &&
      (/@/.test(line) || /linkedin\.com\/in\//i.test(line) || /\|\s*\+?\d/.test(line))
    ) {
      continue;
    }
    const lower = line.toLowerCase().replace(/[:\-_]+/g, '').trim();
    if (/^(professional\s+)?(summary|profile|about|objective)$/.test(lower)) {
      activeSection = 'summary';
      continue;
    }
    if (/^(work\s+)?(experience|employment|career history)$/.test(lower)) {
      activeSection = 'experience';
      continue;
    }
    if (/^(education|academic background|degrees)$/.test(lower)) {
      activeSection = 'education';
      continue;
    }
    if (/^(selected\s+)?projects$/.test(lower)) {
      activeSection = 'projects';
      continue;
    }
    if (/^(technical\s+|core\s+)?(skills|competencies|technologies)$/.test(lower)) {
      activeSection = 'skills';
      continue;
    }
    if (/^(certifications|licenses|awards)$/.test(lower)) {
      activeSection = 'certifications';
      continue;
    }
    if (/^languages$/.test(lower)) {
      activeSection = 'languages';
      continue;
    }
    sectionBuckets[activeSection].push(line);
  }

  const bullets = sectionBuckets.experience
    .filter((l) => /^[•\-*›▪]/.test(l) || l.length > 25)
    .map((l) => l.replace(/^[•\-*›▪]\s*/, ''));

  const skillItems = sectionBuckets.skills
    .join(', ')
    .split(/[,|•;]/)
    .map((s) => s.trim())
    .filter((s) => s.length > 1 && s.length < 50);

  return sanitizeResumeContent({
    personal: {
      fullName,
      headline,
      email: emailMatch?.[0] || '',
      phone: phoneMatch?.[0] || '',
      location: '',
      website: '',
      linkedin: linkedinMatch?.[0] || '',
      github: githubMatch?.[0] || '',
      photoUrl: '',
    },
    summary: sectionBuckets.summary.join(' '),
    experience:
      sectionBuckets.experience.length > 0
        ? [
            {
              id: 'exp-1',
              role: sectionBuckets.experience[0]?.replace(/^[•\-*]\s*/, '') || 'Experience Entry',
              company: '',
              location: '',
              startDate: '',
              endDate: '',
              current: false,
              bullets,
            },
          ]
        : [],
    education: sectionBuckets.education.map((line, i) => ({
      id: `edu-${i + 1}`,
      degree: line,
      school: '',
      location: '',
      startDate: '',
      endDate: '',
      gpa: '',
      honors: '',
    })),
    projects: [],
    skills:
      skillItems.length > 0
        ? [{ id: 'sk-1', category: 'Extracted Skills', items: skillItems }]
        : [],
    certifications: sectionBuckets.certifications.map((c, i) => ({
      id: `cert-${i + 1}`,
      name: c.replace(/^[•\-*]\s*/, ''),
      issuer: '',
      date: '',
      credentialUrl: '',
    })),
    languages: sectionBuckets.languages.map((l, i) => ({
      id: `lang-${i + 1}`,
      name: l.replace(/^[•\-*]\s*/, ''),
      proficiency: '',
    })),
  });
}

async function extractTextFromDocx(buffer: Buffer): Promise<string> {
  let mammoth: typeof import('mammoth');
  try {
    mammoth = await import('mammoth');
  } catch {
    throw new Error(
      'Missing dependency "mammoth" required for DOCX parsing. Run "npm install" inside the skill directory.'
    );
  }
  const result = await mammoth.extractRawText({ buffer });
  return result.value || '';
}

function tryExtractPdfTextLocally(resolvedPath: string): string {
  try {
    return execFileSync('pdftotext', [resolvedPath, '-'], {
      encoding: 'utf8',
      maxBuffer: 5 * 1024 * 1024,
      stdio: ['ignore', 'pipe', 'ignore'],
    });
  } catch {
    return '';
  }
}

async function main() {
  const { flags, positional } = parseCliArgs(process.argv.slice(2));
  const inputArg = (flags.input as string) || positional[0];
  if (!inputArg) {
    console.error(
      'Usage: npx tsx scripts/analyze-resume.ts --input <resume.json|docx|pdf|txt|png> [--out parsed.json] [--base-dir .] [--offline]'
    );
    process.exit(1);
  }

  const baseDir = (flags['base-dir'] as string) || process.cwd();
  const forceOffline = Boolean(flags.offline);
  const safeInput = resolveSafePath(inputArg, 'input', baseDir);
  const { ext, buffer } = readValidatedFile(safeInput);

  let content: ResumeContent;
  let recommendedTemplateId = 'modern-sidebar';
  let mode: 'gemini-ai' | 'deterministic-offline' = 'deterministic-offline';
  let layoutSummary = 'Structured resume data extracted.';

  if (ext === '.json') {
    const parsed = JSON.parse(buffer.toString('utf8'));
    const rawContent = parsed?.content && parsed?.content?.personal ? parsed.content : parsed;
    content = sanitizeResumeContent(rawContent);
    if (parsed?.templateId) {
      recommendedTemplateId = getTemplateOrDefault(String(parsed.templateId)).id;
    } else {
      recommendedTemplateId = recommendTemplateForContext({
        industry: content.personal.headline,
      }).id;
    }
    layoutSummary = 'Validated structured ResumeContent JSON.';
  } else {
    let rawText = '';
    const isImage = ['.png', '.jpg', '.jpeg', '.webp'].includes(ext);

    if (ext === '.docx') {
      rawText = sanitizeText(await extractTextFromDocx(buffer), 25000);
    } else if (ext === '.txt' || ext === '.md') {
      rawText = sanitizeText(buffer.toString('utf8'), 25000);
    } else if (ext === '.pdf') {
      rawText = sanitizeText(tryExtractPdfTextLocally(safeInput), 25000);
    }

    if (!forceOffline && hasGeminiKey()) {
      const { ai, Type } = await createGeminiClient();
      const parts: any[] = [];
      if ((ext === '.pdf' && !rawText) || isImage) {
        const mimeMap: Record<string, string> = {
          '.pdf': 'application/pdf',
          '.png': 'image/png',
          '.jpg': 'image/jpeg',
          '.jpeg': 'image/jpeg',
          '.webp': 'image/webp',
        };
        parts.push({
          inlineData: {
            mimeType: mimeMap[ext],
            data: buffer.toString('base64'),
          },
        });
      }
      parts.push({
        text: `Extract all factual resume data strictly from this document without inventing employers, degrees, dates, or achievements.
Recommend the best matching templateId from: ['modern-sidebar','creative-atelier','executive-obsidian','executive-ivory','infographic-pulse','designer-portfolio','nordic-studio','tech-gradient-accent','bold-editorial','compact-split','international-cv','harvard-classic','oxford-academic','ats-strict-plain','corporate-classic','minimalist-serif','legal-counsel','medical-clinical','google-engineering','microsoft-pm','stanford-fellow','wall-street-brief'].
${rawText ? `\nResume Text:\n${rawText}` : ''}`,
      });

      const response = await ai.models.generateContent({
        model: MODEL_FLASH,
        contents: { parts },
        config: {
          systemInstruction:
            'You are a precise resume parser. Extract only facts present in the source document.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              content: buildResumeContentSchema(Type),
              detectedTemplateId: { type: Type.STRING },
              detectedLayoutSummary: { type: Type.STRING },
            },
            required: ['content', 'detectedTemplateId', 'detectedLayoutSummary'],
          },
        },
      });
      const parsed = JSON.parse(response.text || '{}');
      content = sanitizeResumeContent(parsed.content);
      recommendedTemplateId = getTemplateOrDefault(parsed.detectedTemplateId).id;
      layoutSummary = String(parsed.detectedLayoutSummary || layoutSummary);
      mode = 'gemini-ai';
    } else {
      if (isImage) {
        throw new Error(
          'Image resume parsing requires GEMINI_API_KEY (or pass a .txt, .md, .docx, or .json file for offline parsing).'
        );
      }
      if (ext === '.pdf' && !rawText) {
        throw new Error(
          'Could not extract text from PDF offline (pdftotext unavailable or scanned PDF). Provide GEMINI_API_KEY for multimodal PDF parsing, or supply a .docx/.txt/.json file.'
        );
      }
      content = parsePlainTextResume(rawText);
      recommendedTemplateId = recommendTemplateForContext({
        industry: content.personal.headline,
      }).id;
    }
  }

  const result = {
    mode,
    recommendedTemplateId,
    layoutSummary,
    content,
  };

  if (typeof flags.out === 'string') {
    const safeOut = resolveSafePath(flags.out, 'output', baseDir);
    fs.writeFileSync(safeOut, JSON.stringify(result, null, 2) + '\n', 'utf8');
  }

  process.stdout.write(JSON.stringify(result, null, 2) + '\n');
}

main().catch((err) => {
  console.error(JSON.stringify({ error: err instanceof Error ? err.message : String(err) }, null, 2));
  process.exit(1);
});
