import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import net from 'net';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';
import mammoth from 'mammoth';
import Stripe from 'stripe';

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const MODEL_FLASH = 'gemini-4-hydrogen';

app.use(express.json({ limit: '25mb' }));

// --- Security & SSRF Helper ---
function isPrivateOrBlockedHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (
    lower === 'localhost' ||
    lower === '127.0.0.1' ||
    lower === '::1' ||
    lower === '0.0.0.0' ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal')
  ) {
    return true;
  }
  if (net.isIPv4(lower)) {
    const parts = lower.split('.').map(Number);
    if (parts[0] === 10) return true;
    if (parts[0] === 127) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
  }
  return false;
}

async function safeFetchJobUrl(rawUrl: string): Promise<string> {
  const parsed = new URL(rawUrl);
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only http and https job URLs are allowed.');
  }
  if (isPrivateOrBlockedHost(parsed.hostname)) {
    throw new Error('Blocked internal or private network host.');
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const resp = await fetch(parsed.toString(), {
      signal: controller.signal,
      headers: { 'User-Agent': 'AI-Resume-Studio-Fetcher/1.0' },
    });
    if (!resp.ok) {
      throw new Error(`Failed to fetch job posting (${resp.status}).`);
    }
    const html = await resp.text();
    const stripped = html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    return stripped.slice(0, 14000);
  } finally {
    clearTimeout(timeout);
  }
}

// --- Gemini Client Helper ---
function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please add your API key in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function handleGeminiError(res: Response, err: unknown) {
  console.error('Gemini API Error:', err);
  const message = err instanceof Error ? err.message : 'Unexpected AI processing error.';
  if (message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')) {
    return res.status(401).json({
      error: 'Gemini API key is invalid or missing. Please verify GEMINI_API_KEY in Settings > Secrets.',
    });
  }
  if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
    return res.status(429).json({
      error: 'AI quota limit reached. Please try again shortly or upgrade your API tier in Settings > Secrets.',
    });
  }
  return res.status(500).json({ error: message });
}

// --- Shared Resume JSON Schema for Structured Outputs ---
const resumeContentSchema = {
  type: Type.OBJECT,
  properties: {
    personal: {
      type: Type.OBJECT,
      properties: {
        fullName: { type: Type.STRING },
        headline: { type: Type.STRING },
        email: { type: Type.STRING },
        phone: { type: Type.STRING },
        location: { type: Type.STRING },
        website: { type: Type.STRING },
        linkedin: { type: Type.STRING },
        github: { type: Type.STRING },
      },
      required: ['fullName', 'headline', 'email', 'phone', 'location'],
    },
    summary: { type: Type.STRING },
    experience: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          role: { type: Type.STRING },
          company: { type: Type.STRING },
          location: { type: Type.STRING },
          startDate: { type: Type.STRING },
          endDate: { type: Type.STRING },
          current: { type: Type.BOOLEAN },
          bullets: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ['id', 'role', 'company', 'startDate', 'endDate', 'bullets'],
      },
    },
    education: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          degree: { type: Type.STRING },
          school: { type: Type.STRING },
          location: { type: Type.STRING },
          startDate: { type: Type.STRING },
          endDate: { type: Type.STRING },
          gpa: { type: Type.STRING },
          honors: { type: Type.STRING },
        },
        required: ['id', 'degree', 'school', 'startDate', 'endDate'],
      },
    },
    projects: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          name: { type: Type.STRING },
          role: { type: Type.STRING },
          url: { type: Type.STRING },
          description: { type: Type.STRING },
          highlights: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ['id', 'name', 'description', 'highlights'],
      },
    },
    skills: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          category: { type: Type.STRING },
          items: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ['id', 'category', 'items'],
      },
    },
    certifications: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          name: { type: Type.STRING },
          issuer: { type: Type.STRING },
          date: { type: Type.STRING },
          credentialUrl: { type: Type.STRING },
        },
        required: ['id', 'name', 'issuer', 'date'],
      },
    },
    languages: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          name: { type: Type.STRING },
          proficiency: { type: Type.STRING },
        },
        required: ['id', 'name', 'proficiency'],
      },
    },
  },
  required: ['personal', 'summary', 'experience', 'education', 'skills'],
};

function sanitizeResumeContent(raw: any) {
  const mkId = (prefix: string, idx: number) => `${prefix}-${idx + 1}-${crypto.randomBytes(2).toString('hex')}`;
  return {
    personal: {
      fullName: String(raw?.personal?.fullName ?? 'Alex Morgan'),
      headline: String(raw?.personal?.headline ?? 'Senior Software Engineer'),
      email: String(raw?.personal?.email ?? ''),
      phone: String(raw?.personal?.phone ?? ''),
      location: String(raw?.personal?.location ?? ''),
      website: String(raw?.personal?.website ?? ''),
      linkedin: String(raw?.personal?.linkedin ?? ''),
      github: String(raw?.personal?.github ?? ''),
      photoUrl: String(raw?.personal?.photoUrl ?? ''),
    },
    summary: String(raw?.summary ?? ''),
    experience: Array.isArray(raw?.experience)
      ? raw.experience.map((e: any, i: number) => ({
          id: String(e?.id || mkId('exp', i)),
          role: String(e?.role ?? ''),
          company: String(e?.company ?? ''),
          location: String(e?.location ?? ''),
          startDate: String(e?.startDate ?? ''),
          endDate: String(e?.endDate ?? ''),
          current: Boolean(e?.current),
          bullets: Array.isArray(e?.bullets) ? e.bullets.map(String) : [],
        }))
      : [],
    education: Array.isArray(raw?.education)
      ? raw.education.map((ed: any, i: number) => ({
          id: String(ed?.id || mkId('edu', i)),
          degree: String(ed?.degree ?? ''),
          school: String(ed?.school ?? ''),
          location: String(ed?.location ?? ''),
          startDate: String(ed?.startDate ?? ''),
          endDate: String(ed?.endDate ?? ''),
          gpa: String(ed?.gpa ?? ''),
          honors: String(ed?.honors ?? ''),
        }))
      : [],
    projects: Array.isArray(raw?.projects)
      ? raw.projects.map((p: any, i: number) => ({
          id: String(p?.id || mkId('proj', i)),
          name: String(p?.name ?? ''),
          role: String(p?.role ?? ''),
          url: String(p?.url ?? ''),
          description: String(p?.description ?? ''),
          highlights: Array.isArray(p?.highlights) ? p.highlights.map(String) : [],
        }))
      : [],
    skills: Array.isArray(raw?.skills)
      ? raw.skills.map((s: any, i: number) => ({
          id: String(s?.id || mkId('sk', i)),
          category: String(s?.category ?? 'Core Skills'),
          items: Array.isArray(s?.items) ? s.items.map(String) : [],
        }))
      : [],
    certifications: Array.isArray(raw?.certifications)
      ? raw.certifications.map((c: any, i: number) => ({
          id: String(c?.id || mkId('cert', i)),
          name: String(c?.name ?? ''),
          issuer: String(c?.issuer ?? ''),
          date: String(c?.date ?? ''),
          credentialUrl: String(c?.credentialUrl ?? ''),
        }))
      : [],
    languages: Array.isArray(raw?.languages)
      ? raw.languages.map((l: any, i: number) => ({
          id: String(l?.id || mkId('lang', i)),
          name: String(l?.name ?? ''),
          proficiency: String(l?.proficiency ?? ''),
        }))
      : [],
  };
}

// --- Public View Counter Store (in-memory telemetry for /r/:slug) ---
const publicViewCounts = new Map<string, number>();
const previewCheckoutSessions = new Map<string, { plan: string; createdAt: number; coupon?: string }>();

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', model: MODEL_FLASH });
});

// --- 1. Upload & Clone Existing CV (PDF, DOCX, Image) ---
app.post('/api/ai/parse-resume', async (req: Request, res: Response) => {
  try {
    const ai = getGeminiClient();
    const { fileBase64, mimeType, rawText } = req.body as {
      fileBase64?: string;
      mimeType?: string;
      rawText?: string;
    };

    let extractedText = rawText || '';
    const parts: any[] = [];

    if (
      fileBase64 &&
      (mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
        mimeType === 'application/msword')
    ) {
      const buffer = Buffer.from(fileBase64, 'base64');
      const result = await mammoth.extractRawText({ buffer });
      extractedText = result.value;
    } else if (fileBase64 && mimeType) {
      parts.push({
        inlineData: {
          mimeType,
          data: fileBase64,
        },
      });
    }

    const prompt = `Analyze the provided resume document or image.
1. Extract all structured resume information accurately (personal details, summary, work experience with bullets, education, projects, grouped skills, certifications, languages).
2. Detect the visual layout style of the source document and recommend the best matching templateId from:
   ['modern-sidebar', 'creative-atelier', 'executive-obsidian', 'executive-ivory', 'infographic-pulse', 'designer-portfolio', 'nordic-studio', 'harvard-classic', 'oxford-academic', 'ats-strict-plain', 'corporate-classic', 'minimalist-serif', 'google-engineering', 'microsoft-pm'].
3. Provide a 1-sentence detectedLayoutSummary describing the original layout structure (e.g. "Two-column layout with dark left sidebar and clean sans-serif typography").
${extractedText ? `\nResume Raw Text:\n${extractedText}` : ''}`;

    parts.push({ text: prompt });

    const response = await ai.models.generateContent({
      model: MODEL_FLASH,
      contents: { parts },
      config: {
        systemInstruction:
          'You are an expert executive resume parser and document layout analyst. Preserve exact dates, metrics, company names, and bullet achievements.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            content: resumeContentSchema,
            detectedTemplateId: { type: Type.STRING },
            detectedLayoutSummary: { type: Type.STRING },
          },
          required: ['content', 'detectedTemplateId', 'detectedLayoutSummary'],
        },
      },
    });

    const parsed = JSON.parse(response.text || '{}');
    res.json({
      content: sanitizeResumeContent(parsed.content),
      detectedTemplateId: parsed.detectedTemplateId || 'modern-sidebar',
      detectedLayoutSummary: parsed.detectedLayoutSummary || 'Structured modern layout detected.',
    });
  } catch (err) {
    handleGeminiError(res, err);
  }
});

// --- 2. Prompt / Text-to-CV Generator ---
app.post('/api/ai/generate-from-prompt', async (req: Request, res: Response) => {
  try {
    const ai = getGeminiClient();
    const { prompt, targetRole, tone } = req.body as {
      prompt: string;
      targetRole?: string;
      tone?: string;
    };

    if (!prompt || prompt.trim().length < 5) {
      return res.status(400).json({ error: 'Please provide career notes or a role prompt.' });
    }

    const response = await ai.models.generateContent({
      model: MODEL_FLASH,
      contents: `Create a complete, polished, metric-driven professional resume based on these notes/prompt:
"${prompt}"
${targetRole ? `Target Role: ${targetRole}` : ''}
${tone ? `Desired Tone: ${tone}` : 'Desired Tone: Executive & Impact-Driven'}

Rules:
- Transform rough notes into strong XYZ-format bullet points (Accomplished [X] as measured by [Y], by doing [Z]) with realistic quantitative impact where appropriate.
- Include comprehensive grouped skills, realistic projects if relevant, and a crisp 3-sentence professional summary.
- Recommend the best templateId from: ['modern-sidebar', 'executive-ivory', 'google-engineering', 'harvard-classic', 'creative-atelier', 'microsoft-pm', 'oxford-academic', 'ats-strict-plain'].`,
      config: {
        systemInstruction:
          'You are a top-tier career strategist and FAANG technical recruiter. Generate concise, high-impact resume JSON.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            content: resumeContentSchema,
            recommendedTemplateId: { type: Type.STRING },
          },
          required: ['content', 'recommendedTemplateId'],
        },
      },
    });

    const parsed = JSON.parse(response.text || '{}');
    res.json({
      content: sanitizeResumeContent(parsed.content),
      recommendedTemplateId: parsed.recommendedTemplateId || 'modern-sidebar',
    });
  } catch (err) {
    handleGeminiError(res, err);
  }
});

// --- 3. JD Match Mode ---
app.post('/api/ai/jd-match', async (req: Request, res: Response) => {
  try {
    const ai = getGeminiClient();
    const { content, jobDescription, jobUrl } = req.body as {
      content: any;
      jobDescription?: string;
      jobUrl?: string;
    };

    let jdText = jobDescription?.trim() || '';
    if (!jdText && jobUrl) {
      jdText = await safeFetchJobUrl(jobUrl.trim());
    }
    if (!jdText || jdText.length < 20) {
      return res.status(400).json({ error: 'Please provide a Job Description or a valid public job URL.' });
    }

    const response = await ai.models.generateContent({
      model: MODEL_FLASH,
      contents: `Tailor the following resume to achieve a 95+ ATS match against this target Job Description without fabricating false employers or degrees.
Target Job Description:
${jdText.slice(0, 10000)}

Current Resume JSON:
${JSON.stringify(content)}

Tasks:
1. Rewrite the headline, summary, experience bullets, and skills ordering to mirror the exact terminology, domain keywords, and seniority signals in the Job Description.
2. Quantify accomplishments and highlight transferable skills prominently.
3. Return the estimated matchScore (0-100), list of addedKeywords, and 3-5 concise tailoringNotes explaining what was optimized.`,
      config: {
        systemInstruction:
          'You are an ATS optimization engine and executive recruiter. Align truthful resume content with target job requirements.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            content: resumeContentSchema,
            matchScore: { type: Type.INTEGER },
            addedKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
            tailoringNotes: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ['content', 'matchScore', 'addedKeywords', 'tailoringNotes'],
        },
      },
    });

    const parsed = JSON.parse(response.text || '{}');
    res.json({
      content: sanitizeResumeContent(parsed.content),
      matchScore: Math.min(100, Math.max(0, Number(parsed.matchScore) || 92)),
      addedKeywords: parsed.addedKeywords || [],
      tailoringNotes: parsed.tailoringNotes || [],
    });
  } catch (err) {
    handleGeminiError(res, err);
  }
});

// --- 4. Voice-to-CV Mode ---
app.post('/api/ai/voice-to-cv', async (req: Request, res: Response) => {
  try {
    const ai = getGeminiClient();
    const { transcript, audioBase64, mimeType } = req.body as {
      transcript?: string;
      audioBase64?: string;
      mimeType?: string;
    };

    const parts: any[] = [];
    if (audioBase64 && mimeType) {
      parts.push({
        inlineData: {
          mimeType,
          data: audioBase64,
        },
      });
    }

    parts.push({
      text: `Transcribe (if audio is attached) and convert the user's spoken career story into a structured, executive-ready resume JSON.
${transcript ? `Spoken Transcript:\n"${transcript}"` : ''}
Convert conversational phrasing into crisp, metric-driven bullet points, organized work experience, education, and grouped skills.`,
    });

    const response = await ai.models.generateContent({
      model: MODEL_FLASH,
      contents: { parts },
      config: {
        systemInstruction:
          'You convert spoken career histories into structured, publication-grade resumes.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            transcriptSummary: { type: Type.STRING },
            content: resumeContentSchema,
          },
          required: ['transcriptSummary', 'content'],
        },
      },
    });

    const parsed = JSON.parse(response.text || '{}');
    res.json({
      transcriptSummary: parsed.transcriptSummary || transcript || 'Audio processed.',
      content: sanitizeResumeContent(parsed.content),
    });
  } catch (err) {
    handleGeminiError(res, err);
  }
});

// --- 5. Real-Time ATS Score & Heatmap ---
app.post('/api/ai/ats-score', async (req: Request, res: Response) => {
  try {
    const ai = getGeminiClient();
    const { content, jobDescription } = req.body as { content: any; jobDescription?: string };

    const response = await ai.models.generateContent({
      model: MODEL_FLASH,
      contents: `Evaluate this resume rigorously across exactly these 7 ATS & Recruiter dimensions:
1. Formatting
2. Keywords
3. Readability
4. Length
5. Action Verbs
6. Quantified Achievements
7. Grammar

Resume JSON:
${JSON.stringify(content)}
${jobDescription ? `\nTarget Job Description:\n${jobDescription.slice(0, 5000)}` : ''}

Return overallScore (0-100), the 7 categories with individual scores (0-100), status ('strong' | 'moderate' | 'needs_work'), concise feedback, matchedKeywords, missingKeywords, and 3-6 actionable suggestions with exact fixPreview snippets.`,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            overallScore: { type: Type.INTEGER },
            categories: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  score: { type: Type.INTEGER },
                  feedback: { type: Type.STRING },
                  status: { type: Type.STRING },
                },
                required: ['name', 'score', 'feedback', 'status'],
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
                  title: { type: Type.STRING },
                  issue: { type: Type.STRING },
                  fixPreview: { type: Type.STRING },
                },
                required: ['id', 'section', 'title', 'issue', 'fixPreview'],
              },
            },
          },
          required: ['overallScore', 'categories', 'matchedKeywords', 'missingKeywords', 'suggestions'],
        },
      },
    });

    const parsed = JSON.parse(response.text || '{}');
    res.json(parsed);
  } catch (err) {
    handleGeminiError(res, err);
  }
});

// --- 6. One-Click Auto-Fix All ATS Suggestions ---
app.post('/api/ai/auto-fix', async (req: Request, res: Response) => {
  try {
    const ai = getGeminiClient();
    const { content, suggestions, jobDescription } = req.body;

    const response = await ai.models.generateContent({
      model: MODEL_FLASH,
      contents: `Apply ALL of the following ATS improvement suggestions to the resume while preserving factual accuracy (companies, dates, degrees):
Suggestions:
${JSON.stringify(suggestions || [])}
${jobDescription ? `\nTarget Job Description:\n${jobDescription.slice(0, 4000)}` : ''}

Current Resume JSON:
${JSON.stringify(content)}`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            content: resumeContentSchema,
            appliedFixes: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ['content', 'appliedFixes'],
        },
      },
    });

    const parsed = JSON.parse(response.text || '{}');
    res.json({
      content: sanitizeResumeContent(parsed.content),
      appliedFixes: parsed.appliedFixes || [],
    });
  } catch (err) {
    handleGeminiError(res, err);
  }
});

// --- 7. AI Content Enhancer ---
app.post('/api/ai/enhance', async (req: Request, res: Response) => {
  try {
    const ai = getGeminiClient();
    const { mode, content, tone, targetRole } = req.body as {
      mode: 'rewrite_summary' | 'quantify_bullets' | 'fix_grammar' | 'adjust_tone' | 'suggest_skills';
      content: any;
      tone?: string;
      targetRole?: string;
    };

    const modeInstructions: Record<string, string> = {
      rewrite_summary: 'Rewrite the professional summary to be crisp, authoritative, and value-focused in 3 sentences.',
      quantify_bullets:
        'Rewrite all experience bullets using Google XYZ impact framing with clear action verbs and quantified outcomes.',
      fix_grammar: 'Fix all grammar, punctuation, tense consistency, and phrasing issues across the entire resume.',
      adjust_tone: `Adjust the tone across summary and experience bullets to match a ${tone || 'Executive'} style.`,
      suggest_skills: `Analyze the resume and target role (${targetRole || content?.personal?.headline || 'the candidate role'}) and add high-signal missing industry skills into appropriate skill groups.`,
    };

    const response = await ai.models.generateContent({
      model: MODEL_FLASH,
      contents: `${modeInstructions[mode] || modeInstructions.fix_grammar}

Current Resume JSON:
${JSON.stringify(content)}

Return the updated resume JSON and a brief 1-sentence changeSummary + suggestedSkills list.`,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            content: resumeContentSchema,
            changeSummary: { type: Type.STRING },
            suggestedSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ['content', 'changeSummary', 'suggestedSkills'],
        },
      },
    });

    const parsed = JSON.parse(response.text || '{}');
    res.json({
      content: sanitizeResumeContent(parsed.content),
      changeSummary: parsed.changeSummary || 'Enhancement applied.',
      suggestedSkills: parsed.suggestedSkills || [],
    });
  } catch (err) {
    handleGeminiError(res, err);
  }
});

// --- 8. Career Kit Generator ---
app.post('/api/ai/career-kit', async (req: Request, res: Response) => {
  try {
    const ai = getGeminiClient();
    const { content, targetRole, company } = req.body;

    const response = await ai.models.generateContent({
      model: MODEL_FLASH,
      contents: `Generate a complete Career Kit tailored to this candidate's resume:
${targetRole ? `Target Role: ${targetRole}` : ''}
${company ? `Target Company: ${company}` : ''}
Resume JSON:
${JSON.stringify(content)}

Generate:
1. coverLetter: A tailored, compelling 3-paragraph cover letter ready to send.
2. linkedinHeadline: A high-converting LinkedIn headline (< 220 chars).
3. linkedinAbout: An engaging first-person LinkedIn About summary (2-3 short paragraphs).
4. elevatorPitch: A crisp 30-second spoken elevator pitch (~75-90 words).`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            coverLetter: { type: Type.STRING },
            linkedinHeadline: { type: Type.STRING },
            linkedinAbout: { type: Type.STRING },
            elevatorPitch: { type: Type.STRING },
          },
          required: ['coverLetter', 'linkedinHeadline', 'linkedinAbout', 'elevatorPitch'],
        },
      },
    });

    res.json(JSON.parse(response.text || '{}'));
  } catch (err) {
    handleGeminiError(res, err);
  }
});

// --- 9. AI Interview Prep Simulator ---
app.post('/api/ai/interview-prep', async (req: Request, res: Response) => {
  try {
    const ai = getGeminiClient();
    const { content, targetRole, jobDescription } = req.body;

    const response = await ai.models.generateContent({
      model: MODEL_FLASH,
      contents: `Act as a hiring manager and technical interviewer. Analyze the candidate's actual resume for experience depth, transitions, and potential gaps, and generate 6 realistic interview questions.
${targetRole ? `Target Role: ${targetRole}` : ''}
${jobDescription ? `Job Description:\n${jobDescription.slice(0, 4000)}` : ''}
Resume JSON:
${JSON.stringify(content)}`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            roleTitle: { type: Type.STRING },
            questions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  category: { type: Type.STRING },
                  question: { type: Type.STRING },
                  whyAsked: { type: Type.STRING },
                  coachingTip: { type: Type.STRING },
                  sampleOutline: { type: Type.STRING },
                },
                required: ['id', 'category', 'question', 'whyAsked', 'coachingTip', 'sampleOutline'],
              },
            },
          },
          required: ['roleTitle', 'questions'],
        },
      },
    });

    res.json(JSON.parse(response.text || '{}'));
  } catch (err) {
    handleGeminiError(res, err);
  }
});

// --- 10. Multi-Language Resume Translator ---
app.post('/api/ai/translate', async (req: Request, res: Response) => {
  try {
    const ai = getGeminiClient();
    const { content, targetLanguage } = req.body as { content: any; targetLanguage: string };

    if (!targetLanguage) {
      return res.status(400).json({ error: 'Target language is required.' });
    }

    const response = await ai.models.generateContent({
      model: MODEL_FLASH,
      contents: `Translate the entire resume content into ${targetLanguage}.
Preserve all personal names, company names, URLs, emails, technical stack names (e.g. React, TypeScript, AWS), and numeric metrics accurately, while translating headlines, summaries, job titles, bullet descriptions, degree names, and proficiency labels naturally using authentic ${targetLanguage} industry terminology.

Resume JSON:
${JSON.stringify(content)}`,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            content: resumeContentSchema,
            translatedLanguage: { type: Type.STRING },
          },
          required: ['content', 'translatedLanguage'],
        },
      },
    });

    const parsed = JSON.parse(response.text || '{}');
    res.json({
      content: sanitizeResumeContent(parsed.content),
      translatedLanguage: parsed.translatedLanguage || targetLanguage,
    });
  } catch (err) {
    handleGeminiError(res, err);
  }
});

// --- Stripe Checkout Routes ---
app.post('/api/stripe/create-checkout-session', async (req: Request, res: Response) => {
  try {
    const { plan, couponCode, userEmail, origin } = req.body as {
      plan?: 'pro_monthly' | 'pro_annual';
      couponCode?: string;
      userEmail?: string;
      origin?: string;
    };

    const baseUrl = origin || process.env.APP_URL || `http://localhost:${PORT}`;
    const stripeKey = process.env.STRIPE_SECRET_KEY;

    if (stripeKey && stripeKey.startsWith('sk_')) {
      const stripe = new Stripe(stripeKey);
      const unitAmount = plan === 'pro_annual' ? 14400 : 1900;
      const session = await stripe.checkout.sessions.create({
        mode: 'subscription',
        customer_email: userEmail || undefined,
        line_items: [
          {
            price_data: {
              currency: 'usd',
              product_data: {
                name: plan === 'pro_annual' ? 'AI Resume Studio Pro (Annual)' : 'AI Resume Studio Pro (Monthly)',
                description: 'Unlimited AI ATS scans, 22+ templates, Career Kit, and DOCX/PDF exports.',
              },
              unit_amount: unitAmount,
              recurring: { interval: plan === 'pro_annual' ? 'year' : 'month' },
            },
            quantity: 1,
          },
        ],
        success_url: `${baseUrl}/?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${baseUrl}/?checkout=cancelled`,
      });
      return res.json({ mode: 'stripe', sessionId: session.id, url: session.url });
    }

    // Preview sandbox checkout fallback when STRIPE_SECRET_KEY is not configured
    const sessionId = `cs_preview_${crypto.randomBytes(8).toString('hex')}`;
    previewCheckoutSessions.set(sessionId, {
      plan: plan || 'pro_monthly',
      createdAt: Date.now(),
      coupon: couponCode,
    });

    return res.json({
      mode: 'preview',
      sessionId,
      message: 'Preview checkout ready (configure STRIPE_SECRET_KEY in Secrets for live billing).',
    });
  } catch (err) {
    console.error('Stripe Checkout Error:', err);
    res.status(500).json({ error: err instanceof Error ? err.message : 'Checkout initialization failed.' });
  }
});

app.post('/api/stripe/verify-session', async (req: Request, res: Response) => {
  try {
    const { sessionId } = req.body as { sessionId: string };
    if (!sessionId) {
      return res.status(400).json({ error: 'Missing sessionId' });
    }

    const stripeKey = process.env.STRIPE_SECRET_KEY;
    if (stripeKey && stripeKey.startsWith('sk_') && !sessionId.startsWith('cs_preview_')) {
      const stripe = new Stripe(stripeKey);
      const session = await stripe.checkout.sessions.retrieve(sessionId);
      return res.json({
        verified: session.payment_status === 'paid' || session.status === 'complete',
        plan: 'pro',
        creditsToAdd: 500,
      });
    }

    const previewSession = previewCheckoutSessions.get(sessionId);
    if (previewSession) {
      previewCheckoutSessions.delete(sessionId);
      return res.json({
        verified: true,
        plan: 'pro',
        creditsToAdd: 500,
      });
    }

    return res.status(404).json({ verified: false, error: 'Session not found' });
  } catch (err) {
    res.status(500).json({ verified: false, error: err instanceof Error ? err.message : 'Verification failed.' });
  }
});

// --- Public Resume View Analytics ---
app.post('/api/analytics/view', (req: Request, res: Response) => {
  const { slug } = req.body as { slug?: string };
  if (!slug || typeof slug !== 'string') {
    return res.status(400).json({ error: 'Invalid slug' });
  }
  const nextCount = (publicViewCounts.get(slug) || 0) + 1;
  publicViewCounts.set(slug, nextCount);
  res.json({ slug, views: nextCount });
});

app.get('/api/analytics/view/:slug', (req: Request, res: Response) => {
  const slug = String(req.params.slug || '');
  res.json({ slug, views: publicViewCounts.get(slug) || 0 });
});

// --- Vite Middleware / Static Serving ---
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AI Resume Studio running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
