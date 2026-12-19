# ResumePilot — V1 specification

Status: V1 implementation in progress. Design, cover-letter configuration and both PDF export methods were confirmed by the project owner.

## 1. Objective

A career owner maintains one YAML file, runs a build and receives a static, shareable professional resume plus a cover letter. Recruiters can view the documents on GitHub Pages and print or save either as a PDF. Generated content is accessible, portable and optimized for text extraction by applicant tracking systems (ATS).

## 2. User journeys

1. Edit `Config/config.yaml` as career information changes.
2. Run the local development preview to inspect the updated documents.
3. Run a production build that validates the configuration and generates static documents.
4. Deploy the build output to GitHub Pages.
5. Open the resume or cover letter, select its print action and save a text-selectable PDF through the browser.

## 3. Functional requirements

| ID | Requirement |
| --- | --- |
| FR-01 | Read the root `Config/config.yaml` at build time, validate it and normalize the data before rendering. |
| FR-02 | Render name, title, selected contact links, Summary, Work Experience, Skills and Education, plus populated optional Certifications, Languages and Awards sections. Sort employment and education newest first, with ongoing roles first. |
| FR-03 | Add a configurable cover-letter document with shared author/contact information and independently editable recipient, date, greeting, paragraphs and closing. |
| FR-04 | Generate static HTML for the resume and cover letter at `index.html` and `cover-letter/index.html` with complete readable document content. |
| FR-05 | Provide keyboard-accessible document navigation, a Print / Save PDF action, and a build-generated downloadable PDF for each document. |
| FR-06 | Apply print-specific styles so only the selected document appears in print. |
| FR-07 | Provide local dev, build and preview commands and a GitHub Pages deployment workflow. |
| FR-08 | Show actionable configuration validation errors and avoid publishing invalid output. |

## 4. Configuration contract

Retain the existing instance in `Config/config.yaml`. Define a typed schema compatible with its current structure.

| Existing field | Document use |
| --- | --- |
| name, title | Resume identity and shared letter sender |
| email, phone, city, state | Optional public contact information |
| summary | Professional summary |
| profiles | Public text links using name, userName and URL |
| work | Company, position, dates, summary and highlight bullets |
| education | Institution, area, study type, dates and optional institution URL |
| skills | Skill category names and keyword lists (Programming Languages, Frameworks & Libraries, Databases & Data Access, Software Development Skills, Testing & Quality Engineering, DevOps & CI/CD, Cloud & Infrastructure, Observability & Monitoring, Application Security, Technical Leadership) |
| certifications | Certification name, optional issuer, date and URL |
| languages | Name and fluency |
| awards | Title, date, awarder and summary |
| birthDate, portraitImage, bannerImage, qrCodeImage | Retained as legacy source fields, excluded from the generated documents |

Proposed additive field (example structure only):

```yaml
coverLetter:
  date: "YYYY-MM-DD"
  recipient:
    name: ""
    company: ""
  greeting: "Dear Hiring Manager,"
  paragraphs: []
  closing: "Sincerely,"
```

The letter author comes from the shared profile. A complete, authored letter is required for a publishable letter; an absent or empty letter should have no public document route or navigation link. The development preview should explain how to supply missing letter content. Support quoted ISO calendar dates, year-month precision, existing M/D/YYYY values, the legacy zero-day award date as month-only precision, and missing ongoing end dates with consistent display. Inspect the existing date representations before implementing validation. Empty optional arrays/fields are omitted. URL values must be validated for their intended link type and document data rendered as escaped text.

## 5. Visual and print design

A calm, typographic professional document. The identity block is the strongest focal point. The name and smaller professional title are stacked and left aligned, with the title directly below the name. On the visual resume, the stacked name, title and contact details occupy the left column alongside the Summary, so the right column starts at the top of the document. Skills and Work Experience begin aligned beneath this row. Contact links display decorative email, phone, LinkedIn and GitHub icons with their text labels; icons are hidden in the ATS print layout. The ATS version retains a linear contact and summary reading order, while the cover letter shares the stacked name and title. The resume toolbar provides a Two-column / ATS layout toggle that switches the on-page layout without navigating or duplicating content; PDF downloads remain separately available. The desktop resume uses a narrow left sidebar for skills, education, certifications, awards and spoken languages, alongside a wider column for summary and work experience. Mobile layouts and the ATS PDF follow a single-column reading order. A separate two-column PDF matches the visual layout, keeps employment entries together where practical, and places education date ranges on their own lines.

Design tokens for initial implementation:

| Token | Value |
| --- | --- |
| Canvas | #F1F3F5 |
| Paper | #FFFFFF |
| Primary text | #20262E |
| Secondary text | #485360 |
| Link and interactive accent | #214F75 |
| Rule | #D0D5DB |

Use bundled Carlito regular and bold (a Calibri-compatible typeface), followed by Calibri, Arial and Helvetica. Body text is approximately 16 px on screen, 10 pt in the ATS resume PDF, 10.5 pt in the visual resume PDF and 11 pt in the letter PDF. The PDF generator verifies that both bundled font weights load before printing. Use 16–20 pt for the printed name, 12–14 pt for section headings, weight and whitespace for hierarchy. Keep content left aligned and use restrained section rules.

```text
[ Resume | Cover letter ]            [ ATS PDF | Download PDF | Print ATS PDF ]

                 NAME
                 Professional title and contact links

   Skills                         Summary
   Languages                      Professional overview
   Frameworks and Tools
   Database Management            Work Experience
   Software Development Skills    Position, company, dates
   Cloud Technologies             • Achievements
   Leadership
                                  
   Education
   Awards
   Spoken Languages
```

On screen, center the desktop resume on a 1,050 px neutral canvas with a wide experience column and a dedicated skills sidebar. Keep the letter at the US Letter document width. On mobile, reduce paper padding and let controls wrap naturally above the document. Remove navigation and all interface chrome for print. Use US Letter with 0.5-inch margins for both resume PDFs and 1-inch margins for the cover letter. The ATS PDF uses 1.2 line spacing, compact section and entry spacing, inline skill categories and education metadata, and allows employment entries to continue across pages while keeping job headings with their descriptions and individual bullets intact. The current complete career history targets two ATS pages; future longer content may flow naturally. Allow printing on A4 through the browser. Keep contact items together, differentiate employers and dates, emphasize existing quantified achievements, and avoid isolated opening or closing bullets. Add a divider beneath the letter contact block and spacing before the signature. Use compact contact spacing in the printed letter to keep the contact row together when it fits. Use normal document flow, avoid fixed page heights or clipped overflow, keep headings with their following content and avoid splitting individual bullets where practical. Permit long job histories to flow across multiple pages. Use dark text on white and preserve standard link text and bullet markers.

This direction deliberately makes the professional identity and career content the focal points. The interface offers just the actions required to access and export it, and uses typography and document spacing to carry the design.

## 6. Architecture

- React with TypeScript, Vite, Tailwind CSS and shadcn/ui, using latest stable compatible versions when bootstrapped.
- Build-time Node pipeline parses YAML, validates the schema, normalizes data and uses React server rendering to generate both HTML entry points. Vite handles development and final static assets. Any client JavaScript is limited to enhancement such as the print action.
- Semantic components share identity and document styles, while Resume and CoverLetter have separate templates.
- Generate with project-relative asset URLs, including the nested cover-letter route. Test the production output under the repository path /ResumePilot/.
- Publish only the generated dist directory with GitHub Actions and GitHub Pages. The repository's Pages settings may require an initial one-time setup.
- No backend, database or runtime YAML fetch. The build uses local Playwright Chromium to generate downloadable PDFs using the same print styles. Native browser printing remains available.

## 7. Acceptance criteria

- [ ] Updating career content in YAML and rebuilding updates both applicable documents.
- [ ] Invalid required data causes a nonzero build exit with the affected YAML field identified.
- [x] A valid production build contains complete HTML documents, and no-JavaScript browsing still displays the resume and configured cover letter.
- [x] Employment history is newest first, with ongoing roles clearly labeled.
- [ ] Empty optional sections are omitted, public links work and non-public fields are absent from generated assets.
- [ ] Both documents open directly on GitHub Pages, including nested document URLs, styles and links.
- [ ] Keyboard navigation and focus states are usable. Initial 320 px mobile layout checks passed without horizontal overflow.
- [ ] Browser PDF export of each document contains only that document, with no toolbar, clipped content, overlapping text, unintended blank pages or isolated section headings.
- [x] Initial resume and cover-letter PDF text extracts in logical reading order. Verify again when the source content changes.
- [ ] Verify US Letter and A4 print previews using representative one-page and multi-page career data in Chromium. Record remaining browser-specific limitations.
- [x] Local commands and deployment steps are documented in the project README.

ATS compatibility is a design and verification target. Actual processing and ranking can vary between ATS vendors.

## 8. Decisions and future scope

| Topic | V1 decision |
| --- | --- |
| Template | One reverse-chronological format, with optional sections |
| Editing | Manual YAML editing, with local development preview |
| Cover letter | One authored letter in YAML, using shared career identity |
| PDF export | Native browser print dialog, single-column ATS resume PDF (download), visual two-column resume PDF and separate cover-letter PDF |
| Public contact data | Allow the supported contact fields; author reviews values before publishing |
| Page length | Prefer 1–2 pages for the resume and one for the letter; no content truncation |
| Targeting | Author edits summary, skills and letter for the intended opportunity; future variant support is outside V1 |
| Hosting | GitHub Pages project site linked to joskraps/ResumePilot; repository and Pages settings to be confirmed before deployment |

## 9. Implementation sequence

1. Bootstrap the TypeScript/Vite project, Tailwind and shadcn. Define the configuration schema, normalize the existing YAML and add validation.
2. Implement semantic resume and letter templates and generate their static HTML entry points.
3. Implement responsive and print design, navigation, PDF export controls and build-time PDF generation.
4. Verify static hosting, accessibility, multi-page print layout and PDF text extraction.
5. Add local-use documentation and the GitHub Pages build/deploy workflow.

Each phase is complete when its relevant acceptance criteria have been verified against the production output.




