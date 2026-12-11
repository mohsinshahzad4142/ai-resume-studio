import {
  ATSAnalysisReport,
  ATSDimensionScore,
  ATSSuggestion,
  RawTemplateDefinition,
  ResumeContent,
} from './types.ts';

const STRONG_ACTION_VERBS = new Set([
  'accelerated', 'achieved', 'architected', 'automated', 'built', 'championed',
  'consolidated', 'created', 'cut', 'decreased', 'delivered', 'designed',
  'developed', 'directed', 'drove', 'eliminated', 'engineered', 'established',
  'exceeded', 'executed', 'expanded', 'founded', 'generated', 'grew',
  'implemented', 'improved', 'increased', 'initiated', 'innovated', 'launched',
  'led', 'managed', 'mentored', 'migrated', 'modernized', 'negotiated',
  'optimized', 'orchestrated', 'overhauled', 'pioneered', 'produced',
  'published', 'rebuilt', 'reduced', 'redesigned', 'refactored', 'resolved',
  'revamped', 'scaled', 'secured', 'shipped', 'simplified', 'spearheaded',
  'standardized', 'streamlined', 'strengthened', 'supervised', 'transformed',
]);

const WEAK_PHRASES = [
  'responsible for',
  'helped with',
  'worked on',
  'assisted in',
  'duties included',
  'tasked with',
  'hardworking',
  'team player',
  'go-getter',
  'synergy',
];

const COMMON_MISSPELLINGS: Record<string, string> = {
  teh: 'the',
  recieve: 'receive',
  seperate: 'separate',
  occured: 'occurred',
  acheive: 'achieve',
  managment: 'management',
  experiance: 'experience',
  developement: 'development',
  responsable: 'responsible',
  sucessful: 'successful',
  enviroment: 'environment',
  performace: 'performance',
  colaboration: 'collaboration',
  proficienty: 'proficiency',
};

const SHORT_TECH_TOKENS = new Set([
  'ai', 'ml', 'ui', 'ux', 'qa', 'ci', 'cd', 'go', 'r', 'c', 'c#', 'f#', 'js', 'ts', 'db', 'bi', 'hr', 'pm',
]);

const STOPWORDS = new Set([
  'about', 'above', 'after', 'again', 'against', 'all', 'also', 'and', 'any', 'are',
  'because', 'been', 'before', 'being', 'below', 'between', 'bonus', 'both', 'but', 'can',
  'could', 'department', 'did', 'does', 'doing', 'down', 'during', 'each', 'etc', 'few',
  'for', 'from', 'further', 'had', 'has', 'have', 'having', 'her', 'here', 'hers',
  'herself', 'him', 'himself', 'his', 'how', 'hybrid', 'into', 'its', 'itself', 'job',
  'just', 'location', 'minimum', 'more', 'most', 'must', 'nice', 'not', 'now', 'off',
  'once', 'only', 'other', 'our', 'ours', 'out', 'over', 'own', 'plus', 'preferred',
  'prior', 'qualifications', 'required', 'requirements', 'responsibilities', 'role', 'same',
  'seeking', 'she', 'should', 'some', 'strong', 'such', 'than', 'that', 'the', 'their',
  'theirs', 'them', 'then', 'there', 'these', 'they', 'this', 'those', 'through', 'under',
  'until', 'very', 'was', 'were', 'what', 'when', 'where', 'which', 'while', 'who',
  'whom', 'why', 'will', 'with', 'would', 'you', 'your', 'yours', 'work', 'team',
  'experience', 'years', 'year', 'ability', 'skills', 'using', 'including', 'production',
  'hands-on', 'track', 'record', 'practices', 'layer', 'layers', 'tools', 'tooling',
]);

export function extractKeywords(text: string, maxKeywords = 35): string[] {
  const tokens = text
    .toLowerCase()
    .replace(/[^a-z0-9+#./\-\s]/g, ' ')
    .split(/\s+/)
    .map((t) => t.replace(/^[./#-]+|[./-]+$/g, ''))
    .filter((t) => {
      if (!t || /^\d+$/.test(t) || /^#+$/.test(t)) return false;
      if (t.length <= 2) return SHORT_TECH_TOKENS.has(t);
      return !STOPWORDS.has(t);
    });

  const counts = new Map<string, number>();
  for (const token of tokens) {
    counts.set(token, (counts.get(token) || 0) + 1);
  }

  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)
    .slice(0, maxKeywords)
    .map(([word]) => word);
}

export function resumeToPlainText(content: ResumeContent): string {
  const parts: string[] = [
    content.personal.fullName,
    content.personal.headline,
    content.personal.email,
    content.personal.phone,
    content.personal.location,
    content.summary,
  ];
  for (const exp of content.experience) {
    parts.push(exp.role, exp.company, exp.location, ...exp.bullets);
  }
  for (const ed of content.education) {
    parts.push(ed.degree, ed.school, ed.honors);
  }
  for (const p of content.projects) {
    parts.push(p.name, p.role, p.description, ...p.highlights);
  }
  for (const sk of content.skills) {
    parts.push(sk.category, ...sk.items);
  }
  for (const cert of content.certifications) {
    parts.push(cert.name, cert.issuer);
  }
  for (const lang of content.languages) {
    parts.push(lang.name, lang.proficiency);
  }
  return parts.filter(Boolean).join(' ');
}

function statusOf(score: number): 'strong' | 'moderate' | 'needs_work' {
  if (score >= 80) return 'strong';
  if (score >= 60) return 'moderate';
  return 'needs_work';
}

export function evaluateATS(
  content: ResumeContent,
  options?: {
    jobDescription?: string;
    template?: RawTemplateDefinition;
  }
): ATSAnalysisReport {
  const fullText = resumeToPlainText(content);
  const fullTextLower = fullText.toLowerCase();
  const words = fullText.trim().split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const allBullets = [
    ...content.experience.flatMap((e) => e.bullets),
    ...content.projects.flatMap((p) => p.highlights),
  ].filter(Boolean);

  const suggestions: ATSSuggestion[] = [];

  // 1. Keyword Relevance (18%)
  let keywordScore = 72;
  let matchedKeywords: string[] = [];
  let missingKeywords: string[] = [];

  if (options?.jobDescription && options.jobDescription.trim().length > 20) {
    const jdKeywords = extractKeywords(options.jobDescription, 30);
    const hasTerm = (kw: string) =>
      fullTextLower.includes(kw) ||
      (kw.includes('/') && kw.split('/').filter((p) => p.length >= 2).some((p) => fullTextLower.includes(p)));
    matchedKeywords = jdKeywords.filter(hasTerm);
    missingKeywords = jdKeywords.filter((kw) => !hasTerm(kw));
    const ratio = jdKeywords.length > 0 ? matchedKeywords.length / jdKeywords.length : 0.7;
    keywordScore = Math.round(Math.min(100, Math.max(20, ratio * 115)));
    if (missingKeywords.length > 0) {
      suggestions.push({
        id: 'ats-kw-1',
        section: 'skills',
        priority: 'high',
        title: 'Align missing job description keywords',
        issue: `${missingKeywords.length} JD keywords are absent from the resume.`,
        recommendation: `Incorporate truthful matches from: ${missingKeywords.slice(0, 8).join(', ')}.`,
      });
    }
  } else {
    const skillTerms = content.skills.flatMap((s) => s.items);
    matchedKeywords = skillTerms.slice(0, 15);
    const coveredInExperience = skillTerms.filter((s) =>
      content.experience.some((e) => e.bullets.join(' ').toLowerCase().includes(s.toLowerCase()))
    );
    keywordScore = skillTerms.length === 0
      ? 35
      : Math.min(100, Math.round(55 + (coveredInExperience.length / Math.max(1, skillTerms.length)) * 45));
    if (skillTerms.length < 6) {
      suggestions.push({
        id: 'ats-kw-2',
        section: 'skills',
        priority: 'medium',
        title: 'Expand core domain keywords',
        issue: 'Fewer than 6 explicit skills are listed.',
        recommendation: 'Add specific tools, frameworks, methodologies, and certifications relevant to your target role.',
      });
    }
  }

  // 2. Formatting Compatibility (10%)
  let formattingScore = 92;
  if (options?.template) {
    if (!options.template.atsFriendly) formattingScore -= 20;
    if (options.template.layout.mode !== 'single-column') formattingScore -= 6;
    if (options.template.styles.photo.visible) formattingScore -= 4;
    if (options.template.styles.skillDisplay === 'bars') formattingScore -= 8;
  }
  if (!content.personal.email || !content.personal.phone) formattingScore -= 10;
  formattingScore = Math.max(30, Math.min(100, formattingScore));
  if (formattingScore < 85) {
    suggestions.push({
      id: 'ats-fmt-1',
      section: 'personal',
      priority: 'medium',
      title: 'Use ATS-compatible formatting',
      issue: 'Multi-column layouts, photos, or graphical skill bars can reduce older ATS parser accuracy.',
      recommendation: 'Use single-column templates (e.g. ats-strict-plain, harvard-classic, google-engineering) with comma-separated skills for strict corporate ATS portals.',
    });
  }

  // 3. Resume Structure (10%)
  let structureScore = 0;
  if (content.personal.fullName) structureScore += 15;
  if (content.personal.email && (content.personal.phone || content.personal.location)) structureScore += 15;
  if (content.summary.trim().length > 30) structureScore += 20;
  if (content.experience.length > 0) structureScore += 25;
  if (content.education.length > 0) structureScore += 15;
  if (content.skills.length > 0 && content.skills.some((s) => s.items.length > 0)) structureScore += 10;
  if (structureScore < 85) {
    suggestions.push({
      id: 'ats-str-1',
      section: 'summary',
      priority: 'high',
      title: 'Complete core resume sections',
      issue: 'One or more standard ATS sections (Contact, Summary, Experience, Education, Skills) are incomplete.',
      recommendation: 'Ensure every core section is populated with clear dates and headings.',
    });
  }

  // 4. Readability (8%)
  let readabilityScore = 88;
  if (wordCount < 180) readabilityScore = 55;
  else if (wordCount > 1100) readabilityScore = 70;
  const longBullets = allBullets.filter((b) => b.split(/\s+/).length > 36);
  if (longBullets.length > 0) {
    readabilityScore -= Math.min(25, longBullets.length * 6);
    suggestions.push({
      id: 'ats-read-1',
      section: 'experience',
      priority: 'medium',
      title: 'Tighten overly long bullet points',
      issue: `${longBullets.length} bullet point(s) exceed 35 words, reducing 6-second recruiter scannability.`,
      recommendation: 'Keep bullets concise (14–28 words) focused on one measurable achievement each.',
    });
  }
  readabilityScore = Math.max(30, Math.min(100, readabilityScore));

  // 5. Professional Summary (8%)
  const summaryWords = content.summary.trim().split(/\s+/).filter(Boolean).length;
  let summaryScore = 0;
  if (summaryWords === 0) summaryScore = 20;
  else if (summaryWords < 20) summaryScore = 60;
  else if (summaryWords <= 85) summaryScore = 92;
  else summaryScore = 76;
  if (/\d/.test(content.summary)) summaryScore = Math.min(100, summaryScore + 8);
  if (summaryScore < 80) {
    suggestions.push({
      id: 'ats-sum-1',
      section: 'summary',
      priority: 'medium',
      title: 'Strengthen professional summary',
      issue: summaryWords === 0 ? 'Summary is empty.' : `Summary length (${summaryWords} words) can be sharper.`,
      recommendation: 'Write 2–4 sentences (35–75 words) naming your seniority, core specialties, and 1–2 verified career outcomes.',
    });
  }

  // 6. Skills Relevance (10%)
  const totalSkillCount = content.skills.reduce((acc, g) => acc + g.items.length, 0);
  let skillsScore = Math.min(100, totalSkillCount * 8 + (content.skills.length >= 2 ? 15 : 0));
  if (totalSkillCount === 0) skillsScore = 15;
  if (options?.jobDescription && matchedKeywords.length > 0) {
    skillsScore = Math.round((skillsScore + keywordScore) / 2);
  }

  // 7. Experience Quality (12%)
  let experienceScore = 30;
  if (content.experience.length > 0) {
    const hasDates = content.experience.every((e) => e.startDate && (e.endDate || e.current));
    const avgBullets = allBullets.length / Math.max(1, content.experience.length);
    experienceScore = 55 + (hasDates ? 20 : 0) + Math.min(25, Math.round(avgBullets * 8));
  }

  // 8. Quantified Achievements (10%)
  const quantifiedBullets = allBullets.filter((b) =>
    /(\d+%|\$\d+|\d+x|\d+\+|\b\d{2,}\b|\b\d+\.\d+)/i.test(b)
  );
  const quantRatio = allBullets.length > 0 ? quantifiedBullets.length / allBullets.length : 0;
  const quantifiedScore = Math.min(100, Math.round(25 + quantRatio * 85));
  if (quantifiedScore < 75) {
    suggestions.push({
      id: 'ats-quant-1',
      section: 'experience',
      priority: 'high',
      title: 'Add concrete metrics to experience bullets',
      issue: `Only ${quantifiedBullets.length} of ${allBullets.length} bullets contain measurable metrics.`,
      recommendation: 'Use Google XYZ framing where truthful: "Accomplished [X] as measured by [Y], by doing [Z]" (e.g., latency %, revenue $, team size, SLA).',
    });
  }

  // 9. Action Verbs (7%)
  const strongVerbBullets = allBullets.filter((b) => {
    const firstWord = b.trim().split(/\s+/)[0]?.toLowerCase().replace(/[^a-z]/g, '') || '';
    return STRONG_ACTION_VERBS.has(firstWord);
  });
  const weakPhraseCount = WEAK_PHRASES.filter((p) => fullTextLower.includes(p)).length;
  const verbRatio = allBullets.length > 0 ? strongVerbBullets.length / allBullets.length : 0;
  const actionVerbScore = Math.max(
    25,
    Math.min(100, Math.round(35 + verbRatio * 65 - weakPhraseCount * 10))
  );
  if (actionVerbScore < 80) {
    suggestions.push({
      id: 'ats-verb-1',
      section: 'experience',
      priority: 'medium',
      title: 'Lead bullets with stronger action verbs',
      issue: `${allBullets.length - strongVerbBullets.length} bullet(s) do not open with a high-impact action verb or contain passive phrasing.`,
      recommendation: 'Replace passive openers ("Responsible for", "Helped with") with direct verbs like Architected, Delivered, Reduced, Scaled, or Led.',
    });
  }

  // 10. Grammar and Spelling (7%)
  let grammarIssues = 0;
  for (const bad of Object.keys(COMMON_MISSPELLINGS)) {
    const re = new RegExp(`\\b${bad}\\b`, 'i');
    if (re.test(fullText)) grammarIssues++;
  }
  const doubleSpaces = (fullText.match(/ {2,}/g) || []).length;
  const missingPeriods = allBullets.filter((b) => b.length > 25 && !/[.!?]$/.test(b.trim())).length;
  const grammarScore = Math.max(
    45,
    Math.min(100, 96 - grammarIssues * 12 - Math.min(10, doubleSpaces * 2) - Math.min(12, missingPeriods * 2))
  );
  if (grammarIssues > 0 || missingPeriods > 1) {
    suggestions.push({
      id: 'ats-gram-1',
      section: 'experience',
      priority: 'low',
      title: 'Standardize punctuation and spelling',
      issue: `Detected ${grammarIssues} spelling flag(s) and ${missingPeriods} bullet(s) with inconsistent terminal punctuation.`,
      recommendation: 'Ensure consistent period usage across bullets and run a final spelling check.',
    });
  }

  const dimensions: ATSDimensionScore[] = [
    {
      dimension: 'Keyword Relevance',
      score: keywordScore,
      weight: 0.18,
      status: statusOf(keywordScore),
      feedback: options?.jobDescription
        ? `Matched ${matchedKeywords.length} of ${matchedKeywords.length + missingKeywords.length} extracted JD keywords.`
        : `${matchedKeywords.length} domain keywords identified across skills and experience.`,
    },
    {
      dimension: 'Formatting Compatibility',
      score: formattingScore,
      weight: 0.1,
      status: statusOf(formattingScore),
      feedback:
        formattingScore >= 85
          ? 'Clean structure and contact metadata compatible with standard ATS parsers.'
          : 'Consider single-column layout without photos or graphic bars for strict ATS portals.',
    },
    {
      dimension: 'Resume Structure',
      score: structureScore,
      weight: 0.1,
      status: statusOf(structureScore),
      feedback:
        structureScore >= 85
          ? 'All standard ATS sections (Contact, Summary, Experience, Education, Skills) are present.'
          : 'Some standard resume sections are missing or sparse.',
    },
    {
      dimension: 'Readability',
      score: readabilityScore,
      weight: 0.08,
      status: statusOf(readabilityScore),
      feedback: `${wordCount} total words; ${longBullets.length} overly long bullet(s) detected.`,
    },
    {
      dimension: 'Professional Summary',
      score: summaryScore,
      weight: 0.08,
      status: statusOf(summaryScore),
      feedback: `${summaryWords} words in summary${/\d/.test(content.summary) ? ' with quantified proof' : ''}.`,
    },
    {
      dimension: 'Skills Relevance',
      score: skillsScore,
      weight: 0.1,
      status: statusOf(skillsScore),
      feedback: `${totalSkillCount} skills grouped across ${content.skills.length} categories.`,
    },
    {
      dimension: 'Experience Quality',
      score: experienceScore,
      weight: 0.12,
      status: statusOf(experienceScore),
      feedback: `${content.experience.length} role(s) and ${allBullets.length} impact bullets documented.`,
    },
    {
      dimension: 'Quantified Achievements',
      score: quantifiedScore,
      weight: 0.1,
      status: statusOf(quantifiedScore),
      feedback: `${quantifiedBullets.length} of ${allBullets.length} bullets contain concrete numbers, %, or currency.`,
    },
    {
      dimension: 'Action Verbs',
      score: actionVerbScore,
      weight: 0.07,
      status: statusOf(actionVerbScore),
      feedback: `${strongVerbBullets.length} of ${allBullets.length} bullets open with strong action verbs.`,
    },
    {
      dimension: 'Grammar and Spelling',
      score: grammarScore,
      weight: 0.07,
      status: statusOf(grammarScore),
      feedback:
        grammarIssues === 0
          ? 'No common spelling errors detected.'
          : `${grammarIssues} potential spelling issue(s) flagged.`,
    },
  ];

  const overallScore = Math.round(
    dimensions.reduce((sum, d) => sum + d.score * d.weight, 0)
  );

  return {
    mode: 'deterministic-offline',
    overallScore,
    disclaimer:
      'ATS scores are diagnostic benchmarks estimating parser compatibility and content strength. No score guarantees recruiter selection or employment.',
    dimensions,
    matchedKeywords,
    missingKeywords,
    suggestions,
  };
}
