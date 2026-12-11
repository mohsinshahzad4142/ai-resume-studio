# AI Resume Studio — Agensi AI Agent Skill

A self-contained, production-grade AI Agent Skill package extracted from **AI Resume Studio**. Designed to work out-of-the-box with **Agensi.io**, **Claude Code**, **OpenAI Codex**, **Cursor**, and CLI Node.js workflows.

---

## Key Capabilities

- **Multi-Format Resume Parsing (`analyze-resume.ts`):** Converts `.json`, `.txt`, `.md`, `.docx`, `.pdf`, and image screenshots (`.png`/`.jpg`/`.webp` via Gemini) into validated `ResumeContent` JSON with template recommendations.
- **10-Dimension ATS Scoring (`calculate-ats-score.ts`):** Evaluates Keyword Relevance, Formatting Compatibility, Resume Structure, Readability, Professional Summary, Skills Relevance, Experience Quality, Quantified Achievements, Action Verbs, and Grammar & Spelling (`0–100`).
- **Prompt-to-Resume Generation (`generate-resume.ts`):** Turns rough notes or career summaries into structured JSON resumes tailored by seniority (`entry`, `mid`, `senior`, `executive`) and industry without inventing credentials.
- **Job Description Tailoring (`match-job-description.ts`):** Extracts required vs. preferred skills, surfaces honest keyword/skill gaps, and produces a JD-aligned `tailoredResume`.
- **Content Optimization (`optimize-resume.ts`):** Upgrades weak passive phrasing into strong action verbs, fixes spelling/punctuation, and adapts tone (`Executive`, `Technical`, `Creative`, `Academic`).
- **22 Reusable JSON Templates (`templates/`):** 11 Design-Heavy / Visual templates (`designHeavy.json`) + 11 Classic / Academic / ATS-Strict templates (`classicAcademic.json`).
- **Multi-Format Exporter (`export-resume.ts`):** Outputs `.json`, `.md`, `.txt`, print-ready `.html`, Word `.docx`, and headless Chromium `.pdf`.

---

## Package Layout

```text
agensi-skill/
├── SKILL.md
├── README.md
├── package.json
├── tsconfig.json
├── scripts/
│   ├── _lib/
│   │   ├── ats-engine.ts
│   │   ├── gemini.ts
│   │   ├── security.ts
│   │   ├── templates.ts
│   │   └── types.ts
│   ├── analyze-resume.ts
│   ├── calculate-ats-score.ts
│   ├── generate-resume.ts
│   ├── optimize-resume.ts
│   ├── match-job-description.ts
│   └── export-resume.ts
├── references/
│   ├── ats-guidelines.md
│   ├── resume-writing-guide.md
│   ├── resume-optimization.md
│   ├── supported-formats.md
│   └── agent-usage-guide.md
├── templates/
│   ├── catalog.json
│   ├── designHeavy.json
│   └── classicAcademic.json
└── examples/
    ├── sample-resume.json
    └── sample-job-description.md
```

---

## Quick Start

```bash
npm install
npm run typecheck

# Test offline ATS scoring against sample fixtures
npx tsx scripts/calculate-ats-score.ts \
  --input ./examples/sample-resume.json \
  --jd ./examples/sample-job-description.md

# Test Word (.docx) export
npx tsx scripts/export-resume.ts \
  --input ./examples/sample-resume.json \
  --format docx \
  --template google-engineering \
  --out ./sample-export.docx
```

Set `GEMINI_API_KEY` in your environment whenever you want Gemini-powered multimodal image/PDF extraction or AI rewriting; otherwise pass `--offline` (or omit `--ai`) for fast, deterministic local execution.
