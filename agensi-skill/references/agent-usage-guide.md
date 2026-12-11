# Agent Usage & Agensi Integration Guide

This document explains how autonomous AI agents (Claude Code, OpenAI Codex, Cursor, and Agensi-hosted runtimes) should orchestrate the **AI Resume Studio** skill package.

---

## 1. Quick Agent Invocation Sequence

Assume the working directory is the root of the unpacked skill (where `SKILL.md` lives):

```bash
# 1. Install dependencies once (or skip if pre-installed in runtime)
npm install

# 2. Convert any existing resume into validated ResumeContent JSON
npx tsx scripts/analyze-resume.ts --input ./examples/sample-resume.json --out /tmp/parsed.json --base-dir /tmp

# 3. Score against 10 ATS dimensions (offline by default, or add --ai if GEMINI_API_KEY is set)
npx tsx scripts/calculate-ats-score.ts --input ./examples/sample-resume.json --jd ./examples/sample-job-description.md

# 4. Generate a structured draft from rough candidate notes
npx tsx scripts/generate-resume.ts --prompt "Name: Alex Rivera. 6 years backend Go & TypeScript..." --level senior --industry software --offline

# 5. Match & reorder verified experience against a target Job Description
npx tsx scripts/match-job-description.ts --input ./examples/sample-resume.json --jd ./examples/sample-job-description.md --offline

# 6. Optimize bullet action verbs, grammar, and punctuation
npx tsx scripts/optimize-resume.ts --input ./examples/sample-resume.json --focus bullets --tone Executive --offline

# 7. Export final deliverables (md, txt, json, html, docx, or pdf)
npx tsx scripts/export-resume.ts --input ./examples/sample-resume.json --format docx --out ./output-resume.docx --template google-engineering
```

> **Path Security Flag (`--base-dir`):** Every script enforces path confinement inside `--base-dir` (defaulting to `process.cwd()`). If reading/writing files in `/tmp` or a separate user workspace folder, pass `--base-dir <allowed-root>` explicitly.

---

## 2. Optional Agensi Platform Tools Integration

When this skill runs inside an **Agensi** agent environment where optional platform tools are enabled alongside this skill, agents can combine Agensi's managed research tools with local resume workflows:

| Agensi Optional Tool | How the Agent Uses It With This Skill |
|----------------------|---------------------------------------|
| **Indeed Jobs / Google Jobs** | Fetch live job postings, extract full role requirements into a temporary markdown file (`job-description.md`), and run `scripts/match-job-description.ts` + `scripts/calculate-ats-score.ts --jd job-description.md` to tailor the candidate's resume to real openings. |
| **Y Combinator / Company & Market Research** | Research target company product stage, engineering stack, domain vocabulary, and leadership priorities to tune `optimize-resume.ts --tone <Executive|Technical|Creative|Academic>` and draft truthful cover-letter talking points. |

**Important Agensi Rules:**
- **No extra buyer API keys required for Agensi-managed tools:** When running inside Agensi, job-board and research tools are provisioned by the platform host—never ask the buyer for separate Indeed/Google Jobs API keys or hardcode mock endpoints.
- **Graceful offline fallback:** If external job-search tools are unavailable in the current agent session, ask the user to paste the job description text or save it to a `.md`/`.txt` file and proceed locally with `match-job-description.ts`.

---

## 3. Integrating With the AI Resume Studio Web App

The standalone skill shares the exact `ResumeContent` JSON schema and 22 template definitions (`templates/designHeavy.json` and `templates/classicAcademic.json`) used by the full-stack **AI Resume Studio** web application (`export-resume.ts --format json` outputs `{ templateId, content }` ready for import into the interactive Live Canvas Editor).
