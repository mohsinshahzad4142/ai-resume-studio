# Resume Optimization Workflows

`optimize-resume.ts` and `match-job-description.ts` support two execution modes:
- **Deterministic Offline Mode (default when `GEMINI_API_KEY` is unset, or via `--offline`):** Rewrites weak passive bullet openers (*"Responsible for"*, *"Worked on"*, *"Helped with"*), fixes common misspellings, normalizes spacing/capitalization/terminal punctuation, and reorders verified skill groups to prioritize JD matches.
- **Gemini AI Mode (when `GEMINI_API_KEY` is present and `--offline` is not set):** Performs tone-calibrated rewriting (`Executive`, `Technical`, `Creative`, `Academic`) and semantic JD alignment while enforcing strict no-fabrication constraints.

---

## 1. Optimization Focus Areas (`--focus`)

| Focus Flag | Scope & Objective |
|------------|-------------------|
| `all` | Full audit: summary sharpness, action verbs, readability, punctuation, and skill ordering. |
| `summary` | Condenses or expands the professional summary to 35–75 words naming role seniority, core domains, and verified outcomes. |
| `bullets` | Upgrades passive phrasing to strong action verbs, splits 40+ word walls of text, and surfaces quantified impact (`%`, `$`, time saved, scale). |
| `grammar` | Fixes typos, inconsistent casing, duplicate spaces, and missing terminal periods across bullet lists. |
| `keywords` | Surfaces existing domain terminology and aligns skill category labels with standard ATS taxonomies without inventing unverified tools. |

---

## 2. Recommended End-to-End Agent Optimization Loop

1. **Normalize input:** Convert raw `.docx`, `.pdf`, `.txt`, `.md`, or image screenshot into structured JSON using `scripts/analyze-resume.ts`.
2. **Establish baseline ATS score:** Run `scripts/calculate-ats-score.ts` (optionally passing `--jd <target-jd.md>`) and record the `overallScore` plus any `needs_work` dimensions.
3. **Target the weak dimensions:**
   - If *Action Verbs* or *Grammar* < 80 -> run `scripts/optimize-resume.ts --focus bullets` or `--focus all`.
   - If *Keyword Relevance* or *JD Match* < 75 -> run `scripts/match-job-description.ts --input <resume.json> --jd <job.md>`, review `missingKeywords` and `skillGaps` with the user, and only add truthful skills they confirm.
   - If *Formatting Compatibility* < 85 -> switch template to `ats-strict-plain`, `harvard-classic`, or `google-engineering`.
4. **Re-score and verify:** Run `scripts/calculate-ats-score.ts` on the updated JSON to measure improvement objectively.
5. **Export final deliverables:** Export `.docx`, `.html`, `.md`, and `.txt` (or `.pdf` where Chromium is available) using `scripts/export-resume.ts`.
