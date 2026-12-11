# Resume Writing Guide (Entry to Executive)

This guide defines the authoring principles used by `generate-resume.ts`, `optimize-resume.ts`, and AI agents assembling resumes from raw user notes or interviews.

---

## 1. Non-Negotiable Factual Integrity Policy

- **Never invent credentials:** Do not fabricate employers, job titles, employment dates, degrees, universities, GPA values, or certifications.
- **Never fabricate metrics:** Never invent revenue numbers, percentage speedups, team sizes, or user counts. If a user's notes lack numbers, either state the verified scope cleanly or mark an explicit bracket placeholder like `[X%]` for the candidate to confirm before submission.
- **Verify all additions:** Every term added during JD alignment must trace back to the candidate's real background.

---

## 2. Google XYZ Bullet Formula

Strong technical and business bullets follow:

> **Accomplished `[X]` as measured by `[Y]`, by doing `[Z]`.**

- **Weak:** *"Responsible for backend API performance and database work."*
- **Strong:** *"Reduced p95 API latency by 42% across 18 microservices by introducing Redis read-through caching and composite PostgreSQL indexes."*
- **Target Length:** 14–28 words per bullet (<= 35 words). Start with a past-tense strong action verb for completed roles, or present-tense for active responsibilities.

---

## 3. Guidance by Career Level

### Entry-Level / New Grad (`--level entry`)
- **Recommended templates:** `harvard-classic`, `google-engineering`, `stanford-fellow`
- **Page target:** Strictly 1 page (`Letter` or `A4`).
- **Structure:** Education near top (include GPA if >= 3.5/4.0, relevant coursework, honors), followed by Internships / Research / Projects, then Skills.

### Mid-Level Specialist (`--level mid`)
- **Recommended templates:** `modern-sidebar`, `google-engineering`, `microsoft-pm`, `tech-gradient-accent`
- **Page target:** 1 page (or 2 pages if 6+ years of dense scope).
- **Structure:** Concise 2–3 sentence Summary, reverse-chronological Experience with quantified outcomes, grouped Skills (`Languages`, `Frameworks`, `Cloud & Data`), Education.

### Senior / Staff / Principal (`--level senior`)
- **Recommended templates:** `google-engineering`, `compact-split`, `executive-ivory`, `nordic-studio`
- **Page target:** 1–2 pages.
- **Focus:** System architecture, cross-team ownership, technical mentorship, reliability SLAs, cost/latency trade-offs, and business impact.

### Executive / VP / Director (`--level executive`)
- **Recommended templates:** `executive-ivory`, `executive-obsidian`, `corporate-classic`
- **Page target:** 2 pages max.
- **Focus:** P&L ownership, org scaling, multi-year strategy, revenue growth, M&A/compliance, and board-level KPIs.

### Academic / Clinical / Legal (`oxford-academic`, `medical-clinical`, `legal-counsel`)
- **Page target:** Multi-page CVs are expected in academia and medicine.
- **Focus:** Grants, peer-reviewed publications, clinical rotations/board certifications, bar admissions, clerkships, and teaching appointments.
