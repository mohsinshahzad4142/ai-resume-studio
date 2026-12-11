#!/usr/bin/env node
import fs from 'node:fs';
import {
  parseCliArgs,
  readValidatedFile,
  resolveSafePath,
  sanitizeResumeContent,
  sanitizeText,
} from './_lib/security.ts';
import { getTemplateOrDefault } from './_lib/templates.ts';
import { evaluateATS } from './_lib/ats-engine.ts';
import { createGeminiClient, hasGeminiKey, MODEL_FLASH } from './_lib/gemini.ts';
import { ATSAnalysisReport } from './_lib/types.ts';

async function main() {
  const { flags, positional } = parseCliArgs(process.argv.slice(2));
  const inputArg = (flags.input as string) || positional[0];
  if (!inputArg) {
    console.error(
      'Usage: npx tsx scripts/calculate-ats-score.ts --input <resume.json> [--jd job.md] [--template ats-strict-plain] [--ai] [--out ats-report.json]'
    );
    process.exit(1);
  }

  const baseDir = (flags['base-dir'] as string) || process.cwd();
  const safeInput = resolveSafePath(inputArg, 'input', baseDir);
  const { ext, buffer } = readValidatedFile(safeInput);

  if (ext !== '.json') {
    throw new Error(
      `calculate-ats-score.ts expects structured .json resume input (run analyze-resume.ts first to convert ${ext} to JSON).`
    );
  }

  const parsed = JSON.parse(buffer.toString('utf8'));
  const content = sanitizeResumeContent(parsed?.content?.personal ? parsed.content : parsed);
  const templateId =
    (flags.template as string) ||
    (typeof parsed?.templateId === 'string' ? parsed.templateId : undefined);
  const template = templateId ? getTemplateOrDefault(templateId) : undefined;

  let jobDescription = '';
  if (typeof flags.jd === 'string') {
    const safeJd = resolveSafePath(flags.jd, 'input', baseDir);
    jobDescription = sanitizeText(readValidatedFile(safeJd).buffer.toString('utf8'), 15000);
  }

  const baselineReport = evaluateATS(content, { jobDescription, template });

  let finalReport: ATSAnalysisReport = baselineReport;

  if (Boolean(flags.ai) && !Boolean(flags.offline)) {
    if (!hasGeminiKey()) {
      throw new Error(
        'GEMINI_API_KEY is required when passing --ai. Omit --ai to run deterministic offline ATS scoring.'
      );
    }
    const { ai, Type, ThinkingLevel } = await createGeminiClient();
    const response = await ai.models.generateContent({
      model: MODEL_FLASH,
      contents: `Audit this resume across all 10 ATS dimensions (Keyword Relevance, Formatting Compatibility, Resume Structure, Readability, Professional Summary, Skills Relevance, Experience Quality, Quantified Achievements, Action Verbs, Grammar and Spelling).
Baseline heuristic score is ${baselineReport.overallScore}/100.
Never claim that any score guarantees employment.

Resume JSON:
${JSON.stringify(content)}
${jobDescription ? `\nTarget Job Description:\n${jobDescription}` : ''}`,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            overallScore: { type: Type.INTEGER },
            dimensions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  dimension: { type: Type.STRING },
                  score: { type: Type.INTEGER },
                  weight: { type: Type.NUMBER },
                  status: { type: Type.STRING },
                  feedback: { type: Type.STRING },
                },
                required: ['dimension', 'score', 'status', 'feedback'],
              },
            },
            matchedKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
            missingKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
            suggestions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  section: { type: Type.STRING },
                  priority: { type: Type.STRING },
                  title: { type: Type.STRING },
                  issue: { type: Type.STRING },
                  recommendation: { type: Type.STRING },
                },
                required: ['id', 'section', 'priority', 'title', 'issue', 'recommendation'],
              },
            },
          },
          required: ['overallScore', 'dimensions', 'matchedKeywords', 'missingKeywords', 'suggestions'],
        },
      },
    });
    const aiParsed = JSON.parse(response.text || '{}');
    finalReport = {
      mode: 'gemini-ai',
      overallScore: Math.min(100, Math.max(0, Number(aiParsed.overallScore) || baselineReport.overallScore)),
      disclaimer: baselineReport.disclaimer,
      dimensions: Array.isArray(aiParsed.dimensions) && aiParsed.dimensions.length > 0
        ? aiParsed.dimensions
        : baselineReport.dimensions,
      matchedKeywords: aiParsed.matchedKeywords || baselineReport.matchedKeywords,
      missingKeywords: aiParsed.missingKeywords || baselineReport.missingKeywords,
      suggestions: aiParsed.suggestions || baselineReport.suggestions,
    };
  }

  if (typeof flags.out === 'string') {
    const safeOut = resolveSafePath(flags.out, 'output', baseDir);
    fs.writeFileSync(safeOut, JSON.stringify(finalReport, null, 2) + '\n', 'utf8');
  }

  process.stdout.write(JSON.stringify(finalReport, null, 2) + '\n');
}

main().catch((err) => {
  console.error(JSON.stringify({ error: err instanceof Error ? err.message : String(err) }, null, 2));
  process.exit(1);
});
