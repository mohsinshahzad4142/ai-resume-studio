import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { ResumeContent } from './types.ts';

const MAX_INPUT_BYTES = 15 * 1024 * 1024; // 15 MB

const ALLOWED_INPUT_EXTENSIONS = new Set([
  '.json',
  '.txt',
  '.md',
  '.pdf',
  '.docx',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
]);

const ALLOWED_OUTPUT_EXTENSIONS = new Set([
  '.json',
  '.md',
  '.txt',
  '.docx',
  '.html',
  '.pdf',
]);

/**
 * Resolves a user-provided path and enforces containment within baseDir (defaults to CWD)
 * to prevent directory traversal attacks.
 */
export function resolveSafePath(
  targetPath: string,
  kind: 'input' | 'output',
  baseDir: string = process.cwd()
): string {
  if (!targetPath || typeof targetPath !== 'string') {
    throw new Error('File path is required.');
  }
  if (targetPath.includes('\0')) {
    throw new Error('Invalid null byte in file path.');
  }

  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(resolvedBase, targetPath);

  if (
    resolvedTarget !== resolvedBase &&
    !resolvedTarget.startsWith(resolvedBase + path.sep)
  ) {
    throw new Error(
      `Path access denied: "${targetPath}" escapes the allowed working directory (${resolvedBase}). Pass --base-dir if intentionally operating in another directory.`
    );
  }

  const ext = path.extname(resolvedTarget).toLowerCase();
  const allowlist = kind === 'input' ? ALLOWED_INPUT_EXTENSIONS : ALLOWED_OUTPUT_EXTENSIONS;
  if (!allowlist.has(ext)) {
    throw new Error(
      `Unsupported ${kind} file extension "${ext || '(none)'}". Allowed extensions: ${Array.from(allowlist).join(', ')}`
    );
  }

  return resolvedTarget;
}

export function readValidatedFile(filePath: string): {
  resolvedPath: string;
  ext: string;
  buffer: Buffer;
} {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Input file not found: ${filePath}`);
  }
  const stat = fs.statSync(filePath);
  if (!stat.isFile()) {
    throw new Error(`Expected a regular file, got directory or special file: ${filePath}`);
  }
  if (stat.size > MAX_INPUT_BYTES) {
    throw new Error(
      `File exceeds maximum allowed size of ${MAX_INPUT_BYTES / (1024 * 1024)} MB.`
    );
  }
  const ext = path.extname(filePath).toLowerCase();
  const buffer = fs.readFileSync(filePath);
  return { resolvedPath: filePath, ext, buffer };
}

export function sanitizeText(value: unknown, maxLength = 8000): string {
  if (typeof value !== 'string') return '';
  return value
    // Strip ASCII control characters except tab, LF, CR
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    // Strip dangerous URL schemes if embedded
    .replace(/javascript:/gi, '')
    .trim()
    .slice(0, maxLength);
}

export function sanitizeUrl(value: unknown): string {
  const s = sanitizeText(value, 500);
  if (!s) return '';
  if (/^(javascript|data|vbscript):/i.test(s)) return '';
  return s;
}

export function sanitizeResumeContent(raw: unknown): ResumeContent {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, any>;
  const mkId = (prefix: string, idx: number) =>
    `${prefix}-${idx + 1}-${crypto.randomBytes(2).toString('hex')}`;

  const personal = (obj.personal && typeof obj.personal === 'object' ? obj.personal : {}) as Record<
    string,
    any
  >;

  return {
    personal: {
      fullName: sanitizeText(personal.fullName, 120) || 'Unnamed Candidate',
      headline: sanitizeText(personal.headline, 180),
      email: sanitizeText(personal.email, 254),
      phone: sanitizeText(personal.phone, 40),
      location: sanitizeText(personal.location, 120),
      website: sanitizeUrl(personal.website),
      linkedin: sanitizeUrl(personal.linkedin),
      github: sanitizeUrl(personal.github),
      photoUrl: sanitizeUrl(personal.photoUrl),
    },
    summary: sanitizeText(obj.summary, 2500),
    experience: Array.isArray(obj.experience)
      ? obj.experience.slice(0, 30).map((e: any, i: number) => ({
          id: sanitizeText(e?.id, 64) || mkId('exp', i),
          role: sanitizeText(e?.role, 160),
          company: sanitizeText(e?.company, 160),
          location: sanitizeText(e?.location, 120),
          startDate: sanitizeText(e?.startDate, 40),
          endDate: sanitizeText(e?.endDate, 40),
          current: Boolean(e?.current),
          bullets: Array.isArray(e?.bullets)
            ? e.bullets
                .slice(0, 20)
                .map((b: unknown) => sanitizeText(b, 600))
                .filter(Boolean)
            : [],
        }))
      : [],
    education: Array.isArray(obj.education)
      ? obj.education.slice(0, 15).map((ed: any, i: number) => ({
          id: sanitizeText(ed?.id, 64) || mkId('edu', i),
          degree: sanitizeText(ed?.degree, 180),
          school: sanitizeText(ed?.school, 180),
          location: sanitizeText(ed?.location, 120),
          startDate: sanitizeText(ed?.startDate, 40),
          endDate: sanitizeText(ed?.endDate, 40),
          gpa: sanitizeText(ed?.gpa, 30),
          honors: sanitizeText(ed?.honors, 200),
        }))
      : [],
    projects: Array.isArray(obj.projects)
      ? obj.projects.slice(0, 20).map((p: any, i: number) => ({
          id: sanitizeText(p?.id, 64) || mkId('proj', i),
          name: sanitizeText(p?.name, 160),
          role: sanitizeText(p?.role, 120),
          url: sanitizeUrl(p?.url),
          description: sanitizeText(p?.description, 600),
          highlights: Array.isArray(p?.highlights)
            ? p.highlights
                .slice(0, 10)
                .map((h: unknown) => sanitizeText(h, 500))
                .filter(Boolean)
            : [],
        }))
      : [],
    skills: Array.isArray(obj.skills)
      ? obj.skills.slice(0, 20).map((s: any, i: number) => ({
          id: sanitizeText(s?.id, 64) || mkId('sk', i),
          category: sanitizeText(s?.category, 80) || 'Core Skills',
          items: Array.isArray(s?.items)
            ? s.items
                .slice(0, 50)
                .map((item: unknown) => sanitizeText(item, 80))
                .filter(Boolean)
            : [],
        }))
      : [],
    certifications: Array.isArray(obj.certifications)
      ? obj.certifications.slice(0, 25).map((c: any, i: number) => ({
          id: sanitizeText(c?.id, 64) || mkId('cert', i),
          name: sanitizeText(c?.name, 160),
          issuer: sanitizeText(c?.issuer, 140),
          date: sanitizeText(c?.date, 40),
          credentialUrl: sanitizeUrl(c?.credentialUrl),
        }))
      : [],
    languages: Array.isArray(obj.languages)
      ? obj.languages.slice(0, 20).map((l: any, i: number) => ({
          id: sanitizeText(l?.id, 64) || mkId('lang', i),
          name: sanitizeText(l?.name, 60),
          proficiency: sanitizeText(l?.proficiency, 60),
        }))
      : [],
  };
}

export function parseCliArgs(argv: string[]): {
  flags: Record<string, string | boolean>;
  positional: string[];
} {
  const flags: Record<string, string | boolean> = {};
  const positional: string[] = [];

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg.startsWith('--')) {
      const eqIdx = arg.indexOf('=');
      if (eqIdx !== -1) {
        flags[arg.slice(2, eqIdx)] = arg.slice(eqIdx + 1);
      } else {
        const key = arg.slice(2);
        const next = argv[i + 1];
        if (next && !next.startsWith('--')) {
          flags[key] = next;
          i++;
        } else {
          flags[key] = true;
        }
      }
    } else {
      positional.push(arg);
    }
  }
  return { flags, positional };
}

export function redactPIIForLogs(text: string): string {
  return text
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[REDACTED_EMAIL]')
    .replace(/(\+?\d[\d\s\-().]{7,}\d)/g, '[REDACTED_PHONE]');
}

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
