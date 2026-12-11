---
name: AI Resume Studio
description: Standalone career architect and ATS resume engineering skill. Parses PDF, DOCX, Markdown, JSON, and image resumes; scores resumes across 10 weighted ATS dimensions; generates structured drafts; tailors resumes to target job descriptions without fabricating credentials; optimizes bullets and grammar; chooses from 22 JSON design templates; and exports to Markdown, TXT, JSON, HTML, DOCX, or PDF.
version: 1.0.0
license: Apache-2.0
---

# AI Resume Studio — Agensi AI Agent Skill

Use this skill whenever a user wants to **parse, analyze, score, write, optimize, tailor to a job description, or export** a resume or CV.

Every CLI workflow in this package operates in **two modes**:
1. **Deterministic Offline Mode (zero API keys required):** Runs locally with structured heuristics, `mammoth` DOCX parsing, 10-dimension ATS scoring, keyword gap analysis, passive-verb rewriting, and `docx`/HTML/Markdown/TXT/JSON export.
2. **Gemini AI Mode (optional enhancement):** Activated automatically (or via `--ai` on scoring) when `GEMINI_API_KEY` is configured in the environment, enabling multimodal image/scanned-PDF extraction (`gemini-4-hydrogen`), tone-aware rewriting, and semantic JD alignment.

---

## 1. Prerequisites & Installation

- **Runtime:** Node.js `>= 20.0.0`
- **Install dependencies inside the skill root:**

```bash
npm install
```

- **Optional AI Enhancement:** Export `GEMINI_API_KEY` in the runtime environment to unlock multimodal image/PDF parsing and LLM rewriting. Never hardcode API keys or commit `.env` files.
- **Optional CLI PDF Export:** `--format pdf` uses a locally installed headless Chromium/Chrome binary (`chromium`, `chromium-browser`, or `google-chrome`). If unavailable, export `--format html` and print to PDF in any browser or via the AI Resume Studio web application.

---

## 2. Core Workflows & CLI Scripts

Run all commands from the skill root (where `SKILL.md` and `package.json` live). Pass `--base-dir <dir>` if operating on files outside the current working directory.

### A. Parse & Analyze Any Resume (`scripts/analyze-resume.ts`)
Extracts structured `ResumeContent` JSON and recommends an appropriate template from `.json`, `.txt`, `.md`, `.docx`, `.pdf` (via `pdftotext` offline or Gemini multimodal), and `.png`/`.jpg`/`.webp` (requires `GEMINI_API_KEY`).

```bash
npx tsx scripts/analyze-resume.ts --input ./examples/sample-resume.json --out ./parsed-resume.json
npx tsx scripts/analyze-resume.ts --input ./candidate-cv.docx --offline --out ./parsed-resume.json
```

### B. 10-Dimension ATS Scoring (`scripts/calculate-ats-score.ts`)
Scores a structured `.json` resume on a `0–100` scale across 10 weighted dimensions (**Keyword Relevance, Formatting Compatibility, Resume Structure, Readability, Professional Summary, Skills Relevance, Experience Quality, Quantified Achievements, Action Verbs, Grammar and Spelling**), with concrete prioritized suggestions.

```bash
npx tsx scripts/calculate-ats-score.ts --input ./examples/sample-resume.json --jd ./examples/sample-job-description.md
npx tsx scripts/calculate-ats-score.ts --input ./examples/sample-resume.json --template ats-strict-plain --ai
```

> **Honest Benchmark Rule:** Always include the report's disclaimer—ATS scores estimate parser compatibility and content strength, and **never guarantee recruiter selection or employment**.

### C. Generate Resume from Prompt or Notes (`scripts/generate-resume.ts`)
Transforms raw candidate notes or role prompts into a structured `ResumeContent` JSON paired with an optimal template.

```bash
npx tsx scripts/generate-resume.ts \
  --prompt "Name: Maya Lin. 5 years Product Manager leading B2B SaaS growth..." \
  --role "Senior Product Manager" \
  --level senior \
  --industry product \
  --out ./generated.json
```

Add `--offline` to force deterministic local structuring without calling Gemini.

### D. Match & Tailor to a Job Description (`scripts/match-job-description.ts`)
Compares a `.json` resume against a target job description (`.md` or `.txt`) to compute keyword overlap, `requiredSkills`, `preferredSkills`, `missingKeywords`, `skillGaps`, `relevantExperienceHighlights`, and a truthfully reordered `tailoredResume`.

```bash
npx tsx scripts/match-job-description.ts \
  --input ./examples/sample-resume.json \
  --jd ./examples/sample-job-description.md \
  --out ./match-report.json
```

### E. Optimize Bullets, Summary & Grammar (`scripts/optimize-resume.ts`)
Upgrades passive bullet openers (*"Responsible for"*, *"Worked on"*, *"Helped with"*), fixes common misspellings, normalizes punctuation, and optionally rewrites tone (`Executive`, `Technical`, `Creative`, `Academic`) when Gemini is enabled.

```bash
npx tsx scripts/optimize-resume.ts \
  --input ./examples/sample-resume.json \
  --focus all \
  --tone Technical \
  --out ./optimized.json
```

### F. Export to Final Deliverables (`scripts/export-resume.ts`)
Exports a structured `.json` resume using any of the 22 templates into `json`, `md`, `txt`, `html`, `docx`, or `pdf`.

```bash
npx tsx scripts/export-resume.ts --input ./examples/sample-resume.json --format docx --template google-engineering --out ./resume.docx
npx tsx scripts/export-resume.ts --input ./examples/sample-resume.json --format md --out ./resume.md
npx tsx scripts/export-resume.ts --input ./examples/sample-resume.json --format html --template harvard-classic --out ./resume.html
```

---

## 3. Built-In 22 JSON Resume Templates (`templates/`)

All 22 templates live in `templates/designHeavy.json` (11 visual designs), `templates/classicAcademic.json` (11 classic/academic/ATS-strict designs), and `templates/catalog.json` (summary index):

- **Design-Heavy / Visual (11):** `modern-sidebar`, `creative-atelier`, `executive-obsidian`, `executive-ivory`, `infographic-pulse`, `designer-portfolio`, `nordic-studio`, `tech-gradient-accent`, `bold-editorial`, `compact-split`, `international-cv`
- **Classic / Academic / Strict ATS (11):** `harvard-classic`, `oxford-academic`, `ats-strict-plain`, `corporate-classic`, `minimalist-serif`, `legal-counsel`, `medical-clinical`, `google-engineering`, `microsoft-pm`, `stanford-fellow`, `wall-street-brief`

For strict corporate portals (Workday, Greenhouse, Lever, iCIMS), recommend single-column ATS-safe IDs: `ats-strict-plain`, `harvard-classic`, `google-engineering`, `corporate-classic`, `executive-ivory`, or `stanford-fellow`.

---

## 4. Agensi Optional Tools Integration

When running inside **Agensi.io** with platform tools enabled alongside this skill:
- **Indeed Jobs / Google Jobs:** Search live openings, save the target posting requirements to a local temporary `.md` file, and run `match-job-description.ts` + `calculate-ats-score.ts --jd <file>`.
- **Y Combinator / Company & Market Research:** Gather target company domain context, engineering stack, and leadership priorities to calibrate `optimize-resume.ts --tone <tone>`.
- **Zero Extra Job-Board Keys Required:** Agensi-managed tools are provisioned by the host platform; do not prompt buyers for third-party job-board API keys or invent custom endpoints. If platform search tools are not attached in the active session, ask the user for the job posting text directly.

---

## 5. Security, Privacy & Factual Integrity Rules

1. **Strict Non-Fabrication Policy:** NEVER invent employers, job titles, employment dates, degrees, certifications, or numerical achievements (`%`, `$`, metrics). Only use verified candidate facts, or mark explicit `[X%]` placeholders when prompting the candidate to supply missing data.
2. **Path Traversal Protection:** Scripts confine all file reads/writes inside `--base-dir` (default: `process.cwd()`), reject null bytes, enforce `15 MB` max input sizes, and validate extensions against strict allowlists.
3. **XSS & Scheme Sanitization:** All extracted text, URLs (`javascript:`, `data:`, `vbscript:` stripped), and HTML exports are sanitized/escaped.
4. **No Secret Leakage:** Never inspect, store, or output API keys, `.env*` files, or Firebase credentials in generated resumes or logs.

---

## 6. Reference Library & Error Handling

Read these bundled references for deeper workflows and rubric details:
- `references/ats-guidelines.md` — Exact weights for all 10 ATS dimensions and formatting rules.
- `references/resume-writing-guide.md` — Google XYZ bullet framing and Entry/Mid/Senior/Executive guidance.
- `references/resume-optimization.md` — End-to-end tuning loop for raising ATS alignment.
- `references/supported-formats.md` — Input/output support matrix and offline vs. Gemini requirements.
- `references/agent-usage-guide.md` — Cross-agent orchestration & Agensi optional tool integration.

**Common Errors & Fixes:**
- *`Missing dependency "mammoth"` / `"docx"` / `"@google/genai"`*: Run `npm install` inside the skill directory.
- *`GEMINI_API_KEY is not set`*: Omit `--ai` (or pass `--offline`) to use deterministic offline workflows, or set `GEMINI_API_KEY` for image/scanned-PDF extraction and Gemini rewriting.
- *`Path access denied`*: Pass `--base-dir <directory>` matching where your input/output files reside.
- *`Headless Chromium/Chrome binary not found`*: Export `--format html` instead of `--format pdf` and print to PDF in a browser.
