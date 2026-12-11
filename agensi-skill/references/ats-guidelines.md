# ATS Guidelines & 10-Dimension Scoring Model

`calculate-ats-score.ts` evaluates any structured `ResumeContent` JSON across **10 weighted dimensions** on a `0–100` scale. It runs **deterministically offline** by default and optionally adds deeper semantic auditing via Gemini (`--ai` when `GEMINI_API_KEY` is configured).

> **Benchmark Disclaimer:** ATS scores estimate parser compatibility, structural completeness, and keyword alignment. No ATS score guarantees recruiter selection, automated pass-through, or employment.

---

## 1. Scoring Dimensions & Exact Weights

| # | Dimension | Weight | What It Measures |
|---|-----------|--------|------------------|
| 1 | **Keyword Relevance** | `0.18` (18%) | Overlap against extracted Job Description keywords (if `--jd` is passed), or alignment between explicit `skills` items and `experience` bullets when scored standalone. |
| 2 | **Formatting Compatibility** | `0.10` (10%) | Template `atsFriendly` flag, single-column vs. multi-column layout, photo visibility, graphical skill bars (`skillDisplay === 'bars'`), and presence of email/phone contact fields. |
| 3 | **Resume Structure** | `0.10` (10%) | Completeness of standard ATS sections: Personal/Contact, Summary (> 30 chars), Experience (>= 1 role), Education (>= 1 entry), and Skills (>= 1 populated group). |
| 4 | **Readability** | `0.08` (8%) | Total word count balance (penalizes < 180 or > 1,100 words) and flags overly long bullets (> 36 words) that hurt 6-second recruiter scanning. |
| 5 | **Professional Summary** | `0.08` (8%) | Target length (ideal 20–85 words / ~2–4 sentences) plus bonus for concrete numerical proof inside the summary. |
| 6 | **Skills Relevance** | `0.10` (10%) | Breadth and categorization of skills (`skills` groups & item counts), blended with JD keyword relevance when a Job Description is supplied. |
| 7 | **Experience Quality** | `0.12` (12%) | Role coverage, explicit start/end dates (or `current: true`), and bullet depth per role. |
| 8 | **Quantified Achievements** | `0.10` (10%) | Share of experience and project bullets containing concrete metrics (`%`, currency `$`, multipliers `3x`, counts `10+`, decimals, or multi-digit figures). |
| 9 | **Action Verbs** | `0.07` (7%) | Ratio of bullets opening with strong past/active verbs (e.g., *Architected, Built, Delivered, Reduced, Scaled*) while penalizing weak filler phrases (*"responsible for"*, *"helped with"*, *"team player"*). |
| 10 | **Grammar and Spelling** | `0.07` (7%) | Flags common misspellings, double spaces, and inconsistent terminal punctuation on long bullets. |

**Status Thresholds:**
- `strong`: `score >= 80`
- `moderate`: `60 <= score < 80`
- `needs_work`: `score < 60`

---

## 2. Strict ATS Formatting Rules (Workday, Greenhouse, Lever, iCIMS)

1. **Prefer Single-Column Layouts for Strict Enterprise Portals:**
   Use `ats-strict-plain`, `harvard-classic`, `google-engineering`, `corporate-classic`, `executive-ivory`, or `stanford-fellow` when uploading `.docx` or `.pdf` directly to legacy ATS parsers.
2. **Avoid Graphical Skill Bars & Heavy Decorative Elements:**
   Templates with `skillDisplay: "bars"` or `atsFriendly: false` (`infographic-pulse`, `bold-editorial`) are designed for direct recruiter PDF sends or portfolio links—not strict automated parsers.
3. **Avoid Photos in US/UK/CA Corporate Submissions:**
   Set `photo.visible: false` (default in classic templates) unless applying in regions where headshots are standard (e.g., `international-cv`).
4. **Standard Section Headings:**
   Keep headings unambiguous (`Summary`, `Experience`, `Projects`, `Education`, `Skills`, `Certifications`, `Languages`) so parsers map every block cleanly.
5. **Truthful Keyword Alignment:**
   Only add missing keywords identified by `calculate-ats-score.ts` or `match-job-description.ts` if the candidate has genuine, verifiable experience with those tools or methodologies.
