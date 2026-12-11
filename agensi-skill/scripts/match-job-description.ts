#!/usr/bin/env node
import fs from 'node:fs';
import {
  parseCliArgs,
  readValidatedFile,
  resolveSafePath,
  sanitizeResumeContent,
  sanitizeText,
} from './_lib/security.ts';
import { extractKeywords, resumeToPlainText } from './_lib/ats-engine.ts';
import { buildResumeContentSchema, createGeminiClient, hasGeminiKey, MODEL_FLASH } from './_lib/gemini.ts';
import { JDMatchReport, ResumeContent } from './_lib/types.ts';

function splitJdSections(jdText: string): { requiredText: string; preferredText: string } {
  const lines = jdText.split(/\r?\n/);
  const reqLines: string[] = [];
  const prefLines: string[] = [];
  let section: 'general' | 'required' | 'preferred' = 'general';

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (/^(?:#+\s*)?(preferred|nice to have|bonus)/i.test(trimmed)) {
      section = 'preferred';
      continue;
    }
    if (/^(?:#+\s*)?(required|minimum|must have|basic|qualifications|requirements)/i.test(trimmed)) {
      section = 'required';
      continue;
    }
    if (/^#+\s+/.test(trimmed)) {
      section = 'general';
      continue;
    }

    if (section === 'preferred') prefLines.push(trimmed);
    else if (section === 'required') reqLines.push(trimmed);
  }

  return {
    requiredText: reqLines.length > 0 ? reqLines.join(' ') : jdText,
    preferredText: prefLines.join(' '),
  };
}

function resumeHasKeyword(resumeTextLower: string, keyword: string): boolean {
  if (resumeTextLower.includes(keyword)) return true;
  if (keyword.includes('/')) {
    return keyword
      .split('/')
      .filter((part) => part.length >= 2)
      .some((part) => resumeTextLower.includes(part));
  }
  return false;
}

function deterministicJDMatch(content: ResumeContent, jdText: string): JDMatchReport {
  const resumeTextLower = resumeToPlainText(content).toLowerCase();
  const { requiredText, preferredText } = splitJdSections(jdText);

  const requiredSkills = extractKeywords(requiredText, 24);
  const preferredSkills = extractKeywords(preferredText, 12).filter(
    (s) => !requiredSkills.includes(s)
  );

  const matchedSkills = requiredSkills.filter((k) => resumeHasKeyword(resumeTextLower, k));
  const missingKeywords = requiredSkills.filter((k) => !resumeHasKeyword(resumeTextLower, k));
  const skillGaps = [
    ...missingKeywords.slice(0, 8),
    ...preferredSkills.filter((k) => !resumeHasKeyword(resumeTextLower, k)).slice(0, 4),
  ];

  const relevantExperienceHighlights = content.experience
    .flatMap((exp) =>
      exp.bullets
        .filter((b) =>
          matchedSkills.some((sk) => resumeHasKeyword(b.toLowerCase(), sk))
        )
        .map((b) => `${exp.role} @ ${exp.company}: ${b}`)
    )
    .slice(0, 6);

  const matchScore =
    requiredSkills.length > 0
      ? Math.min(100, Math.max(15, Math.round((matchedSkills.length / requiredSkills.length) * 100)))
      : 70;

  const truthfulRecommendations: string[] = [];
  if (missingKeywords.length > 0) {
    truthfulRecommendations.push(
      `Review missing JD terms (${missingKeywords.slice(0, 8).join(', ')}) and add ONLY those you have genuinely used.`
    );
  }
  if (relevantExperienceHighlights.length > 0) {
    truthfulRecommendations.push(
      'Move your strongest JD-aligned experience bullets to the top of each role for faster recruiter scanning.'
    );
  }
  truthfulRecommendations.push(
    'Mirror exact role terminology from the job posting in your headline and professional summary where factually accurate.'
  );

  // Reorder skill groups to surface matched skills first without inventing any skills
  const tailored = structuredClone(content);
  tailored.skills = tailored.skills.map((group) => ({
    ...group,
    items: [...group.items].sort((a, b) => {
      const aMatch = matchedSkills.some((k) => a.toLowerCase().includes(k)) ? 0 : 1;
      const bMatch = matchedSkills.some((k) => b.toLowerCase().includes(k)) ? 0 : 1;
      return aMatch - bMatch;
    }),
  }));

  return {
    mode: 'deterministic-offline',
    matchScore,
    disclaimer:
      'Match score estimates keyword alignment with the target job description. Never add unverified skills or fabricated experience.',
    requiredSkills,
    preferredSkills,
    matchedSkills,
    missingKeywords,
    skillGaps,
    relevantExperienceHighlights,
    truthfulRecommendations,
    tailoredResume: sanitizeResumeContent(tailored),
  };
}

async function main() {
  const { flags } = parseCliArgs(process.argv.slice(2));
  const inputArg = flags.input as string;
  const jdArg = flags.jd as string;

  if (!inputArg || !jdArg) {
    console.error(
      'Usage: npx tsx scripts/match-job-description.ts --input resume.json --jd job-description.md [--out tailored.json] [--offline]'
    );
    process.exit(1);
  }

  const baseDir = (flags['base-dir'] as string) || process.cwd();
  const forceOffline = Boolean(flags.offline);

  const safeInput = resolveSafePath(inputArg, 'input', baseDir);
  const safeJd = resolveSafePath(jdArg, 'input', baseDir);

  const resumeRaw = JSON.parse(readValidatedFile(safeInput).buffer.toString('utf8'));
  const content = sanitizeResumeContent(resumeRaw?.content?.personal ? resumeRaw.content : resumeRaw);
  const jdText = sanitizeText(readValidatedFile(safeJd).buffer.toString('utf8'), 20000);

  if (jdText.length < 20) {
    throw new Error('Job description file is too short to analyze.');
  }

  const baseline = deterministicJDMatch(content, jdText);
  let report: JDMatchReport = baseline;

  if (!forceOffline && hasGeminiKey()) {
    const { ai, Type } = await createGeminiClient();
    const response = await ai.models.generateContent({
      model: MODEL_FLASH,
      contents: `Compare this candidate resume against the target Job Description.
STRICT FACTUALITY RULES:
- Never fabricate employers, degrees, certifications, dates, or fake skills.
- Identify requiredSkills, preferredSkills, matchedSkills, missingKeywords, skillGaps, relevantExperienceHighlights, truthfulRecommendations, and produce a tailoredResume reordering and reframing ONLY verified candidate facts.

Target Job Description:
${jdText}

Candidate Resume JSON:
${JSON.stringify(content)}`,
      config: {
        systemInstruction:
          'You are an ATS matching strategist. Highlight true alignment and honest gaps without inventing experience.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            matchScore: { type: Type.INTEGER },
            requiredSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
            preferredSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
            matchedSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
            missingKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
            skillGaps: { type: Type.ARRAY, items: { type: Type.STRING } },
            relevantExperienceHighlights: { type: Type.ARRAY, items: { type: Type.STRING } },
            truthfulRecommendations: { type: Type.ARRAY, items: { type: Type.STRING } },
            tailoredResume: buildResumeContentSchema(Type),
          },
          required: [
            'matchScore',
            'requiredSkills',
            'matchedSkills',
            'missingKeywords',
            'skillGaps',
            'truthfulRecommendations',
            'tailoredResume',
          ],
        },
      },
    });
    const parsed = JSON.parse(response.text || '{}');
    report = {
      mode: 'gemini-ai',
      matchScore: Math.min(100, Math.max(0, Number(parsed.matchScore) || baseline.matchScore)),
      disclaimer: baseline.disclaimer,
      requiredSkills: parsed.requiredSkills || baseline.requiredSkills,
      preferredSkills: parsed.preferredSkills || baseline.preferredSkills,
      matchedSkills: parsed.matchedSkills || baseline.matchedSkills,
      missingKeywords: parsed.missingKeywords || baseline.missingKeywords,
      skillGaps: parsed.skillGaps || baseline.skillGaps,
      relevantExperienceHighlights:
        parsed.relevantExperienceHighlights || baseline.relevantExperienceHighlights,
      truthfulRecommendations:
        parsed.truthfulRecommendations || baseline.truthfulRecommendations,
      tailoredResume: sanitizeResumeContent(parsed.tailoredResume),
    };
  }

  if (typeof flags.out === 'string') {
    const safeOut = resolveSafePath(flags.out, 'output', baseDir);
    fs.writeFileSync(safeOut, JSON.stringify(report, null, 2) + '\n', 'utf8');
  }

  process.stdout.write(JSON.stringify(report, null, 2) + '\n');
}

main().catch((err) => {
  console.error(JSON.stringify({ error: err instanceof Error ? err.message : String(err) }, null, 2));
  process.exit(1);
});
