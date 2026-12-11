#!/usr/bin/env node
import fs from 'node:fs';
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

function buildDeterministicResumeFromNotes(
  notes: string,
  opts: { level: string; industry: string; role: string }
): ResumeContent {
  const lines = notes
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const email = notes.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0] || '';
  const phone = notes.match(/(\+?\d[\d\s\-().]{7,}\d)/)?.[0] || '';
  const nameLine = lines.find((l) => /^name\s*:/i.test(l));
  const fullName = nameLine
    ? nameLine.replace(/^name\s*:/i, '').trim()
    : 'Candidate Name';

  const skillLine = lines.find((l) => /^skills?\s*:/i.test(l));
  const skills = skillLine
    ? skillLine
        .replace(/^skills?\s*:/i, '')
        .split(/[,|;]/)
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  const eduLines = lines.filter((l) => /^(education|degree|university|college|b\.?s\.?|m\.?s\.?|ph\.?d)/i.test(l));
  const bulletLines = lines
    .filter(
      (l) =>
        !/^(name|email|phone|skills?)\s*:/i.test(l) &&
        !eduLines.includes(l)
    )
    .map((l) => l.replace(/^[•\-*]\s*/, ''));

  const headline =
    opts.role ||
    `${opts.level ? opts.level.charAt(0).toUpperCase() + opts.level.slice(1) + ' ' : ''}${opts.industry || 'Professional'}`.trim();

  return sanitizeResumeContent({
    personal: {
      fullName,
      headline,
      email,
      phone,
      location: '',
      website: '',
      linkedin: '',
      github: '',
      photoUrl: '',
    },
    summary:
      bulletLines.length > 0
        ? `${headline} presenting verified experience across ${skills.slice(0, 5).join(', ') || opts.industry || 'core responsibilities'}.`
        : notes.slice(0, 400),
    experience:
      bulletLines.length > 0
        ? [
            {
              id: 'exp-1',
              role: opts.role || 'Role from Provided Notes',
              company: 'Employer (Specify Company Name)',
              location: '',
              startDate: '',
              endDate: '',
              current: false,
              bullets: bulletLines,
            },
          ]
        : [],
    education: eduLines.map((e, idx) => ({
      id: `edu-${idx + 1}`,
      degree: e.replace(/^education\s*:/i, '').trim(),
      school: '',
      location: '',
      startDate: '',
      endDate: '',
      gpa: '',
      honors: '',
    })),
    projects: [],
    skills:
      skills.length > 0
        ? [{ id: 'sk-1', category: 'Core Skills', items: skills }]
        : [],
    certifications: [],
    languages: [],
  });
}

async function main() {
  const { flags } = parseCliArgs(process.argv.slice(2));
  const baseDir = (flags['base-dir'] as string) || process.cwd();
  const level = sanitizeText((flags.level as string) || 'senior', 40);
  const industry = sanitizeText((flags.industry as string) || '', 80);
  const role = sanitizeText((flags.role as string) || '', 120);
  const templateFlag = flags.template as string | undefined;
  const forceOffline = Boolean(flags.offline);

  let promptText = sanitizeText((flags.prompt as string) || '', 15000);
  if (typeof flags.input === 'string') {
    const safeIn = resolveSafePath(flags.input, 'input', baseDir);
    promptText = sanitizeText(readValidatedFile(safeIn).buffer.toString('utf8'), 15000);
  }

  if (!promptText || promptText.length < 10) {
    console.error(
      'Usage: npx tsx scripts/generate-resume.ts --prompt "Career notes..." [--input notes.txt] [--role "Staff Engineer"] [--level entry|mid|senior|executive] [--industry tech] [--template google-engineering] [--out resume.json] [--offline]'
    );
    process.exit(1);
  }

  const chosenTemplate = templateFlag
    ? getTemplateOrDefault(templateFlag)
    : recommendTemplateForContext({ level, industry: industry || role });

  let content: ResumeContent;
  let mode: 'gemini-ai' | 'deterministic-offline' = 'deterministic-offline';

  if (!forceOffline && hasGeminiKey()) {
    const { ai, Type } = await createGeminiClient();
    const response = await ai.models.generateContent({
      model: MODEL_FLASH,
      contents: `Structure the following candidate notes into a professional, ATS-ready resume JSON.
Target Seniority Level: ${level}
${role ? `Target Role: ${role}` : ''}
${industry ? `Industry: ${industry}` : ''}

STRICT FACTUALITY RULES:
- Preserve factual accuracy completely.
- NEVER invent qualifications, degrees, certifications, employers, dates, or numerical achievements not supported by the user's input.
- If a metric or employer detail is not provided in the notes, phrase the bullet professionally without fabricating numbers or use a clear placeholder bracket like [X%] only when explicitly prompting the user to fill it in.

Candidate Notes:
${promptText}`,
      config: {
        systemInstruction:
          'You are an ethical, accurate resume architect. Structure provided career facts clearly without hallucinating credentials.',
        responseMimeType: 'application/json',
        responseSchema: buildResumeContentSchema(Type),
      },
    });

    content = sanitizeResumeContent(JSON.parse(response.text || '{}'));
    mode = 'gemini-ai';
  } else {
    content = buildDeterministicResumeFromNotes(promptText, { level, industry, role });
  }

  const output = {
    mode,
    templateId: chosenTemplate.id,
    templateName: chosenTemplate.name,
    content,
  };

  if (typeof flags.out === 'string') {
    const safeOut = resolveSafePath(flags.out, 'output', baseDir);
    fs.writeFileSync(safeOut, JSON.stringify(output, null, 2) + '\n', 'utf8');
  }

  process.stdout.write(JSON.stringify(output, null, 2) + '\n');
}

main().catch((err) => {
  console.error(JSON.stringify({ error: err instanceof Error ? err.message : String(err) }, null, 2));
  process.exit(1);
});
