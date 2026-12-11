# Supported Input & Output Formats

All file paths passed to scripts are validated against a `15 MB` size limit and confined to `--base-dir` (defaulting to the current working directory) to prevent directory traversal.

---

## 1. Input Formats (`scripts/analyze-resume.ts` & downstream scripts)

| Extension | Offline Support | Gemini AI Support | Notes |
|-----------|-----------------|-------------------|-------|
| `.json` | Yes | Yes | Accepts either raw `ResumeContent` or `{ templateId, content }`. Validated and sanitized directly. |
| `.txt` | Yes | Yes | Parsed offline by section-header heuristics; parsed into full structured JSON when `GEMINI_API_KEY` is set. |
| `.md` | Yes | Yes | Markdown headings and bullet lists extracted cleanly into structured `ResumeContent`. |
| `.docx` | Yes | Yes | Uses `mammoth` locally to extract Word text; structured via heuristics offline or Gemini schema with API key. |
| `.pdf` | Partial (`pdftotext`) | Yes (Multimodal) | Digital PDFs extract offline if `pdftotext` (Poppler) is on `$PATH`. Scanned/image PDFs or hosts without `pdftotext` require `GEMINI_API_KEY` for native multimodal PDF parsing. |
| `.png`, `.jpg`, `.jpeg`, `.webp` | No | Yes (Multimodal) | Screenshots or photographed resumes require `GEMINI_API_KEY` to extract text and detect matching layout templates. |

> **Downstream Scripts:** `calculate-ats-score.ts`, `optimize-resume.ts`, `match-job-description.ts`, and `export-resume.ts` expect structured `.json` output produced by `analyze-resume.ts` or `generate-resume.ts`.

---

## 2. Output Formats (`scripts/export-resume.ts --format <fmt>`)

| Format Flag | Output Extension | Requirements | Best Use Case |
|-------------|------------------|--------------|---------------|
| `json` | `.json` | Built-in (Offline) | Re-importing into AI Resume Studio web editor or chaining skill scripts. |
| `md` | `.md` | Built-in (Offline) | GitHub profiles, version-controlled resumes, Notion/Obsidian, and agent review. |
| `txt` | `.txt` | Built-in (Offline) | Copy-pasting into strict plain-text ATS form fields. |
| `html` | `.html` | Built-in (Offline) | Print-ready HTML styled with the selected template's colors, typography, and `@page` margin rules (`A4` / `Letter`). |
| `docx` | `.docx` | `docx` npm package (Offline) | Editable Microsoft Word / Google Docs submission with clean headings and bullets. |
| `pdf` | `.pdf` | Local Chromium / Chrome binary (`chromium`, `chromium-browser`, or `google-chrome`) | Renders template HTML via headless Chrome `--print-to-pdf`. If Chrome is unavailable on the host, export `--format html` and print to PDF from a browser or use the AI Resume Studio web app. |
