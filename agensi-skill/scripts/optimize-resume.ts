#!/usr/bin/env node
import fs from 'node:fs';
import {
  parseCliArgs,
  readValidatedFile,
  resolveSafePath,
  sanitizeResumeContent,
  sanitizeText,
} from './_lib/security.ts';
import { buildResumeContentSchema, createGeminiClient, hasGeminiKey, MODEL_FLASH } from './_lib/gemini.ts';
import { ResumeContent } from './_lib/types.ts';

const VERB_UPGRADES: Array<[RegExp, string]> = [
  [/^responsible for\s+/i, 'Managed '],
  [/^helped with\s+/i, 'Contributed to '],
  [/^worked on\s+/i, 'Developed '],
  [/^assisted in\s+/i, 'Supported '],
  [/^duties included\s+/i, 'Executed '],
  [/^tasked with\s+/i, 'Delivered '],
];

const SPELLING_FIXES: Array<[RegExp, string]> = [
  [/\bteh\b/gi, 'the'],
  [/\brecieve\b/gi, 'receive'],
  [/\bseperate\b/gi, 'separate'],
  [/\boccured\b/gi, 'occurred'],
  [/\bacheive\b/gi, 'achieve'],
  [/\bmanagment\b/gi, 'management'],
  [/\bexperiance\b/gi, 'experience'],
  [/\bdevelopement\b/gi, 'development'],
  [/\benviroment\b/gi, 'environment'],
  [/\bperformace\b/gi, 'performance'],
];

function applyDeterministicOptimization(content: ResumeContent): {
  optimized: ResumeContent;
  changes: string[];
} {
  const next = structuredClone(content);
  const changes: string[] = [];

  const cleanSentence = (s: string): string => {
    let out = s.replace(/ {2,}/g, ' ').trim();
    for (const [re, replacement] of SPELLING_FIXES) {
      if (re.test(out)) {
        out = out.replace(re, replacement);
      }
    }
    return out;
  };

  if (next.summary) {
    const cleaned = cleanSentence(next.summary);
    if (cleaned !== next.summary) {
      next.summary = cleaned;
      changes.push('Corrected whitespace and spelling in professional summary.');
    }
  }

  let upgradedBullets = 0;
  let punctuatedBullets = 0;

  next.experience = next.experience.map((exp) => ({
    ...exp,
    bullets: exp.bullets.map((b) => {
      let updated = cleanSentence(b);
      for (const [re, replacement] of VERB_UPGRADES) {
        if (re.test(updated)) {
          updated = updated.replace(re, replacement);
          upgradedBullets++;
        }
      }
      if (updated.length > 0) {
        updated = updated.charAt(0).toUpperCase() + updated.slice(1);
      }
      if (updated.length > 20 && !/[.!?]$/.test(updated)) {
        updated += '.';
        punctuatedBullets++;
      }
      return updated;
    }),
  }));

  if (upgradedBullets > 0) {
    changes.push(`Upgraded ${upgradedBullets} passive bullet opener(s) to direct action verbs.`);
  }
  if (punctuatedBullets > 0) {
    changes.push(`Standardized terminal punctuation across ${punctuatedBullets} bullet(s).`);
  }

  return { optimized: sanitizeResumeContent(next), changes };
}

async function main() {
  const { flags, positional } = parseCliArgs(process.argv.slice(2));
  const inputArg = (flags.input as string) || positional[0];
  if (!inputArg) {
    console.error(
      'Usage: npx tsx scripts/optimize-resume.ts --input resume.json [--focus all|summary|bullets|grammar|keywords] [--tone Executive|Technical|Creative|Academic] [--out optimized.json] [--offline]'
    );
    process.exit(1);
  }

  const baseDir = (flags['base-dir'] as string) || process.cwd();
  const focus = sanitizeText((flags.focus as string) || 'all', 40);
  const tone = sanitizeText((flags.tone as string) || 'Executive', 40);
  const forceOffline = Boolean(flags.offline);

  const safeInput = resolveSafePath(inputArg, 'input', baseDir);
  const { ext, buffer } = readValidatedFile(safeInput);
  if (ext !== '.json') {
    throw new Error('optimize-resume.ts expects a .json resume file.');
  }

  const parsed = JSON.parse(buffer.toString('utf8'));
  const content = sanitizeResumeContent(parsed?.content?.personal ? parsed.content : parsed);

  let resultPayload: {
    mode: 'gemini-ai' | 'deterministic-offline';
    focus: string;
    changes: string[];
    content: ResumeContent;
  };

  if (!forceOffline && hasGeminiKey()) {
    const { ai, Type, ThinkingLevel } = await createGeminiClient();
    const response = await ai.models.generateContent({
      model: MODEL_FLASH,
      contents: `Optimize this resume focusing on "${focus}" with a "${tone}" tone.
STRICT FACTUAL INTEGRITY:
- Improve clarity, action verbs, grammar, structure, and keyword clarity.
- NEVER invent employers, degrees, certifications, dates, or fake quantified metrics. Only surface or clarify metrics already supported by the candidate's facts.

Resume JSON:
${JSON.stringify(content)}`,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            content: buildResumeContentSchema(Type),
            changes: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ['content', 'changes'],
        },
      },
    });
    const aiParsed = JSON.parse(response.text || '{}');
    resultPayload = {
      mode: 'gemini-ai',
      focus,
      changes: Array.isArray(aiParsed.changes) ? aiParsed.changes : ['Applied AI optimization.'],
      content: sanitizeResumeContent(aiParsed.content),
    };
  } else {
    const { optimized, changes } = applyDeterministicOptimization(content);
    resultPayload = {
      mode: 'deterministic-offline',
      focus,
      changes: changes.length > 0 ? changes : ['Verified clean structure, spelling, and action-verb formatting.'],
      content: optimized,
    };
  }

  const output = parsed?.templateId
    ? { ...parsed, ...resultPayload }
    : resultPayload;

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
